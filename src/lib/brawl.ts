import { z } from 'zod';
import roster from './fighter-roster.json';
import { avatarIds } from './avatars';

export const ARENA = { width: 800, height: 500, radius: 22, bulletRadius: 7, bulletSpeed: 520 };
export const DAILY_REWARD = 50;
export const EARN_AMOUNT = 5;
export const EARN_MIN_SECONDS = 20;
export const DAILY_EARN_CAP = 400;
export const STAR_DROP_COST = 100;
export const ABILITY_COST = 1000;
export const starDropInput = z.object({ free: z.boolean().default(false) });
export const practiceResultInput = z.object({ id: z.string().uuid(), outcome: z.enum(['win', 'lose', 'draw', 'left']) });
export const WIN_REWARD = 25;
export const MAX_POWER = 10;
export const MAXED_REFUND = 50;
export const BATTLE_SECONDS = 90;
export const STARTER_BRAWLER = 'bolt';
export const DAILY_POINTS = 100;
export const PLAY_POINTS = 10;
export const WIN_POINTS = 50;
export const fighterPrices: Record<Rarity, number> = { starter: 0, rare: 500, 'super-rare': 1000, epic: 2000, mythic: 3000, legendary: 5000, 'ultra-legendary': 10000 };
export const fighterPurchaseInput = z.object({ brawler: z.string().refine(id => isBrawlerId(id), 'Unknown fighter') });

export type Rarity = 'starter' | 'rare' | 'super-rare' | 'epic' | 'mythic' | 'legendary' | 'ultra-legendary';
export type AttackStyle = 'shot' | 'spread' | 'lob';
export type SuperKind = 'megashot' | 'ring' | 'heal' | 'dash' | 'shield' | 'helper' | 'stealth' | 'control' | 'zone' | 'barrage' | 'bomb';
export type GadgetKind = 'heal' | 'dash' | 'shield' | 'burst';
export type PerkKind = 'speed' | 'health' | 'reload' | 'damage';
export type Brawler = { id: string; name: string; rarity: Rarity; hp: number; damage: number; speed: number; reload: number; range: number; attack: AttackStyle; super: SuperKind; blurb: string; appearance: string; superDescription: string; starPowers: string[]; gadgets: string[] };
/** The fixed 111-fighter roster from Nadia's latest spreadsheet. First 16 ids preserve existing unlocks. */
export const brawlers = roster as Brawler[];
export function gadgetKind(description: string): GadgetKind {
  if (/heal|restores|hp|tonic|cheeseburger/i.test(description)) return 'heal';
  if (/dash|jump|speed|teleport|mobility/i.test(description)) return 'dash';
  if (/shield|invisible|protect|invulnerab/i.test(description)) return 'shield';
  return 'burst';
}
export function perkKind(description: string): PerkKind {
  if (/speed|movement/i.test(description)) return 'speed';
  if (/heal|hp|shield|health/i.test(description)) return 'health';
  if (/reload|ammo|attack speed/i.test(description)) return 'reload';
  return 'damage';
}
export const gadgetNames: Record<GadgetKind, string> = { heal: 'Restore 25% health', dash: 'Quick dash', shield: 'Shield for 3 seconds', burst: 'Three piercing shots' };
export const perkNames: Record<PerkKind, string> = { speed: '+10% movement speed', health: '+10% max health', reload: '15% faster reload', damage: '+10% damage' };
export const abilityTitle = (description: string) => description.replace(/^\d+\.\s*/, '').split(' (')[0] ?? description;
export function withPerk(stats: ReturnType<typeof brawlerStats>, choice = 0) {
  if (choice !== 0 && choice !== 1) return stats;
  const perk = perkKind(stats.starPowers[choice] ?? '');
  return { ...stats, hp: Math.round(stats.hp * (perk === 'health' ? 1.1 : 1)), damage: Math.round(stats.damage * (perk === 'damage' ? 1.1 : 1)), speed: stats.speed * (perk === 'speed' ? 1.1 : 1), reload: stats.reload * (perk === 'reload' ? 0.85 : 1) };
}
export const attackNames: Record<AttackStyle, string> = { shot: 'Straight shot', spread: 'Three-way blast', lob: 'Lobs over walls' };
export const superNames: Record<SuperKind, string> = { megashot: 'Piercing shot (triple damage)', ring: 'Ring of sparks', heal: 'Heal 40% health', dash: 'Dash with a close-range blast', shield: 'Shield for 4 seconds', helper: 'Helper fires for 6 seconds', stealth: 'Hidden for 4 seconds (revealed up close)', control: 'Slowing piercing blast', zone: 'Spark zone for 6 seconds', barrage: 'Five-shot piercing barrage', bomb: 'Five powerful lobs over walls' };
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
  if (kind === 'megashot' || kind === 'control') return [{ dx: aim.x, dy: aim.y, power: kind === 'control' ? 2 : 3, lob: true }];
  if (kind === 'barrage' || kind === 'bomb') return [-16, -8, 0, 8, 16].map(degrees => { const way = turned(aim, degrees); return { dx: way.x, dy: way.y, power: 0.8, lob: true }; });
  if (kind === 'ring') return Array.from({ length: 12 }, (_, index) => { const way = turned(aim, index * 30); return { dx: way.x, dy: way.y, power: 0.6, lob: false }; });
  return [];
}
/** A full super needs four full-strength hits; weaker shots charge it by their strength. */
export const chargeAfterHit = (charge: number, shotPower: number) => Math.min(SUPER_CHARGE, charge + Math.min(1, shotPower));
/** Damage one shot does, after the event's rules and the target's shield. */
export const shotDamage = (damage: number, shotPower: number, damageScale: number, shielded: boolean) => Math.round(damage * shotPower * damageScale * (shielded ? 0.5 : 1));

