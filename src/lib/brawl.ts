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
export type Brawler = { id: string; name: string; rarity: Rarity; hp: number; damage: number; speed: number; reload: number; range: number; blurb: string };
export const brawlers: Brawler[] = [
  { id: 'bolt', name: 'Bolt', rarity: 'starter', hp: 3200, damage: 420, speed: 210, reload: 650, range: 420, blurb: 'A steady all-rounder. Everyone starts with Bolt.' },
  { id: 'ember', name: 'Ember', rarity: 'rare', hp: 2800, damage: 520, speed: 220, reload: 800, range: 380, blurb: 'Hits hard, but can’t take many hits.' },
  { id: 'brick', name: 'Brick', rarity: 'rare', hp: 4600, damage: 380, speed: 170, reload: 750, range: 300, blurb: 'Slow and very tough. Get in close.' },
  { id: 'frost', name: 'Frost', rarity: 'rare', hp: 3000, damage: 300, speed: 215, reload: 380, range: 400, blurb: 'Fires fast, light shots.' },
  { id: 'vine', name: 'Vine', rarity: 'epic', hp: 3600, damage: 600, speed: 200, reload: 950, range: 460, blurb: 'Long-range shots that really sting.' },
  { id: 'ghost', name: 'Ghost', rarity: 'epic', hp: 2600, damage: 480, speed: 260, reload: 600, range: 360, blurb: 'The fastest brawler in the club.' },
  { id: 'nova', name: 'Nova', rarity: 'legendary', hp: 3400, damage: 700, speed: 225, reload: 900, range: 500, blurb: 'Huge damage from far away.' },
  { id: 'titan', name: 'Titan', rarity: 'legendary', hp: 5200, damage: 560, speed: 180, reload: 850, range: 340, blurb: 'A walking wall with a big punch.' },
];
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
/** Moves at the brawler's speed (diagonals are not faster) and stays inside the arena. */
export function moveStep(position: Point, input: Point, speed: number, seconds: number): Point {
  const length = Math.hypot(input.x, input.y);
  if (length < 0.001) return clampToArena(position);
  return clampToArena({ x: position.x + (input.x / length) * speed * seconds, y: position.y + (input.y / length) * speed * seconds });
}
export type Bullet = { x: number; y: number; dx: number; dy: number; travelled: number; range: number };
export function advanceBullet(bullet: Bullet, seconds: number): Bullet {
  const step = ARENA.bulletSpeed * seconds;
  return { ...bullet, x: bullet.x + bullet.dx * step, y: bullet.y + bullet.dy * step, travelled: bullet.travelled + step };
}
export const bulletAlive = (bullet: Bullet) => bullet.travelled <= bullet.range && bullet.x >= 0 && bullet.x <= ARENA.width && bullet.y >= 0 && bullet.y <= ARENA.height;
export const bulletHits = (bullet: Point, target: Point) => Math.hypot(bullet.x - target.x, bullet.y - target.y) <= ARENA.radius + ARENA.bulletRadius;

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
export const brawlerInput = z.object({ brawler: z.string().refine(isBrawlerId, 'Unknown brawler.') });
export const battleIdInput = z.object({ id: z.string().uuid() });
export const earnInput = z.object({ source: z.enum(['game', 'video']) });

export type BattleMessage = { t: 's'; x: number; y: number; hp: number } | { t: 'b'; x: number; y: number; dx: number; dy: number } | { t: 'dead' };
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
/** Messages from the other player are untrusted: keep only well-formed ones, clamped to the arena. */
export function parseBattleMessage(raw: unknown): BattleMessage | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const message = raw as Record<string, unknown>;
  if (message['t'] === 'dead') return { t: 'dead' };
  if (!finite(message['x']) || !finite(message['y'])) return null;
  const point = clampToArena({ x: message['x'], y: message['y'] });
  if (message['t'] === 's' && finite(message['hp'])) return { t: 's', ...point, hp: Math.max(0, message['hp']) };
  if (message['t'] === 'b' && finite(message['dx']) && finite(message['dy'])) {
    const aim = direction({ x: 0, y: 0 }, { x: message['dx'], y: message['dy'] });
    return { t: 'b', ...point, dx: aim.x, dy: aim.y };
  }
  return null;
}

export type PlayerBrawler = { id: string; power: number };
export type PlayerState = { nickname: string; coins: number; totalEarned: number; wins: number; earnedToday: number; dailyAwarded: boolean; brawlers: PlayerBrawler[] };
export type Fighter = { brawler: string; power: number; name: string };
export type BattleView = { id: string; status: 'waiting' | 'active' | 'done'; side: 'a' | 'b'; me: Fighter; rival: Fighter | null; winner: 'me' | 'rival' | null; reward: number };
