import { z } from 'zod';

export const ARENA = { width: 800, height: 500, radius: 22, bulletRadius: 7, bulletSpeed: 520 };
export const DAILY_REWARD = 50;
export const EARN_AMOUNT = 5;
export const EARN_MIN_SECONDS = 20;
export const DAILY_EARN_CAP = 400;
export const STAR_DROP_COST = 100;
export const WIN_REWARD = 25;
export const MAX_POWER = 10;
export const MAXED_REFUND = 50;
export const BATTLE_SECONDS = 90;
export const STARTER_BRAWLER = 'bolt';

export type Rarity = 'starter' | 'rare' | 'epic' | 'legendary';
export type AttackStyle = 'shot' | 'spread' | 'lob';
export type SuperKind = 'megashot' | 'ring' | 'heal' | 'dash' | 'shield';
export type Brawler = { id: string; name: string; rarity: Rarity; hp: number; damage: number; speed: number; reload: number; range: number; attack: AttackStyle; super: SuperKind; blurb: string };
/** Bored Club's own brawlers. */
export const brawlers: Brawler[] = [
  { id: 'bolt', name: 'Bolt', rarity: 'starter', hp: 3200, damage: 210, speed: 210, reload: 650, range: 420, attack: 'shot', super: 'megashot', blurb: 'A steady all-rounder. Everyone starts with Bolt.' },
  { id: 'ember', name: 'Ember', rarity: 'rare', hp: 2800, damage: 260, speed: 220, reload: 800, range: 380, attack: 'spread', super: 'ring', blurb: 'Hits hard, but can’t take many hits.' },
  { id: 'brick', name: 'Brick', rarity: 'rare', hp: 4600, damage: 190, speed: 170, reload: 750, range: 300, attack: 'spread', super: 'shield', blurb: 'Slow and very tough. Get in close.' },
  { id: 'frost', name: 'Frost', rarity: 'rare', hp: 3000, damage: 150, speed: 215, reload: 380, range: 400, attack: 'shot', super: 'heal', blurb: 'Fires fast, light shots.' },
  { id: 'pixel', name: 'Pixel', rarity: 'rare', hp: 3000, damage: 200, speed: 225, reload: 600, range: 400, attack: 'shot', super: 'dash', blurb: 'Quick on her feet and zips out of trouble.' },
  { id: 'gloop', name: 'Gloop', rarity: 'rare', hp: 3300, damage: 230, speed: 195, reload: 900, range: 430, attack: 'lob', super: 'heal', blurb: 'Lobs goo right over walls.' },
  { id: 'sprocket', name: 'Sprocket', rarity: 'rare', hp: 3800, damage: 180, speed: 200, reload: 500, range: 360, attack: 'shot', super: 'shield', blurb: 'A sturdy tinkerer who keeps the shots coming.' },
  { id: 'vine', name: 'Vine', rarity: 'epic', hp: 3600, damage: 300, speed: 200, reload: 950, range: 460, attack: 'lob', super: 'megashot', blurb: 'Long-range lobs that really sting.' },
  { id: 'ghost', name: 'Ghost', rarity: 'epic', hp: 2600, damage: 240, speed: 260, reload: 600, range: 360, attack: 'shot', super: 'dash', blurb: 'The fastest brawler in the club.' },
  { id: 'cinder', name: 'Cinder', rarity: 'epic', hp: 3100, damage: 280, speed: 215, reload: 850, range: 320, attack: 'spread', super: 'dash', blurb: 'Dashes in and blasts up close.' },
  { id: 'mossy', name: 'Mossy', rarity: 'epic', hp: 4200, damage: 220, speed: 185, reload: 700, range: 380, attack: 'shot', super: 'heal', blurb: 'Tough to wear down — heals mid-fight.' },
  { id: 'zap', name: 'Zap', rarity: 'epic', hp: 2700, damage: 170, speed: 235, reload: 330, range: 410, attack: 'shot', super: 'ring', blurb: 'A blur of tiny, rapid sparks.' },
  { id: 'nova', name: 'Nova', rarity: 'legendary', hp: 3400, damage: 350, speed: 225, reload: 900, range: 500, attack: 'shot', super: 'ring', blurb: 'Huge damage from far away.' },
  { id: 'titan', name: 'Titan', rarity: 'legendary', hp: 5200, damage: 280, speed: 180, reload: 850, range: 340, attack: 'spread', super: 'shield', blurb: 'A walking wall with a big punch.' },
  { id: 'comet', name: 'Comet', rarity: 'legendary', hp: 3200, damage: 340, speed: 210, reload: 1000, range: 520, attack: 'lob', super: 'megashot', blurb: 'Drops heavy hits from across the map.' },
  { id: 'rumble', name: 'Rumble', rarity: 'legendary', hp: 4800, damage: 260, speed: 190, reload: 800, range: 330, attack: 'spread', super: 'ring', blurb: 'Shakes the whole arena when the super lands.' },
];
export const attackNames: Record<AttackStyle, string> = { shot: 'Straight shot', spread: 'Three-way blast', lob: 'Lobs over walls' };
export const superNames: Record<SuperKind, string> = { megashot: 'Mega shot (triple damage)', ring: 'Ring of sparks', heal: 'Patch up (heals 40%)', dash: 'Dash', shield: 'Shield (half damage for 4s)' };
export const findBrawler = (id: string) => brawlers.find(brawler => brawler.id === id) ?? null;
export const isBrawlerId = (id: unknown): id is string => typeof id === 'string' && brawlers.some(brawler => brawler.id === id);
export const clampPower = (power: number) => Math.min(MAX_POWER, Math.max(1, Math.round(Number.isFinite(power) ? power : 1)));

