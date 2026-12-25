import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, Zap } from 'lucide-react';
import { ARENA, SHIELD_SECONDS, STORM, SUPER_CHARGE, SUPER_DASH, SUPER_HEAL, advanceBullet, arenaCenter, attackShots, brawlerStats, clearLine, bulletAlive, bulletHits, chargeAfterHit, direction, hiddenFrom, inStorm, moveStep, parseBattleMessage, shotDamage, spawnPoint, stormRadius, superNames, superShots, timeUpResult, type ArenaEvent, type ArenaMap, type BattleMessage, type Bullet, type Fighter, type Point, type Shot } from '@/lib/brawl';
import { supabase } from '@/integrations/supabase/client';
import { fighterAtlasUrl, fighterCell } from '@/components/brawler-art';

export type BattleResult = 'win' | 'lose' | 'draw' | 'left';
export type Transport = { send: (message: BattleMessage) => void; subscribe: (listener: (message: BattleMessage) => void) => () => void; close: () => void };

/** A computer-controlled rival that follows the same rules, for practice without another player. */
export function createBotTransport(bot: Fighter, player: Fighter, map: ArenaMap, event: ArenaEvent): Transport {
  const stats = brawlerStats(bot.brawler, bot.power);
  const playerStats = brawlerStats(player.brawler, player.power);
  const listeners = new Set<(message: BattleMessage) => void>();
  const emit = (message: BattleMessage) => listeners.forEach(listener => listener(message));
  let position = spawnPoint('b'); let hp = stats.hp; let target = spawnPoint('a');
  let incoming: Bullet[] = []; let sinceShot = 0; let strafe = 1; let sinceTurn = 0; let stopped = false; let elapsed = 0; let detour = 0; let detourWay: Point = { x: 0, y: 1 };
  const pace = stats.speed * 0.6;
  const blocked = (from: Point, way: Point) => { const to = moveStep(from, way, pace, 0.05, map.walls); return Math.hypot(to.x - from.x, to.y - from.y) < pace * 0.05 * 0.8; };
  const STEP = 0.05;
  const timer = setInterval(() => {
    if (stopped) return;
    elapsed += STEP;
    const toTarget = direction(position, target);
    const distance = Math.hypot(target.x - position.x, target.y - position.y);
    const cannotSee = hiddenFrom(target, position, map.bushes);
    sinceTurn += STEP; if (sinceTurn > 1.4) { sinceTurn = 0; strafe = -strafe; }
    const stormClose = event.storm && inStorm(position, elapsed + 3);
    const canHit = stats.attack === 'lob' || clearLine(position, target, map.walls);
    const sideways = { x: -toTarget.y * strafe, y: toTarget.x * strafe };
    detour = Math.max(0, detour - STEP);
    const heading = stormClose || cannotSee ? direction(position, arenaCenter) : distance > stats.range * 0.7 ? toTarget : null;
    if (detour <= 0 && heading && blocked(position, heading)) {
      // A wall in the way: try stepping round it both ways and take the shorter one.
      let best = { way: sideways, time: 2 };
      for (const sign of [1, -1]) {
        const way = { x: -heading.y * sign, y: heading.x * sign }; let at = position; let time = 0;
        while (time < 2) {
          const to = moveStep(at, way, pace, STEP, map.walls);
          if (to.x === at.x && to.y === at.y) { time = 9; break; }
          at = to; time += STEP;
          if (!blocked(at, heading)) break;
        }
        if (time < best.time) best = { way, time: time + 0.15 };
      }
      detourWay = best.way; detour = best.time;
    } else if (detour <= 0 && !heading && !canHit) { detourWay = sideways; detour = 0.9; }
    position = moveStep(position, detour > 0 ? detourWay : heading ?? sideways, pace, STEP, map.walls);
    sinceShot += STEP * 1000;
    if (sinceShot >= stats.reload * 2 && distance <= stats.range && !cannotSee && canHit) { sinceShot = 0; for (const shot of attackShots(stats.attack, toTarget)) emit({ t: 'b', x: position.x, y: position.y, dx: shot.dx, dy: shot.dy, p: shot.power, l: shot.lob }); }
    incoming = incoming.map(bullet => advanceBullet(bullet, STEP)).filter(bullet => {
      if (!bulletAlive(bullet, map.walls)) return false;
      if (bulletHits(bullet, position)) { hp = Math.max(0, hp - shotDamage(playerStats.damage, bullet.power, event.damageScale, false)); return false; }
      return true;
    });
    if (event.storm && inStorm(position, elapsed)) hp = Math.max(0, hp - STORM.damagePerSecond * STEP);
    emit({ t: 's', x: position.x, y: position.y, hp, sh: false });
    if (hp <= 0) { stopped = true; emit({ t: 'dead' }); }
  }, STEP * 1000);
  return {
    send: message => { if (message.t === 's') target = { x: message.x, y: message.y }; if (message.t === 'b') incoming.push({ x: message.x, y: message.y, dx: message.dx, dy: message.dy, travelled: 0, range: playerStats.range, power: message.p, lob: message.l }); },
    subscribe: listener => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    close: () => { stopped = true; clearInterval(timer); listeners.clear(); },
  };
}