export type CombatState = { position: Point; hp: number; shieldUntil: number; hiddenUntil: number; slowUntil: number; helperUntil: number; helperAt: Point; zone: boolean; lastHelper: number };
export const combatState = (position: Point, hp: number): CombatState => ({ position, hp, shieldUntil: 0, hiddenUntil: 0, slowUntil: 0, helperUntil: 0, helperAt: position, zone: false, lastHelper: 0 });
/** Shared by the local fighter and the practice bot; seconds are battle-relative. */
export function activateAbility(state: CombatState, kind: SuperKind, stats: ReturnType<typeof brawlerStats>, aim: Point, walls: Rect[], now: number): Shot[] {
  if (kind === 'heal') state.hp = Math.min(stats.hp, state.hp + stats.hp * SUPER_HEAL);
  else if (kind === 'shield') state.shieldUntil = now + SHIELD_SECONDS;
  else if (kind === 'stealth') state.hiddenUntil = now + 4;
  else if (kind === 'dash') {
    for (let step = 0; step < 12; step += 1) state.position = moveStep(state.position, aim, SUPER_DASH / 12, 1, walls);
    return superShots('ring', aim);
  } else if (kind === 'helper' || kind === 'zone') {
    state.helperUntil = now + 6; state.helperAt = { ...state.position }; state.zone = kind === 'zone'; state.lastHelper = now - 1;
  } else return superShots(kind, aim);
  return [];
}
export function helperShots(state: CombatState, target: Point, now: number): Shot[] {
  if (now >= state.helperUntil || now - state.lastHelper < 0.7) return [];
  state.lastHelper = now;
  return state.zone ? superShots('ring', direction(state.helperAt, target)).map(shot => ({ ...shot, power: 0.3 })) : [{ ...direction(state.helperAt, target), power: 0.7, lob: true }].map(shot => ({ dx: shot.x, dy: shot.y, power: shot.power, lob: shot.lob }));
}
export function activateGadget(state: CombatState, kind: GadgetKind, stats: ReturnType<typeof brawlerStats>, aim: Point, walls: Rect[], now: number): Shot[] {
  if (kind === 'heal') { state.hp = Math.min(stats.hp, state.hp + stats.hp * 0.25); return []; }
  if (kind === 'shield') { state.shieldUntil = now + 3; return []; }
  if (kind === 'dash') { for (let step = 0; step < 8; step += 1) state.position = moveStep(state.position, aim, 15, 1, walls); return []; }
  return superShots('barrage', aim).slice(1, 4);
}
/** One incoming-damage path for player and bot, including shields, control shots and storm. */
export function incomingDamage(state: CombatState, bullets: Bullet[], attacker: ReturnType<typeof brawlerStats>, event: ArenaEvent, walls: Rect[], seconds: number, now: number): Bullet[] {
  const remaining = bullets.map(bullet => advanceBullet(bullet, seconds)).filter(bullet => {
    if (!bulletAlive(bullet, walls)) return false;
    if (!bulletHits(bullet, state.position)) return true;
    state.hp = Math.max(0, state.hp - shotDamage(attacker.damage, bullet.power, event.damageScale, now < state.shieldUntil));
    state.hiddenUntil = 0;
    if (attacker.super === 'control' && bullet.power >= 2) state.slowUntil = now + 2;
    return false;
  });
  if (event.storm && inStorm(state.position, now)) state.hp = Math.max(0, state.hp - STORM.damagePerSecond * seconds);
  return remaining;
}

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
/** 55% bonus coins; all six unlockable rarities share the remaining 45%. */
export function rollStarDrop(random: () => number): StarDropRoll {
  if (random() < 0.55) return { kind: 'coins', coins: 20 + Math.floor(random() * 41) };
  const rarityRoll = random();
  const rarity: Rarity = rarityRoll < 0.3 ? 'rare' : rarityRoll < 0.6 ? 'super-rare' : rarityRoll < 0.78 ? 'epic' : rarityRoll < 0.9 ? 'mythic' : rarityRoll < 0.98 ? 'legendary' : 'ultra-legendary';
  const pool = brawlers.filter(brawler => brawler.rarity === rarity);
  return { kind: 'brawler', brawlerId: (pool[Math.floor(random() * pool.length)] ?? pool[0]!).id };
}