/** Each power level adds 5% health and damage. */
export function brawlerStats(id: string, power: number) {
  const base = findBrawler(id) ?? brawlers[0]!;
  const scale = 1 + 0.05 * (clampPower(power) - 1);
  return { ...base, hp: Math.round(base.hp * scale), damage: Math.round(base.damage * scale) };
}

export type Point = { x: number; y: number };
export const spawnPoint = (side: 'a' | 'b'): Point => ({ x: side === 'a' ? 110 : ARENA.width - 110, y: ARENA.height / 2 });
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const clampToArena = (point: Point): Point => ({ x: clamp(point.x, ARENA.radius, ARENA.width - ARENA.radius), y: clamp(point.y, ARENA.radius, ARENA.height - ARENA.radius) });
export function direction(from: Point, to: Point): Point {
  const dx = to.x - from.x; const dy = to.y - from.y; const length = Math.hypot(dx, dy);
  return length < 0.001 ? { x: 1, y: 0 } : { x: dx / length, y: dy / length };
}
export type Rect = { x: number; y: number; w: number; h: number };
export type ArenaMap = { id: string; name: string; walls: Rect[]; bushes: Rect[] };
/** Bored Club's own maps. Walls stop brawlers and straight shots; bushes hide whoever stands in them. */
export const arenaMaps: ArenaMap[] = [
  { id: 'neon-yard', name: 'Neon Yard', walls: [{ x: 370, y: 200, w: 60, h: 100 }], bushes: [{ x: 150, y: 50, w: 130, h: 90 }, { x: 520, y: 360, w: 130, h: 90 }] },
  { id: 'twin-pillars', name: 'Twin Pillars', walls: [{ x: 250, y: 110, w: 40, h: 120 }, { x: 510, y: 270, w: 40, h: 120 }], bushes: [{ x: 355, y: 30, w: 90, h: 90 }, { x: 355, y: 380, w: 90, h: 90 }] },
  { id: 'crossroads', name: 'Crossroads', walls: [{ x: 300, y: 90, w: 200, h: 30 }, { x: 300, y: 380, w: 200, h: 30 }, { x: 385, y: 200, w: 30, h: 100 }], bushes: [{ x: 40, y: 40, w: 110, h: 90 }, { x: 650, y: 370, w: 110, h: 90 }, { x: 200, y: 210, w: 90, h: 80 }, { x: 510, y: 210, w: 90, h: 80 }] },
  { id: 'hide-park', name: 'Hide Park', walls: [{ x: 200, y: 230, w: 50, h: 40 }, { x: 550, y: 230, w: 50, h: 40 }], bushes: [{ x: 300, y: 90, w: 200, h: 110 }, { x: 300, y: 300, w: 200, h: 110 }] },
];
export type EventId = 'duel' | 'storm' | 'glass';
export type ArenaEvent = { id: EventId; name: string; blurb: string; seconds: number; damageScale: number; storm: boolean; maps: string[] };
export const arenaEvents: ArenaEvent[] = [
  { id: 'duel', name: 'Knockout Duel', blurb: 'The classic: knock out your rival before the clock runs out.', seconds: BATTLE_SECONDS, damageScale: 1, storm: false, maps: ['neon-yard', 'twin-pillars', 'crossroads', 'hide-park'] },
  { id: 'storm', name: 'Storm Ring', blurb: 'A storm closes in from the edges. Stay inside the ring or lose health.', seconds: BATTLE_SECONDS, damageScale: 1, storm: true, maps: ['hide-park', 'neon-yard'] },
  { id: 'glass', name: 'Glass Cannon', blurb: 'Every hit does double damage. Short, wild, 60-second fights.', seconds: 60, damageScale: 2, storm: false, maps: ['twin-pillars', 'crossroads'] },
];
export const findEvent = (id: string) => arenaEvents.find(event => event.id === id) ?? arenaEvents[0]!;
/** Both players get the same map: it is picked from the event's maps by the battle's id. */
export function mapForBattle(eventId: string, seed: string): ArenaMap {
  const event = findEvent(eventId);
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  const id = event.maps[hash % event.maps.length];
  return arenaMaps.find(map => map.id === id) ?? arenaMaps[0]!;
}
export const STORM = { start: 520, end: 90, closeSeconds: 60, damagePerSecond: 300 };
export const arenaCenter: Point = { x: ARENA.width / 2, y: ARENA.height / 2 };
/** The safe ring shrinks steadily for the first minute, then stays small. */
export const stormRadius = (elapsedSeconds: number) => STORM.start - (STORM.start - STORM.end) * clamp(elapsedSeconds / STORM.closeSeconds, 0, 1);
export const inStorm = (point: Point, elapsedSeconds: number) => Math.hypot(point.x - arenaCenter.x, point.y - arenaCenter.y) > stormRadius(elapsedSeconds);

