import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair } from 'lucide-react';
import { ARENA, BATTLE_SECONDS, advanceBullet, brawlerStats, bulletAlive, bulletHits, direction, moveStep, parseBattleMessage, spawnPoint, timeUpResult, type BattleMessage, type Bullet, type Fighter, type Point } from '@/lib/brawl';
import { supabase } from '@/integrations/supabase/client';

export type BattleResult = 'win' | 'lose' | 'draw' | 'left';
export type Transport = { send: (message: BattleMessage) => void; subscribe: (listener: (message: BattleMessage) => void) => () => void; close: () => void };

/** A computer-controlled rival that follows the same rules, for practice without another player. */
export function createBotTransport(bot: Fighter, player: Fighter): Transport {
  const stats = brawlerStats(bot.brawler, bot.power);
  const playerStats = brawlerStats(player.brawler, player.power);
  const listeners = new Set<(message: BattleMessage) => void>();
  const emit = (message: BattleMessage) => listeners.forEach(listener => listener(message));
  let position = spawnPoint('b'); let hp = stats.hp; let target = spawnPoint('a');
  let incoming: Bullet[] = []; let sinceShot = 0; let strafe = 1; let sinceTurn = 0; let stopped = false;
  const STEP = 0.05;
  const timer = setInterval(() => {
    if (stopped) return;
    const toTarget = direction(position, target);
    const distance = Math.hypot(target.x - position.x, target.y - position.y);
    sinceTurn += STEP; if (sinceTurn > 1.4) { sinceTurn = 0; strafe = -strafe; }
    const input = distance > stats.range * 0.7 ? toTarget : { x: -toTarget.y * strafe, y: toTarget.x * strafe };
    position = moveStep(position, input, stats.speed * 0.8, STEP);
    sinceShot += STEP * 1000;
    if (sinceShot >= stats.reload * 1.5 && distance <= stats.range) { sinceShot = 0; emit({ t: 'b', x: position.x, y: position.y, dx: toTarget.x, dy: toTarget.y }); }
    incoming = incoming.map(bullet => advanceBullet(bullet, STEP)).filter(bullet => {
      if (!bulletAlive(bullet)) return false;
      if (bulletHits(bullet, position)) { hp = Math.max(0, hp - playerStats.damage); return false; }
      return true;
    });
    emit({ t: 's', x: position.x, y: position.y, hp });
    if (hp <= 0) { stopped = true; emit({ t: 'dead' }); }
  }, STEP * 1000);
  return {
    send: message => { if (message.t === 's') target = { x: message.x, y: message.y }; if (message.t === 'b') incoming.push({ x: message.x, y: message.y, dx: message.dx, dy: message.dy, travelled: 0, range: playerStats.range }); },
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
export function BattleArena({ me, rival, side, transport, live, onEnd }: { me: Fighter; rival: Fighter; side: 'a' | 'b'; transport: Transport; live: boolean; onEnd: (result: BattleResult) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pad = useRef<Record<Pad, boolean>>({ up: false, down: false, left: false, right: false });
  const attack = useRef(false);
  const tapAim = useRef<Point | null>(null);
  const finish = useRef(onEnd);
  finish.current = onEnd;
  const myStats = brawlerStats(me.brawler, me.power);
  const rivalStats = brawlerStats(rival.brawler, rival.power);
  const [hud, setHud] = useState({ hp: myStats.hp, rivalHp: rivalStats.hp, seconds: BATTLE_SECONDS });

  useEffect(() => {
    const element = canvas.current; const context = element?.getContext('2d');
    if (!element || !context) return;
    const style = getComputedStyle(element);
    const color = (name: string) => style.getPropertyValue(name).trim() || 'gray';
    const colors = { floor: color('--card'), line: color('--border'), me: color('--primary'), rival: color('--blue-deep'), text: color('--foreground'), hurt: color('--destructive'), track: color('--muted') };
    const mine = brawlerStats(me.brawler, me.power); const theirs = brawlerStats(rival.brawler, rival.power);
    let position = spawnPoint(side); let hp = mine.hp;
    let rivalTarget = spawnPoint(side === 'a' ? 'b' : 'a'); let rivalShown = rivalTarget; let rivalHp = theirs.hp;
    let myBullets: Bullet[] = []; let enemyBullets: Bullet[] = [];
    const keys = new Set<string>();
    const started = performance.now(); let last = started; let lastShot = -Infinity; let lastSend = 0; let lastHud = 0; let lastHeard = started; let ended = false; let frame = 0;
    const end = (result: BattleResult) => { if (ended) return; ended = true; setHud({ hp: Math.max(0, Math.round(hp)), rivalHp: Math.max(0, Math.round(rivalHp)), seconds: Math.max(0, Math.ceil(BATTLE_SECONDS - (performance.now() - started) / 1000)) }); finish.current(result); };
    const unsubscribe = transport.subscribe(message => {
      if (ended) return;
      lastHeard = performance.now();
      if (message.t === 's') { rivalTarget = { x: message.x, y: message.y }; rivalHp = Math.min(theirs.hp, message.hp); if (rivalHp <= 0) end('win'); }
      else if (message.t === 'b') enemyBullets.push({ x: message.x, y: message.y, dx: message.dx, dy: message.dy, travelled: 0, range: theirs.range });
      else end('win');
    });
    const moveKeys = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '];
    const keyDown = (event: KeyboardEvent) => { const key = event.key.toLowerCase(); if (!moveKeys.includes(key) || (event.target instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(event.target.tagName))) return; event.preventDefault(); keys.add(key); };
    const keyUp = (event: KeyboardEvent) => { keys.delete(event.key.toLowerCase()); };
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp);

    const draw = () => {
      context.fillStyle = colors.floor; context.fillRect(0, 0, ARENA.width, ARENA.height);
      context.strokeStyle = colors.line; context.lineWidth = 1;
      for (let x = 100; x < ARENA.width; x += 100) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, ARENA.height); context.stroke(); }
      for (let y = 100; y < ARENA.height; y += 100) { context.beginPath(); context.moveTo(0, y); context.lineTo(ARENA.width, y); context.stroke(); }
      const fighter = (point: Point, fill: string, name: string, health: number, max: number) => {
        context.fillStyle = fill; context.beginPath(); context.arc(point.x, point.y, ARENA.radius, 0, Math.PI * 2); context.fill();
        context.fillStyle = colors.track; context.fillRect(point.x - 30, point.y - 40, 60, 6);
        context.fillStyle = health / max < 0.3 ? colors.hurt : fill; context.fillRect(point.x - 30, point.y - 40, 60 * Math.max(0, health / max), 6);
        context.fillStyle = colors.text; context.font = '600 13px sans-serif'; context.textAlign = 'center'; context.fillText(name, point.x, point.y - 47);
      };
      fighter(rivalShown, colors.rival, rival.name, rivalHp, theirs.hp);
      fighter(position, colors.me, 'You', hp, mine.hp);
      const shots = (list: Bullet[], fill: string) => { context.fillStyle = fill; for (const bullet of list) { context.beginPath(); context.arc(bullet.x, bullet.y, ARENA.bulletRadius, 0, Math.PI * 2); context.fill(); } };
      shots(myBullets, colors.me); shots(enemyBullets, colors.rival);
    };
    const tick = (now: number) => {
      if (ended) return;
      const seconds = Math.min(0.05, (now - last) / 1000); last = now;
      const held = pad.current;
      const input = { x: (keys.has('arrowright') || keys.has('d') || held.right ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') || held.left ? 1 : 0), y: (keys.has('arrowdown') || keys.has('s') || held.down ? 1 : 0) - (keys.has('arrowup') || keys.has('w') || held.up ? 1 : 0) };
      position = moveStep(position, input, mine.speed, seconds);
      const blend = 1 - Math.exp(-seconds * 14);
      rivalShown = { x: rivalShown.x + (rivalTarget.x - rivalShown.x) * blend, y: rivalShown.y + (rivalTarget.y - rivalShown.y) * blend };
      const aimAt = tapAim.current ?? (attack.current || keys.has(' ') ? rivalShown : null);
      if (aimAt && now - lastShot >= mine.reload) {
        lastShot = now; const aim = direction(position, aimAt);
        myBullets.push({ x: position.x, y: position.y, dx: aim.x, dy: aim.y, travelled: 0, range: mine.range });
        transport.send({ t: 'b', x: position.x, y: position.y, dx: aim.x, dy: aim.y });
      }
      tapAim.current = null;
      myBullets = myBullets.map(bullet => advanceBullet(bullet, seconds)).filter(bullet => bulletAlive(bullet) && !bulletHits(bullet, rivalShown));
      enemyBullets = enemyBullets.map(bullet => advanceBullet(bullet, seconds)).filter(bullet => {
        if (!bulletAlive(bullet)) return false;
        if (bulletHits(bullet, position)) { hp = Math.max(0, hp - theirs.damage); return false; }
        return true;
      });
      if (now - lastSend >= SEND_MS) { lastSend = now; transport.send({ t: 's', x: position.x, y: position.y, hp }); }
      const left = BATTLE_SECONDS - (now - started) / 1000;
      if (now - lastHud >= 200) { lastHud = now; setHud({ hp: Math.round(hp), rivalHp: Math.round(rivalHp), seconds: Math.max(0, Math.ceil(left)) }); }
      draw();
      if (hp <= 0) { transport.send({ t: 's', x: position.x, y: position.y, hp: 0 }); transport.send({ t: 'dead' }); end('lose'); return; }
      if (left <= 0) { end(timeUpResult(hp, mine.hp, rivalHp, theirs.hp)); return; }
      if (live && now - lastHeard > SILENCE_MS) { end('left'); return; }
      frame = requestAnimationFrame(tick);
    };
    draw();
    frame = requestAnimationFrame(tick);
    return () => { ended = true; cancelAnimationFrame(frame); unsubscribe(); window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); };
  }, [me.brawler, me.power, rival.brawler, rival.power, rival.name, side, transport, live]);

  const hold = (direction: Pad) => ({ onPointerDown: () => { pad.current[direction] = true; }, onPointerUp: () => { pad.current[direction] = false; }, onPointerLeave: () => { pad.current[direction] = false; }, onPointerCancel: () => { pad.current[direction] = false; } });
  const stopAttack = () => { attack.current = false; };
  return <div className="battle" data-testid="battle-arena">
    <div className="battle-hud">
      <p aria-label="Your health"><strong>You</strong> {hud.hp} / {myStats.hp}</p>
      <p aria-label="Time left" className="battle-clock">{hud.seconds}s</p>
      <p aria-label="Rival health"><strong>{rival.name}</strong> {hud.rivalHp} / {rivalStats.hp}</p>
    </div>
    <canvas ref={canvas} width={ARENA.width} height={ARENA.height} className="battle-canvas" aria-label="Battle arena. Tap or click to shoot." onPointerDown={event => {
      const box = event.currentTarget.getBoundingClientRect();
      tapAim.current = { x: (event.clientX - box.left) * (ARENA.width / box.width), y: (event.clientY - box.top) * (ARENA.height / box.height) };
    }} />
    <div className="battle-controls">
      <div className="battle-pad" role="group" aria-label="Move">
        <button type="button" aria-label="Move up" className="pad-up" {...hold('up')}><ArrowUp size={20} /></button>
        <button type="button" aria-label="Move left" className="pad-left" {...hold('left')}><ArrowLeft size={20} /></button>
        <button type="button" aria-label="Move down" className="pad-down" {...hold('down')}><ArrowDown size={20} /></button>
        <button type="button" aria-label="Move right" className="pad-right" {...hold('right')}><ArrowRight size={20} /></button>
      </div>
      <p className="panel-hint">Move with the arrows or W A S D. Hold Space or Attack to fire at your rival, or tap the arena to aim yourself.</p>
      <button type="button" className="dark-button battle-attack" onPointerDown={() => { attack.current = true; }} onPointerUp={stopAttack} onPointerLeave={stopAttack} onPointerCancel={stopAttack}><Crosshair size={18} /> Attack</button>
    </div>
  </div>;
}