const blockedWords = ['fuck', 'shit', 'bitch', 'nigg', 'fag', 'cunt', 'rape', 'nazi', 'porn', 'sex'];
export const nicknameInput = z.object({ nickname: z.string().trim().regex(/^[A-Za-z0-9 _-]{3,16}$/, 'Use 3–16 letters, numbers, spaces, - or _.').refine(value => !blockedWords.some(word => value.toLowerCase().replace(/[^a-z]/g, '').includes(word)), 'Please choose a friendlier nickname.') });
export const eventIds = ['duel', 'storm', 'glass'] as const;
/** Only a picture from the Arena's own set can be saved; anything else is refused. */
export const avatarInput = z.object({ avatar: z.string().refine(id => avatarIds.includes(id), 'Unknown profile picture.') });
/** The browser uploads first; the server checks this path belongs to the signed-in account. */
export const profilePhotoInput = z.object({ path: z.string().regex(/^[0-9a-fA-F-]{36}\/avatar-[0-9a-fA-F-]{36}\.(jpg|png|webp)$/, 'Invalid profile photo.') });
const abilitySlot = z.number().int().min(-1).max(1);
export const abilityInput = z.object({ brawler: z.string().refine(isBrawlerId, 'Unknown brawler.'), kind: z.enum(['perk', 'gadget']), slot: z.number().int().min(0).max(1) });
export const brawlerInput = z.object({ brawler: z.string().refine(isBrawlerId, 'Unknown brawler.'), event: z.enum(eventIds).default('duel'), perk: abilitySlot.default(-1), gadget: abilitySlot.default(-1) });
export const leaderboardInput = z.object({ by: z.enum(['coins', 'trophies']).default('coins') });
export const battleIdInput = z.object({ id: z.string().uuid() });
export const earnInput = z.object({ source: z.enum(['game', 'video']) });

export type BattleMessage = { t: 's'; x: number; y: number; hp: number; sh: boolean; hidden?: boolean; perk?: number } | { t: 'b'; x: number; y: number; dx: number; dy: number; p: number; l: boolean } | { t: 'dead' };
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
/** Messages from the other player are untrusted: keep only well-formed ones, clamped to the arena. */
export function parseBattleMessage(raw: unknown): BattleMessage | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const message = raw as Record<string, unknown>;
  if (message['t'] === 'dead') return { t: 'dead' };
  if (!finite(message['x']) || !finite(message['y'])) return null;
  const point = clampToArena({ x: message['x'], y: message['y'] });
  if (message['t'] === 's' && finite(message['hp'])) return { t: 's', ...point, hp: Math.max(0, message['hp']), sh: message['sh'] === true, ...(message['hidden'] === true ? { hidden: true } : {}), ...(message['perk'] === 0 || message['perk'] === 1 ? { perk: message['perk'] } : {}) };
  if (message['t'] === 'b' && finite(message['dx']) && finite(message['dy'])) {
    const aim = direction({ x: 0, y: 0 }, { x: message['dx'], y: message['dy'] });
    return { t: 'b', ...point, dx: aim.x, dy: aim.y, p: finite(message['p']) ? clamp(message['p'], 0.2, 3) : 1, l: message['l'] === true };
  }
  return null;
}

export type PlayerBrawler = { id: string; power: number; trophies: number };
export type OwnedAbility = { brawler: string; kind: 'perk' | 'gadget'; slot: number };
export const ownsAbility = (abilities: OwnedAbility[], brawler: string, kind: OwnedAbility['kind'], slot: number) => abilities.some(item => item.brawler === brawler && item.kind === kind && item.slot === slot);
export function battleLoadout(abilities: OwnedAbility[], brawler: string, perk: number, gadget: number, practice: boolean) {
  const allowed = (kind: OwnedAbility['kind'], slot: number) => (slot === 0 || slot === 1) && (practice || ownsAbility(abilities, brawler, kind, slot)) ? slot : -1;
  return { perk: allowed('perk', perk), gadget: allowed('gadget', gadget) };
}
export type PlayerState = { nickname: string; avatar: string | null; avatarPhotoUrl: string | null; coins: number; fighterPoints: number; freeStarDrops: number; pointsDailyAwarded: boolean; totalEarned: number; wins: number; trophies: number; earnedToday: number; dailyAwarded: boolean; brawlers: PlayerBrawler[]; abilities: OwnedAbility[] };
export type Fighter = { brawler: string; power: number; name: string; perk?: number; gadget?: number };
export type BattleView = { id: string; status: 'waiting' | 'active' | 'done'; side: 'a' | 'b'; me: Fighter; rival: Fighter | null; winner: 'me' | 'rival' | null; reward: number; fighterPointsAwarded: number; starDropsAwarded: number; event: EventId; trophies: number };