const inRect = (point: Point, rect: Rect, margin = 0) => point.x >= rect.x - margin && point.x <= rect.x + rect.w + margin && point.y >= rect.y - margin && point.y <= rect.y + rect.h + margin;
export function touchesWall(point: Point, walls: Rect[], radius = ARENA.radius) {
  return walls.some(wall => Math.hypot(point.x - clamp(point.x, wall.x, wall.x + wall.w), point.y - clamp(point.y, wall.y, wall.y + wall.h)) < radius);
}
/** Moves at the brawler's speed (diagonals are not faster), stays inside the arena and never walks through a wall. */
export function moveStep(position: Point, input: Point, speed: number, seconds: number, walls: Rect[] = []): Point {
  const length = Math.hypot(input.x, input.y);
  if (length < 0.001) return clampToArena(position);
  const next = clampToArena({ x: position.x + (input.x / length) * speed * seconds, y: position.y + (input.y / length) * speed * seconds });
  if (!touchesWall(next, walls)) return next;
  const slideX = { x: next.x, y: position.y };
  if (!touchesWall(slideX, walls)) return slideX;
  const slideY = { x: position.x, y: next.y };
  return touchesWall(slideY, walls) ? position : slideY;
}
export const BUSH_REVEAL = 110;
export const inBush = (point: Point, bushes: Rect[]) => bushes.some(bush => inRect(point, bush));
/** A brawler standing in a bush can only be seen from close by. */
export const hiddenFrom = (target: Point, viewer: Point, bushes: Rect[]) => inBush(target, bushes) && Math.hypot(target.x - viewer.x, target.y - viewer.y) > BUSH_REVEAL;

