import { describe, expect, it } from 'vitest';
import { ARENA, DAILY_REWARD, STAR_DROP_COST, WIN_REWARD, brawlerStats, brawlers, bulletHits, moveStep, nicknameInput, parseBattleMessage, rollStarDrop, timeUpResult } from '@/lib/brawl';

const sequence = (...values: number[]) => { let index = 0; return () => values[index++] ?? 0; };
describe('Coins and brawlers rules', () => {
  it('keeps the prices and rewards players are told about', () => {
    expect(DAILY_REWARD).toBe(50);
    expect(STAR_DROP_COST).toBe(100);
    expect(WIN_REWARD).toBe(25);
  });
  it('a star drop gives 20–60 bonus coins or a brawler that is never the free starter', () => {
    expect(rollStarDrop(sequence(0, 0))).toEqual({ kind: 'coins', coins: 20 });
    expect(rollStarDrop(sequence(0.54, 0.999))).toEqual({ kind: 'coins', coins: 60 });
    for (const rarityRoll of [0, 0.59, 0.6, 0.89, 0.9, 0.99]) {
      const roll = rollStarDrop(sequence(0.55, rarityRoll, 0.5));
      expect(roll.kind).toBe('brawler');
      const brawler = brawlers.find(item => roll.kind === 'brawler' && item.id === roll.brawlerId);
      expect(brawler?.rarity).toBe(rarityRoll < 0.6 ? 'rare' : rarityRoll < 0.9 ? 'epic' : 'legendary');
    }
  });
  it('each power level adds 5% health and damage, capped at level 10', () => {
    expect(brawlerStats('bolt', 1).hp).toBe(3200);
    expect(brawlerStats('bolt', 3).hp).toBe(3520);
    expect(brawlerStats('bolt', 3).damage).toBe(231);
    expect(brawlerStats('bolt', 99).hp).toBe(brawlerStats('bolt', 10).hp);
  });
  it('moves at the same speed diagonally and never leaves the arena', () => {
    const moved = moveStep({ x: 400, y: 250 }, { x: 1, y: 1 }, 200, 1);
    expect(Math.hypot(moved.x - 400, moved.y - 250)).toBeCloseTo(200);
    expect(moveStep({ x: 30, y: 30 }, { x: -1, y: -1 }, 500, 1)).toEqual({ x: ARENA.radius, y: ARENA.radius });
  });
  it('a shot only hits when it touches the brawler', () => {
    expect(bulletHits({ x: 100, y: 100 }, { x: 120, y: 100 })).toBe(true);
    expect(bulletHits({ x: 100, y: 100 }, { x: 140, y: 100 })).toBe(false);
  });
  it('when time runs out, the bigger share of health wins', () => {
    expect(timeUpResult(1000, 2000, 2000, 5000)).toBe('win');
    expect(timeUpResult(1000, 4000, 2000, 5000)).toBe('lose');
    expect(timeUpResult(1000, 2000, 2500, 5000)).toBe('draw');
  });
  it('ignores malformed battle messages and keeps positions inside the arena', () => {
    expect(parseBattleMessage({ t: 's', x: 'left', y: 1, hp: 5 })).toBeNull();
    expect(parseBattleMessage({ t: 'win' })).toBeNull();
    expect(parseBattleMessage({ t: 's', x: -900, y: 9000, hp: -5 })).toEqual({ t: 's', x: ARENA.radius, y: ARENA.height - ARENA.radius, hp: 0 });
    const shot = parseBattleMessage({ t: 'b', x: 100, y: 100, dx: 30, dy: 40 });
    expect(shot).toMatchObject({ t: 'b', dx: 0.6, dy: 0.8 });
  });
  it('accepts friendly nicknames only', () => {
    expect(nicknameInput.safeParse({ nickname: ' Neon Cat_7 ' }).success).toBe(true);
    expect(nicknameInput.safeParse({ nickname: 'ab' }).success).toBe(false);
    expect(nicknameInput.safeParse({ nickname: '<script>' }).success).toBe(false);
    expect(nicknameInput.safeParse({ nickname: 'sh1t_Shit' }).success).toBe(false);
  });
});
