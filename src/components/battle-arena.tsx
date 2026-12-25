import { useEffect, useRef, useState } from 'react';
import { Crosshair, Zap } from 'lucide-react';
import { ARENA, SUPER_CHARGE, activateAbility, activateGadget, combatState, gadgetKind, helperShots, incomingDamage, withPerk, advanceBullet, arenaCenter, attackShots, brawlerStats, clearLine, bulletAlive, bulletHits, chargeAfterHit, direction, hiddenFrom, inStorm, moveStep, parseBattleMessage, shotDamage, spawnPoint, stormRadius, superNames, superShots, timeUpResult, type ArenaEvent, type ArenaMap, type BattleMessage, type Bullet, type Fighter, type Point, type Shot } from '@/lib/brawl';
import { supabase } from '@/integrations/supabase/client';
import { fighterAtlasUrl, fighterCell } from '@/components/brawler-art';
import { drawProjectile, projectileStyle } from '@/components/projectile-art';

export type BattleResult = 'win' | 'lose' | 'draw' | 'left';
export type Transport = { send: (message: BattleMessage) => void; subscribe: (listener: (message: BattleMessage) => void) => () => void; close: () => void };

/** A computer-controlled rival that follows the same rules, for practice without another player. */
export function createBotTransport(bot: Fighter, player: Fighter, map: ArenaMap, event: ArenaEvent): Transport {
  const stats = withPerk(brawlerStats(bot.brawler, bot.power), bot.perk);
  const playerStats = withPerk(brawlerStats(player.brawler, player.power), player.perk);
  const listeners = new Set<(message: BattleMessage) => void>();
  const emit = (message: BattleMessage) => listeners.forEach(listener => listener(message));
  const state = combatState(spawnPoint('b'), stats.hp); let position = state.position; let target = spawnPoint('a'); let charge = 0; let sinceSuper = 0; let gadgetUses = 3; let outgoing: Bullet[] = []; let targetHidden = false;
  let incoming: Bullet[] = []; let sinceShot = 0; let strafe = 1; let sinceTurn = 0; let stopped = false; let elapsed = 0; let detour = 0; let detourWay: Point = { x: 0, y: 1 };
  const pace = stats.speed * 0.6;
  const blocked = (from: Point, way: Point) => { const to = moveStep(from, way, pace, 0.05, map.walls); return Math.hypot(to.x - from.x, to.y - from.y) < pace * 0.05 * 0.8; };
  const STEP = 0.05;
  const timer = setInterval(() => {
    if (stopped) return;
    elapsed += STEP;
    const toTarget = direction(position, target);
    const distance = Math.hypot(target.x - position.x, target.y - position.y);
    const cannotSee = hiddenFrom(target, position, map.bushes) || (targetHidden && distance > 110);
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
    position = moveStep(position, detour > 0 ? detourWay : heading ?? sideways, pace * (elapsed < state.slowUntil ? 0.5 : 1), STEP, map.walls); state.position = position;
    sinceShot += STEP * 1000;
    const fire = (shots: Shot[], origin = position) => { for (const shot of shots) { emit({ t: 'b', x: origin.x, y: origin.y, dx: shot.dx, dy: shot.dy, p: shot.power, l: shot.lob }); outgoing.push({ ...origin, dx: shot.dx, dy: shot.dy, power: shot.power, lob: shot.lob, travelled: 0, range: stats.range }); } };
    if (sinceShot >= stats.reload * 2 && distance <= stats.range && !cannotSee && canHit) { sinceShot = 0; state.hiddenUntil = 0; fire(attackShots(stats.attack, toTarget)); }
    outgoing = outgoing.map(bullet => advanceBullet(bullet, STEP)).filter(bullet => { if (!bulletAlive(bullet, map.walls)) return false; if (bulletHits(bullet, target)) { charge = chargeAfterHit(charge, bullet.power); return false; } return true; });
    sinceSuper += STEP;
    if (charge >= SUPER_CHARGE && sinceSuper > 3) { charge = 0; sinceSuper = 0; fire(activateAbility(state, stats.super, stats, toTarget, map.walls, elapsed), state.position); position = state.position; }
    if (gadgetUses > 0 && sinceSuper > 10 && state.hp < stats.hp * 0.7) { gadgetUses -= 1; sinceSuper = 0; fire(activateGadget(state, gadgetKind(stats.gadgets[bot.gadget ?? 0] ?? ''), stats, toTarget, map.walls, elapsed), state.position); position = state.position; }
    fire(helperShots(state, target, elapsed), state.helperAt);
    incoming = incomingDamage(state, incoming, playerStats, event, map.walls, STEP, elapsed);
    emit({ t: 's', x: position.x, y: position.y, hp: state.hp, sh: elapsed < state.shieldUntil, hidden: elapsed < state.hiddenUntil, perk: bot.perk ?? 0 });
    if (state.hp <= 0) { stopped = true; emit({ t: 'dead' }); }

  }, STEP * 1000);
  return {
    send: message => { if (message.t === 's') { target = { x: message.x, y: message.y }; targetHidden = Boolean(message.hidden); } if (message.t === 'b') incoming.push({ x: message.x, y: message.y, dx: message.dx, dy: message.dy, travelled: 0, range: playerStats.range, power: message.p, lob: message.l }); },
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
export function BattleArena({ me, rival, side, transport, live, map, event, onEnd }: { me: Fighter; rival: Fighter; side: 'a' | 'b'; transport: Transport; live: boolean; map: ArenaMap; event: ArenaEvent; onEnd: (result: BattleResult) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const joystick = useRef<Point>({ x: 0, y: 0 });
  const joystickPointer = useRef<number | null>(null);
  const [stick, setStick] = useState<Point>({ x: 0, y: 0 });
  const attack = useRef(false);
  const superPressed = useRef(false);
  const gadgetPressed = useRef(false);
  const tapAim = useRef<Point | null>(null);
  const finish = useRef(onEnd);
  finish.current = onEnd;
  const myStats = withPerk(brawlerStats(me.brawler, me.power), me.perk);
  const rivalStats = withPerk(brawlerStats(rival.brawler, rival.power), rival.perk);
  const [hud, setHud] = useState({ hp: myStats.hp, rivalHp: rivalStats.hp, seconds: event.seconds, charge: 0, gadgets: me.gadget === -1 ? 0 : 3, rivalMax: rivalStats.hp });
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
    const mine = withPerk(brawlerStats(me.brawler, me.power), me.perk); const theirs = withPerk(brawlerStats(rival.brawler, rival.power), rival.perk);
    const myShotStyle = projectileStyle(mine); const rivalShotStyle = projectileStyle(theirs);
    const shotPalette = { gold: color('--arena-gold'), blue: colors.me, purple: color('--primary'), fire: color('--shot-fire'), leaf: color('--shot-leaf'), ice: color('--shot-ice'), ink: color('--background'), light: colors.text };
    const state = combatState(spawnPoint(side), mine.hp); let position = state.position; let hp = state.hp; let gadgetUses = me.gadget === -1 ? 0 : 3; let lastGadget = -Infinity;
    let rivalTarget = spawnPoint(side === 'a' ? 'b' : 'a'); let rivalShown = rivalTarget; let rivalHp = theirs.hp; let rivalShield = false; let rivalHiddenAbility = false;
    let myBullets: Bullet[] = []; let enemyBullets: Bullet[] = [];
    let charge = 0; let lastAim = direction(position, rivalTarget);
    const keys = new Set<string>();
    const started = performance.now(); let last = started; let lastShot = -Infinity; let lastSend = 0; let lastHud = 0; let lastHeard = started; let ended = false; let frame = 0;
    const showHud = (now: number) => setHud({ hp: Math.max(0, Math.round(hp)), rivalHp: Math.max(0, Math.round(rivalHp)), seconds: Math.max(0, Math.ceil(event.seconds - (now - started) / 1000)), charge, gadgets: gadgetUses, rivalMax: theirs.hp });
    const end = (result: BattleResult) => { if (ended) return; ended = true; showHud(performance.now()); finish.current(result); };
    const unsubscribe = transport.subscribe(message => {
      if (ended) return;
      lastHeard = performance.now();
      if (message.t === 's') { rivalTarget = { x: message.x, y: message.y }; rivalHp = Math.min(theirs.hp, message.hp); rivalShield = message.sh; rivalHiddenAbility = Boolean(message.hidden); if (rivalHp <= 0) end('win'); }
      else if (message.t === 'b') enemyBullets.push({ x: message.x, y: message.y, dx: message.dx, dy: message.dy, travelled: 0, range: theirs.range, power: message.p, lob: message.l });
      else end('win');
    });
    const moveKeys = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' ', 'e', 'g'];
    const keyDown = (keyEvent: KeyboardEvent) => { const key = keyEvent.key.toLowerCase(); if (!moveKeys.includes(key) || (keyEvent.target instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(keyEvent.target.tagName))) return; keyEvent.preventDefault(); if (key === 'e') superPressed.current = true; else if (key === 'g') gadgetPressed.current = true; else keys.add(key); };
    const keyUp = (keyEvent: KeyboardEvent) => { keys.delete(keyEvent.key.toLowerCase()); };
    const clearControls = () => { keys.clear(); joystick.current = { x: 0, y: 0 }; joystickPointer.current = null; setStick({ x: 0, y: 0 }); attack.current = false; superPressed.current = false; gadgetPressed.current = false; };
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp); window.addEventListener('blur', clearControls);
    const fire = (shots: Shot[], origin = position) => {
      for (const shot of shots) {
        myBullets.push({ x: origin.x, y: origin.y, dx: shot.dx, dy: shot.dy, travelled: 0, range: mine.range, power: shot.power, lob: shot.lob });
        transport.send({ t: 'b', x: origin.x, y: origin.y, dx: shot.dx, dy: shot.dy, p: shot.power, l: shot.lob });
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
      if (!hiddenFrom(rivalShown, position, map.bushes) && !(rivalHiddenAbility && Math.hypot(rivalShown.x - position.x, rivalShown.y - position.y) > 110)) fighter(rivalShown, colors.rival, rival.name, rival.brawler, rivalHp, theirs.hp, rivalShield);
      context.globalAlpha = elapsed < state.hiddenUntil ? 0.45 : 1;
      fighter(position, colors.me, 'You', me.brawler, hp, mine.hp, elapsed < state.shieldUntil); context.globalAlpha = 1;
      if (elapsed < state.helperUntil) { context.strokeStyle = colors.me; context.lineWidth = 4; context.beginPath(); context.arc(state.helperAt.x, state.helperAt.y, state.zone ? 95 : 18, 0, Math.PI * 2); context.stroke(); context.fillStyle = colors.text; context.font = 'bold 16px sans-serif'; context.fillText(state.zone ? 'SPARK ZONE' : 'HELPER', state.helperAt.x, state.helperAt.y - 22); }
      for (const bullet of myBullets) drawProjectile(context, bullet, myShotStyle, colors.me, shotPalette, elapsed);
      for (const bullet of enemyBullets) drawProjectile(context, bullet, rivalShotStyle, colors.rival, shotPalette, elapsed);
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
      const input = { x: (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0) + joystick.current.x, y: (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0) + joystick.current.y };
      position = moveStep(position, input, mine.speed * (elapsed < state.slowUntil ? 0.5 : 1), seconds, map.walls); state.position = position; state.hp = hp;
      const blend = 1 - Math.exp(-seconds * 14);
      rivalShown = { x: rivalShown.x + (rivalTarget.x - rivalShown.x) * blend, y: rivalShown.y + (rivalTarget.y - rivalShown.y) * blend };
      const rivalHidden = hiddenFrom(rivalShown, position, map.bushes) || (rivalHiddenAbility && Math.hypot(rivalShown.x - position.x, rivalShown.y - position.y) > 110);
      if (!rivalHidden) lastAim = direction(position, rivalShown);
      if (tapAim.current) lastAim = direction(position, tapAim.current);
      if ((tapAim.current || attack.current || keys.has(' ')) && now - lastShot >= mine.reload) { lastShot = now; state.hiddenUntil = 0; fire(attackShots(mine.attack, lastAim)); }
      tapAim.current = null;
      if (superPressed.current && charge >= SUPER_CHARGE) {
        charge = 0;
        fire(activateAbility(state, mine.super, mine, lastAim, map.walls, elapsed), state.position); position = state.position; hp = state.hp;
      }
      superPressed.current = false;
      if (gadgetPressed.current && gadgetUses > 0 && now - lastGadget >= 5000) {
        gadgetUses -= 1; lastGadget = now;
        fire(activateGadget(state, gadgetKind(mine.gadgets[me.gadget ?? 0] ?? ''), mine, lastAim, map.walls, elapsed), state.position); position = state.position; hp = state.hp;
      }
      gadgetPressed.current = false;
      fire(helperShots(state, rivalShown, elapsed), state.helperAt);
      myBullets = myBullets.map(bullet => advanceBullet(bullet, seconds)).filter(bullet => {
        if (!bulletAlive(bullet, map.walls)) return false;
        if (bulletHits(bullet, rivalShown)) { charge = chargeAfterHit(charge, bullet.power); return false; }
        return true;
      });
      enemyBullets = incomingDamage(state, enemyBullets, theirs, event, map.walls, seconds, elapsed); hp = state.hp;
      if (now - lastSend >= SEND_MS) { lastSend = now; transport.send({ t: 's', x: position.x, y: position.y, hp, sh: elapsed < state.shieldUntil, hidden: elapsed < state.hiddenUntil, perk: me.perk ?? 0 }); }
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
    return () => { disposed = true; artwork.onload = null; ended = true; cancelAnimationFrame(frame); unsubscribe(); window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); window.removeEventListener('blur', clearControls); };
  }, [me.brawler, me.power, me.perk, me.gadget, rival.brawler, rival.power, rival.name, side, transport, live, map, event]);

  const moveStick = (pointer: React.PointerEvent<HTMLButtonElement>) => {
    if (joystickPointer.current !== pointer.pointerId) return;
    const box = pointer.currentTarget.getBoundingClientRect();
    const radius = box.width * 0.28;
    const x = pointer.clientX - box.left - box.width / 2;
    const y = pointer.clientY - box.top - box.height / 2;
    const distance = Math.hypot(x, y);
    const scale = distance > radius ? radius / distance : 1;
    setStick({ x: x * scale, y: y * scale });
    joystick.current = distance < 8 ? { x: 0, y: 0 } : { x: x * scale / radius, y: y * scale / radius };
  };
  const stopStick = (pointer: React.PointerEvent<HTMLButtonElement>) => {
    if (joystickPointer.current !== pointer.pointerId) return;
    joystickPointer.current = null; joystick.current = { x: 0, y: 0 }; setStick({ x: 0, y: 0 });
  };
  const stopAttack = () => { attack.current = false; };
  const percent = Math.round((hud.charge / SUPER_CHARGE) * 100);
  return <div className="battle" data-testid="battle-arena" data-art-ready={artReady} data-shot-style={projectileStyle(myStats)}>
    <div className="battle-hud">
      <p aria-label="Your health"><strong>You</strong> {hud.hp} / {myStats.hp}<span className="hud-health-track"><span style={{ width: `${hud.hp / myStats.hp * 100}%` }} /></span></p>
      <p aria-label="Time left" className="battle-clock">{hud.seconds}s</p>
      <p aria-label="Rival health"><strong>{rival.name}</strong> {hud.rivalHp} / {hud.rivalMax}<span className="hud-health-track"><span style={{ width: `${hud.rivalHp / hud.rivalMax * 100}%` }} /></span></p>
    </div>
    <canvas ref={canvas} width={ARENA.width} height={ARENA.height} className="battle-canvas" aria-label="Battle arena. Tap or click to shoot." onPointerDown={pointer => {
      const box = pointer.currentTarget.getBoundingClientRect();
      tapAim.current = { x: (pointer.clientX - box.left) * (ARENA.width / box.width), y: (pointer.clientY - box.top) * (ARENA.height / box.height) };
    }} />
    <div className="battle-controls">
      <button type="button" className="battle-joystick" aria-label="Movement joystick" onPointerDown={pointer => { if (joystickPointer.current !== null) return; pointer.preventDefault(); joystickPointer.current = pointer.pointerId; pointer.currentTarget.setPointerCapture(pointer.pointerId); moveStick(pointer); }} onPointerMove={moveStick} onPointerUp={stopStick} onLostPointerCapture={stopStick} onPointerCancel={stopStick}>
        <span className="joystick-knob" style={{ transform: `translate(${stick.x}px, ${stick.y}px)` }} /><span className="joystick-label">MOVE</span>
      </button>
      <p className="battle-keyboard-hint">↑ ↓ ← →<span>Arrow keys to move</span></p>
      <p className="panel-hint">Drag the joystick on iPad, or use arrow keys or W A S D on a laptop. Hold Space or Attack to fire, or tap the arena to aim yourself. Landing hits charges your super ({superNames[myStats.super]}) — press E or Super when it’s full. Press G or Gadget for your selected trick (three uses, five seconds between uses). Walls block straight shots, and bushes hide you until someone gets close.</p>
      <div className="battle-buttons">
        <button type="button" className="soft-button battle-gadget" disabled={hud.gadgets <= 0} onClick={() => { gadgetPressed.current = true; }}>Gadget · {hud.gadgets}</button>
        <button type="button" className="soft-button battle-super" aria-label={`Super move, ${percent}% charged`} disabled={percent < 100} onClick={() => { superPressed.current = true; }}><Zap size={18} /> {percent < 100 ? `Super ${percent}%` : 'Super!'}</button>
        <button type="button" className="dark-button battle-attack" onPointerDown={pointer => { pointer.currentTarget.setPointerCapture(pointer.pointerId); attack.current = true; }} onPointerUp={stopAttack} onLostPointerCapture={stopAttack} onPointerCancel={stopAttack}><Crosshair size={26} /> Attack</button>
      </div>
    </div>
  </div>;
}