export type Bullet = { x: number; y: number; dx: number; dy: number; travelled: number; range: number; power: number; lob: boolean };
export function advanceBullet(bullet: Bullet, seconds: number): Bullet {
  const step = ARENA.bulletSpeed * seconds;
  return { ...bullet, x: bullet.x + bullet.dx * step, y: bullet.y + bullet.dy * step, travelled: bullet.travelled + step };
}
/** Straight shots stop at walls; lobbed shots fly over them. */
export const bulletAlive = (bullet: Bullet, walls: Rect[] = []) => bullet.travelled <= bullet.range && bullet.x >= 0 && bullet.x <= ARENA.width && bullet.y >= 0 && bullet.y <= ARENA.height && (bullet.lob || !walls.some(wall => inRect(bullet, wall, ARENA.bulletRadius)));
export const bulletHits = (bullet: Point, target: Point) => Math.hypot(bullet.x - target.x, bullet.y - target.y) <= ARENA.radius + ARENA.bulletRadius;

/** True when a straight shot between two points would not run into a wall. */
export function clearLine(from: Point, to: Point, walls: Rect[]) {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 10));
  for (let step = 1; step < steps; step += 1) {
    const point = { x: from.x + ((to.x - from.x) * step) / steps, y: from.y + ((to.y - from.y) * step) / steps };
    if (walls.some(wall => inRect(point, wall, ARENA.bulletRadius))) return false;
  }
  return true;
}
export type Shot = { dx: number; dy: number; power: number; lob: boolean };
const turned = (aim: Point, degrees: number): Point => { const angle = (degrees * Math.PI) / 180; return { x: aim.x * Math.cos(angle) - aim.y * Math.sin(angle), y: aim.x * Math.sin(angle) + aim.y * Math.cos(angle) }; };
/** One press of attack: a straight shot, three weaker shots in a fan, or a lob that clears walls. */
export function attackShots(style: AttackStyle, aim: Point): Shot[] {
  if (style === 'spread') return [-14, 0, 14].map(degrees => { const way = turned(aim, degrees); return { dx: way.x, dy: way.y, power: 0.45, lob: false }; });
  return [{ dx: aim.x, dy: aim.y, power: 1, lob: style === 'lob' }];
}
export const SUPER_CHARGE = 4;
export const SUPER_HEAL = 0.4;
export const SUPER_DASH = 180;
export const SHIELD_SECONDS = 4;
/** Supers that fire: one triple-damage shot, or twelve sparks in every direction. The others fire nothing. */
export function superShots(kind: SuperKind, aim: Point): Shot[] {
  if (kind === 'megashot') return [{ dx: aim.x, dy: aim.y, power: 3, lob: false }];
  if (kind === 'ring') return Array.from({ length: 12 }, (_, index) => { const way = turned(aim, index * 30); return { dx: way.x, dy: way.y, power: 0.6, lob: false }; });
  return [];
}
/** A full super needs four full-strength hits; weaker shots charge it by their strength. */
export const chargeAfterHit = (charge: number, shotPower: number) => Math.min(SUPER_CHARGE, charge + Math.min(1, shotPower));
/** Damage one shot does, after the event's rules and the target's shield. */
export const shotDamage = (damage: number, shotPower: number, damageScale: number, shielded: boolean) => Math.round(damage * shotPower * damageScale * (shielded ? 0.5 : 1));

export const TROPHY_WIN = 8;
export const TROPHY_LOSS = 5;
export const ranks = [{ name: 'Rookie', min: 0 }, { name: 'Scrapper', min: 20 }, { name: 'Striker', min: 60 }, { name: 'Ace', min: 120 }, { name: 'Champion', min: 250 }, { name: 'Legend', min: 500 }];
/** The rank a trophy count earns, and how many more trophies the next rank needs (null at the top). */
export function rankFor(trophies: number) {
  let index = 0;
  ranks.forEach((rank, position) => { if (trophies >= rank.min) index = position; });
  const next = ranks[index + 1];
  return { name: ranks[index]!.name, toNext: next ? next.min - trophies : null, nextName: next?.name ?? null };
}