/** Two players in the same battle share one live room named after the battle's private id. */
export function createLiveTransport(battleId: string): Transport {
  const listeners = new Set<(message: BattleMessage) => void>();
  let joined = false;
  const channel = supabase.channel(`battle-${battleId}`, { config: { broadcast: { self: false } } });
  channel.on('broadcast', { event: 'm' }, ({ payload }) => { const message = parseBattleMessage(payload); if (message) listeners.forEach(listener => listener(message)); });
  channel.subscribe(status => { joined = status === 'SUBSCRIBED'; });
  return {
    send: message => { if (joined) void channel.send({ type: 'broadcast', event: 'm', payload: message }); },
    subscribe: listener => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    close: () => { joined = false; listeners.clear(); void supabase.removeChannel(channel); },
  };
}

const SEND_MS = 110;
const SILENCE_MS = 8000;
type Pad = 'up' | 'down' | 'left' | 'right';
export function BattleArena({ me, rival, side, transport, live, map, event, onEnd }: { me: Fighter; rival: Fighter; side: 'a' | 'b'; transport: Transport; live: boolean; map: ArenaMap; event: ArenaEvent; onEnd: (result: BattleResult) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pad = useRef<Record<Pad, boolean>>({ up: false, down: false, left: false, right: false });
  const attack = useRef(false);
  const superPressed = useRef(false);
  const tapAim = useRef<Point | null>(null);
  const finish = useRef(onEnd);
  finish.current = onEnd;
  const myStats = brawlerStats(me.brawler, me.power);
  const rivalStats = brawlerStats(rival.brawler, rival.power);
  const [hud, setHud] = useState({ hp: myStats.hp, rivalHp: rivalStats.hp, seconds: event.seconds, charge: 0 });
  const [artReady, setArtReady] = useState(false);

  useEffect(() => {
    const element = canvas.current; const context = element?.getContext('2d');
    if (!element || !context) return;
    const artwork = new Image();
    let disposed = false;
    artwork.onload = () => { if (!disposed) setArtReady(true); };
    artwork.src = fighterAtlasUrl;
    const style = getComputedStyle(element);
    const color = (name: string) => style.getPropertyValue(name).trim() || 'gray';
    const colors = { floor: color('--arena-floor'), tile: color('--arena-tile'), line: color('--arena-line'), me: color('--blue-deep'), rival: color('--destructive'), text: color('--foreground'), hurt: color('--destructive'), track: color('--muted'), wall: color('--wall'), bush: color('--bush'), storm: color('--storm') };
    const mine = brawlerStats(me.brawler, me.power); const theirs = brawlerStats(rival.brawler, rival.power);
    let position = spawnPoint(side); let hp = mine.hp;
    let rivalTarget = spawnPoint(side === 'a' ? 'b' : 'a'); let rivalShown = rivalTarget; let rivalHp = theirs.hp; let rivalShield = false;
    let myBullets: Bullet[] = []; let enemyBullets: Bullet[] = [];
    let charge = 0; let shieldUntil = 0; let lastAim = direction(position, rivalTarget);
    const keys = new Set<string>();
    const started = performance.now(); let last = started; let lastShot = -Infinity; let lastSend = 0; let lastHud = 0; let lastHeard = started; let ended = false; let frame = 0;
    const showHud = (now: number) => setHud({ hp: Math.max(0, Math.round(hp)), rivalHp: Math.max(0, Math.round(rivalHp)), seconds: Math.max(0, Math.ceil(event.seconds - (now - started) / 1000)), charge });
    const end = (result: BattleResult) => { if (ended) return; ended = true; showHud(performance.now()); finish.current(result); };
    const unsubscribe = transport.subscribe(message => {
      if (ended) return;
      lastHeard = performance.now();
      if (message.t === 's') { rivalTarget = { x: message.x, y: message.y }; rivalHp = Math.min(theirs.hp, message.hp); rivalShield = message.sh; if (rivalHp <= 0) end('win'); }
      else if (message.t === 'b') enemyBullets.push({ x: message.x, y: message.y, dx: message.dx, dy: message.dy, travelled: 0, range: theirs.range, power: message.p, lob: message.l });
      else end('win');
    });
    const moveKeys = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' ', 'e'];
    const keyDown = (keyEvent: KeyboardEvent) => { const key = keyEvent.key.toLowerCase(); if (!moveKeys.includes(key) || (keyEvent.target instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(keyEvent.target.tagName))) return; keyEvent.preventDefault(); if (key === 'e') superPressed.current = true; else keys.add(key); };
    const keyUp = (keyEvent: KeyboardEvent) => { keys.delete(keyEvent.key.toLowerCase()); };
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp);
    const fire = (shots: Shot[]) => {
      for (const shot of shots) {
        myBullets.push({ x: position.x, y: position.y, dx: shot.dx, dy: shot.dy, travelled: 0, range: mine.range, power: shot.power, lob: shot.lob });
        transport.send({ t: 'b', x: position.x, y: position.y, dx: shot.dx, dy: shot.dy, p: shot.power, l: shot.lob });
      }
    };

    const draw = (now: number) => {
      const elapsed = (now - started) / 1000;
      context.globalAlpha = 1;
      context.fillStyle = colors.floor; context.fillRect(0, 0, ARENA.width, ARENA.height);
      context.strokeStyle = colors.line; context.lineWidth = 1;
      for (let x = 0; x < ARENA.width; x += 50) for (let y = 0; y < ARENA.height; y += 50) {
        if ((x / 50 + y / 50) % 2 === 0) { context.fillStyle = colors.tile; context.fillRect(x, y, 50, 50); }
        context.strokeRect(x, y, 50, 50);
      }
      context.strokeStyle = colors.me; context.lineWidth = 4; context.strokeRect(5, 5, ARENA.width - 10, ARENA.height - 10);
      for (const wall of map.walls) {
        context.globalAlpha = 0.3; context.fillStyle = colors.text; context.fillRect(wall.x + 5, wall.y + 7, wall.w, wall.h);
        context.globalAlpha = 1; context.fillStyle = colors.wall; context.fillRect(wall.x, wall.y, wall.w, wall.h);
        context.strokeStyle = colors.line; context.lineWidth = 2; context.strokeRect(wall.x, wall.y, wall.w, wall.h);
        context.globalAlpha = 0.25; context.fillStyle = colors.text; context.fillRect(wall.x + 2, wall.y + 2, wall.w - 4, 5); context.globalAlpha = 1;
        context.strokeStyle = colors.line;
        for (let y = wall.y + 24; y < wall.y + wall.h; y += 24) { context.beginPath(); context.moveTo(wall.x, y); context.lineTo(wall.x + wall.w, y); context.stroke(); }
      }
      const fighter = (point: Point, fill: string, name: string, id: string, health: number, max: number, shielded: boolean) => {
        // The feet stay anchored to the unchanged collision position.
        context.globalAlpha = 0.3; context.fillStyle = colors.text; context.beginPath(); context.ellipse(point.x, point.y + 12, 24, 9, 0, 0, Math.PI * 2); context.fill(); context.globalAlpha = 1;
        context.strokeStyle = fill; context.lineWidth = 3; context.beginPath(); context.ellipse(point.x, point.y + 12, 26, 10, 0, 0, Math.PI * 2); context.stroke();
        if (shielded) { context.strokeStyle = colors.text; context.lineWidth = 3; context.beginPath(); context.ellipse(point.x, point.y - 15, 34, 42, 0, 0, Math.PI * 2); context.stroke(); }
        if (artwork.complete && artwork.naturalWidth > 0) {
          const cell = fighterCell(id);
          context.drawImage(artwork, cell.x, cell.y, 256, 256, point.x - 54, point.y - 78, 108, 108);
        } else {
          context.fillStyle = fill; context.fillRect(point.x - 12, point.y - 25, 24, 28);
          context.beginPath(); context.arc(point.x, point.y - 34, 12, 0, Math.PI * 2); context.fill();
          context.fillRect(point.x - 12, point.y + 3, 8, 12); context.fillRect(point.x + 4, point.y + 3, 8, 12);
        }
        context.fillStyle = colors.track; context.fillRect(point.x - 34, point.y - 84, 68, 8);
        context.fillStyle = health / max < 0.3 ? colors.hurt : fill; context.fillRect(point.x - 34, point.y - 84, 68 * Math.max(0, health / max), 8);
        context.fillStyle = colors.text; context.font = '900 15px sans-serif'; context.textAlign = 'center'; context.fillText(name, point.x, point.y - 91);
      };
      if (!hiddenFrom(rivalShown, position, map.bushes)) fighter(rivalShown, colors.rival, rival.name, rival.brawler, rivalHp, theirs.hp, rivalShield);
      fighter(position, colors.me, 'You', me.brawler, hp, mine.hp, now < shieldUntil);
      const shots = (list: Bullet[], fill: string) => { context.fillStyle = fill; for (const bullet of list) { context.beginPath(); context.arc(bullet.x, bullet.y, ARENA.bulletRadius * (bullet.power > 1.5 ? 1.8 : bullet.lob ? 1.3 : 1), 0, Math.PI * 2); context.fill(); } };
      shots(myBullets, colors.me); shots(enemyBullets, colors.rival);
      context.globalAlpha = 0.72; context.fillStyle = colors.bush;
      for (const bush of map.bushes) {
        context.beginPath(); context.roundRect(bush.x, bush.y, bush.w, bush.h, 18); context.fill();
        context.strokeStyle = colors.bush; context.lineWidth = 4;
        for (let x = bush.x + 12; x < bush.x + bush.w - 5; x += 18) for (let y = bush.y + 15; y < bush.y + bush.h - 5; y += 20) { context.beginPath(); context.moveTo(x - 5, y); context.lineTo(x, y - 8); context.lineTo(x + 5, y); context.stroke(); }
      }
      if (event.storm) {
        context.globalAlpha = 0.38; context.fillStyle = colors.storm;
        context.beginPath(); context.rect(0, 0, ARENA.width, ARENA.height); context.arc(arenaCenter.x, arenaCenter.y, stormRadius(elapsed), 0, Math.PI * 2, true); context.fill('evenodd');
      }
      context.globalAlpha = 1;
    };
    const tick = (now: number) => {
      if (ended) return;
      const seconds = Math.min(0.05, (now - last) / 1000); last = now;
      const elapsed = (now - started) / 1000;
      const held = pad.current;
      const input = { x: (keys.has('arrowright') || keys.has('d') || held.right ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') || held.left ? 1 : 0), y: (keys.has('arrowdown') || keys.has('s') || held.down ? 1 : 0) - (keys.has('arrowup') || keys.has('w') || held.up ? 1 : 0) };
      position = moveStep(position, input, mine.speed, seconds, map.walls);
      const blend = 1 - Math.exp(-seconds * 14);
      rivalShown = { x: rivalShown.x + (rivalTarget.x - rivalShown.x) * blend, y: rivalShown.y + (rivalTarget.y - rivalShown.y) * blend };
      const rivalHidden = hiddenFrom(rivalShown, position, map.bushes);
      if (!rivalHidden) lastAim = direction(position, rivalShown);
      if (tapAim.current) lastAim = direction(position, tapAim.current);
      if ((tapAim.current || attack.current || keys.has(' ')) && now - lastShot >= mine.reload) { lastShot = now; fire(attackShots(mine.attack, lastAim)); }
      tapAim.current = null;
      if (superPressed.current && charge >= SUPER_CHARGE) {
        charge = 0;
        if (mine.super === 'heal') hp = Math.min(mine.hp, hp + mine.hp * SUPER_HEAL);
        else if (mine.super === 'shield') shieldUntil = now + SHIELD_SECONDS * 1000;
        else if (mine.super === 'dash') { const way = Math.hypot(input.x, input.y) > 0 ? input : lastAim; for (let step = 0; step < 12; step += 1) position = moveStep(position, way, SUPER_DASH / 12, 1, map.walls); }
        else fire(superShots(mine.super, lastAim));
      }
      superPressed.current = false;
      myBullets = myBullets.map(bullet => advanceBullet(bullet, seconds)).filter(bullet => {
        if (!bulletAlive(bullet, map.walls)) return false;
        if (bulletHits(bullet, rivalShown)) { charge = chargeAfterHit(charge, bullet.power); return false; }
        return true;
      });
      enemyBullets = enemyBullets.map(bullet => advanceBullet(bullet, seconds)).filter(bullet => {
        if (!bulletAlive(bullet, map.walls)) return false;
        if (bulletHits(bullet, position)) { hp = Math.max(0, hp - shotDamage(theirs.damage, bullet.power, event.damageScale, now < shieldUntil)); return false; }
        return true;
      });
      if (event.storm && inStorm(position, elapsed)) hp = Math.max(0, hp - STORM.damagePerSecond * seconds);
      if (now - lastSend >= SEND_MS) { lastSend = now; transport.send({ t: 's', x: position.x, y: position.y, hp, sh: now < shieldUntil }); }
      const left = event.seconds - elapsed;
      if (now - lastHud >= 200) { lastHud = now; showHud(now); }
      draw(now);
      if (hp <= 0) { transport.send({ t: 's', x: position.x, y: position.y, hp: 0, sh: false }); transport.send({ t: 'dead' }); end('lose'); return; }
      if (left <= 0) { end(timeUpResult(hp, mine.hp, rivalHp, theirs.hp)); return; }
      if (live && now - lastHeard > SILENCE_MS) { end('left'); return; }
      frame = requestAnimationFrame(tick);
    };
    draw(started);
    frame = requestAnimationFrame(tick);
    return () => { disposed = true; artwork.onload = null; ended = true; cancelAnimationFrame(frame); unsubscribe(); window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); };
  }, [me.brawler, me.power, rival.brawler, rival.power, rival.name, side, transport, live, map, event]);

  const hold = (direction: Pad) => ({ onPointerDown: (pointer: React.PointerEvent<HTMLButtonElement>) => { pointer.currentTarget.setPointerCapture(pointer.pointerId); pad.current[direction] = true; }, onPointerUp: () => { pad.current[direction] = false; }, onLostPointerCapture: () => { pad.current[direction] = false; }, onPointerCancel: () => { pad.current[direction] = false; } });
  const stopAttack = () => { attack.current = false; };
  const percent = Math.round((hud.charge / SUPER_CHARGE) * 100);
  return <div className="battle" data-testid="battle-arena" data-art-ready={artReady}>
    <div className="battle-hud">
      <p aria-label="Your health"><strong>You</strong> {hud.hp} / {myStats.hp}<span className="hud-health-track"><span style={{ width: `${hud.hp / myStats.hp * 100}%` }} /></span></p>
      <p aria-label="Time left" className="battle-clock">{hud.seconds}s</p>
      <p aria-label="Rival health"><strong>{rival.name}</strong> {hud.rivalHp} / {rivalStats.hp}<span className="hud-health-track"><span style={{ width: `${hud.rivalHp / rivalStats.hp * 100}%` }} /></span></p>
    </div>
    <canvas ref={canvas} width={ARENA.width} height={ARENA.height} className="battle-canvas" aria-label="Battle arena. Tap or click to shoot." onPointerDown={pointer => {
      const box = pointer.currentTarget.getBoundingClientRect();
      tapAim.current = { x: (pointer.clientX - box.left) * (ARENA.width / box.width), y: (pointer.clientY - box.top) * (ARENA.height / box.height) };
    }} />
    <div className="battle-controls">
      <div className="battle-pad" role="group" aria-label="Move">
        <button type="button" aria-label="Move up" className="pad-up" {...hold('up')}><ArrowUp size={20} /></button>
        <button type="button" aria-label="Move left" className="pad-left" {...hold('left')}><ArrowLeft size={20} /></button>
        <button type="button" aria-label="Move down" className="pad-down" {...hold('down')}><ArrowDown size={20} /></button>
        <button type="button" aria-label="Move right" className="pad-right" {...hold('right')}><ArrowRight size={20} /></button>
      </div>
      <p className="panel-hint">Move with the arrows or W A S D. Hold Space or Attack to fire, or tap the arena to aim yourself. Landing hits charges your super ({superNames[myStats.super]}) — press E or Super when it’s full. Walls block straight shots, and bushes hide you until someone gets close.</p>
      <div className="battle-buttons">
        <button type="button" className="soft-button battle-super" aria-label={`Super move, ${percent}% charged`} disabled={percent < 100} onClick={() => { superPressed.current = true; }}><Zap size={18} /> {percent < 100 ? `Super ${percent}%` : 'Super!'}</button>
        <button type="button" className="dark-button battle-attack" onPointerDown={pointer => { pointer.currentTarget.setPointerCapture(pointer.pointerId); attack.current = true; }} onPointerUp={stopAttack} onLostPointerCapture={stopAttack} onPointerCancel={stopAttack}><Crosshair size={26} /> Attack</button>
      </div>
    </div>
  </div>;
}