/** When the clock runs out, whoever kept the bigger share of their health wins. */
export function timeUpResult(myHp: number, myMax: number, rivalHp: number, rivalMax: number): 'win' | 'lose' | 'draw' {
  const mine = myHp / myMax; const theirs = rivalHp / rivalMax;
  return Math.abs(mine - theirs) < 0.005 ? 'draw' : mine > theirs ? 'win' : 'lose';
}

export type StarDropRoll = { kind: 'coins'; coins: number } | { kind: 'brawler'; brawlerId: string };
/** 55% bonus coins (20–60); otherwise a brawler: 60% rare, 30% epic, 10% legendary. */
export function rollStarDrop(random: () => number): StarDropRoll {
  if (random() < 0.55) return { kind: 'coins', coins: 20 + Math.floor(random() * 41) };
  const rarityRoll = random();
  const rarity: Rarity = rarityRoll < 0.6 ? 'rare' : rarityRoll < 0.9 ? 'epic' : 'legendary';
  const pool = brawlers.filter(brawler => brawler.rarity === rarity);
  return { kind: 'brawler', brawlerId: (pool[Math.floor(random() * pool.length)] ?? pool[0]!).id };
}

const blockedWords = ['fuck', 'shit', 'bitch', 'nigg', 'fag', 'cunt', 'rape', 'nazi', 'porn', 'sex'];
export const nicknameInput = z.object({ nickname: z.string().trim().regex(/^[A-Za-z0-9 _-]{3,16}$/, 'Use 3–16 letters, numbers, spaces, - or _.').refine(value => !blockedWords.some(word => value.toLowerCase().replace(/[^a-z]/g, '').includes(word)), 'Please choose a friendlier nickname.') });
export const eventIds = ['duel', 'storm', 'glass'] as const;
export const brawlerInput = z.object({ brawler: z.string().refine(isBrawlerId, 'Unknown brawler.'), event: z.enum(eventIds).default('duel') });
export const leaderboardInput = z.object({ by: z.enum(['coins', 'trophies']).default('coins') });
export const battleIdInput = z.object({ id: z.string().uuid() });
export const earnInput = z.object({ source: z.enum(['game', 'video']) });

export type BattleMessage = { t: 's'; x: number; y: number; hp: number; sh: boolean } | { t: 'b'; x: number; y: number; dx: number; dy: number; p: number; l: boolean } | { t: 'dead' };
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
/** Messages from the other player are untrusted: keep only well-formed ones, clamped to the arena. */
export function parseBattleMessage(raw: unknown): BattleMessage | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const message = raw as Record<string, unknown>;
  if (message['t'] === 'dead') return { t: 'dead' };
  if (!finite(message['x']) || !finite(message['y'])) return null;
  const point = clampToArena({ x: message['x'], y: message['y'] });
  if (message['t'] === 's' && finite(message['hp'])) return { t: 's', ...point, hp: Math.max(0, message['hp']), sh: message['sh'] === true };
  if (message['t'] === 'b' && finite(message['dx']) && finite(message['dy'])) {
    const aim = direction({ x: 0, y: 0 }, { x: message['dx'], y: message['dy'] });
    return { t: 'b', ...point, dx: aim.x, dy: aim.y, p: finite(message['p']) ? clamp(message['p'], 0.2, 3) : 1, l: message['l'] === true };
  }
  return null;
}

export type PlayerBrawler = { id: string; power: number; trophies: number };
export type PlayerState = { nickname: string; coins: number; totalEarned: number; wins: number; trophies: number; earnedToday: number; dailyAwarded: boolean; brawlers: PlayerBrawler[] };
export type Fighter = { brawler: string; power: number; name: string };
export type BattleView = { id: string; status: 'waiting' | 'active' | 'done'; side: 'a' | 'b'; me: Fighter; rival: Fighter | null; winner: 'me' | 'rival' | null; reward: number; event: EventId; trophies: number };
