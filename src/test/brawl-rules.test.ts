import { describe, expect, it } from 'vitest';
import { ABILITY_COST, abilityInput, avatarInput, battleLoadout, ARENA, activateAbility, activateGadget, combatState, helperShots, incomingDamage, withPerk, brawlerInput, DAILY_REWARD, STAR_DROP_COST, SUPER_CHARGE, TROPHY_LOSS, TROPHY_WIN, WIN_REWARD, arenaEvents, arenaMaps, attackShots, brawlerStats, brawlers, bulletAlive, bulletHits, chargeAfterHit, hiddenFrom, inStorm, mapForBattle, moveStep, nicknameInput, profilePhotoInput, parseBattleMessage, rankFor, rollStarDrop, shotDamage, spawnPoint, superShots, timeUpResult, touchesWall } from '@/lib/brawl';
import { AVATARS, avatarIds, findAvatar } from '@/lib/avatars';

const sequence = (...values: number[]) => { let index = 0; return () => values[index++] ?? 0; };
describe('Coins and brawlers rules', () => {
  it('each gadget and star power costs 1,000 coins', () => { expect(ABILITY_COST).toBe(1000); });
  it('practice trials allow both abilities without a purchase', () => { expect(battleLoadout([], 'bolt', 0, 1, true)).toEqual({ perk: 0, gadget: 1 }); });
  it('live fights use only abilities bought for this fighter and slot', () => {
    const abilities = [{ brawler: 'bolt', kind: 'perk' as const, slot: 0 }, { brawler: 'ember', kind: 'gadget' as const, slot: 1 }];
    expect(battleLoadout(abilities, 'bolt', 0, 1, false)).toEqual({ perk: 0, gadget: -1 });
    expect(battleLoadout(abilities, 'bolt', 1, 0, false)).toEqual({ perk: -1, gadget: -1 });
    expect(battleLoadout(abilities, 'ember', 0, 1, false)).toEqual({ perk: -1, gadget: 1 });
  });
  it('no equipped star power leaves base stats unchanged', () => { const stats = brawlerStats('bolt', 1); expect(withPerk(stats, -1)).toEqual(stats); });
  it('accepts only a profile picture from the Arena’s own set', () => {
    expect(AVATARS.length).toBeGreaterThanOrEqual(12);
    expect(avatarIds).toContain('fox');
    expect(avatarInput.safeParse({ avatar: 'fox' }).success).toBe(true);
    expect(avatarInput.safeParse({ avatar: 'not-a-picture' }).success).toBe(false);
    expect(avatarInput.safeParse({ avatar: '' }).success).toBe(false);
    expect(findAvatar('fox')?.name).toBe('Fox');
    expect(findAvatar(null)).toBeNull();
  });
  it('accepts only the private profile-photo path shape', () => {
    const id = '123e4567-e89b-42d3-a456-426614174000';
    expect(profilePhotoInput.safeParse({ path: `${id}/avatar-${id}.jpg` }).success).toBe(true);
    expect(profilePhotoInput.safeParse({ path: `${id}/avatar-${id}.webp` }).success).toBe(true);
    expect(profilePhotoInput.safeParse({ path: `${id}/avatar-${id}.gif` }).success).toBe(false);
    expect(profilePhotoInput.safeParse({ path: `other/avatar-${id}.jpg` }).success).toBe(false);
  });
  it('rejects invalid purchase slots and gives older live join requests no paid abilities', () => {
    expect(abilityInput.safeParse({ brawler: 'bolt', kind: 'gadget', slot: 2 }).success).toBe(false);
    expect(abilityInput.safeParse({ brawler: 'bolt', kind: 'perk', slot: -1 }).success).toBe(false);
    expect(brawlerInput.parse({ brawler: 'bolt' })).toMatchObject({ perk: -1, gadget: -1 });
  });
  it('keeps the prices and rewards players are told about', () => {
    expect(DAILY_REWARD).toBe(50);
    expect(STAR_DROP_COST).toBe(100);
    expect(WIN_REWARD).toBe(25);
  });
  it('a star drop gives 20–60 bonus coins or a brawler that is never the free starter', () => {
    expect(rollStarDrop(sequence(0, 0))).toEqual({ kind: 'coins', coins: 20 });
    expect(rollStarDrop(sequence(0.54, 0.999))).toEqual({ kind: 'coins', coins: 60 });
    for (const rarityRoll of [0, 0.4, 0.7, 0.85, 0.95, 0.99]) {
      const roll = rollStarDrop(sequence(0.55, rarityRoll, 0.5));
      expect(roll.kind).toBe('brawler');
      const brawler = brawlers.find(item => roll.kind === 'brawler' && item.id === roll.brawlerId);
      expect(brawler?.rarity).toBe(rarityRoll < 0.3 ? 'rare' : rarityRoll < 0.6 ? 'super-rare' : rarityRoll < 0.78 ? 'epic' : rarityRoll < 0.9 ? 'mythic' : rarityRoll < 0.98 ? 'legendary' : 'ultra-legendary');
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
    expect(parseBattleMessage({ t: 's', x: -900, y: 9000, hp: -5 })).toEqual({ t: 's', x: ARENA.radius, y: ARENA.height - ARENA.radius, hp: 0, sh: false });
    const shot = parseBattleMessage({ t: 'b', x: 100, y: 100, dx: 30, dy: 40 });
    expect(shot).toMatchObject({ t: 'b', dx: 0.6, dy: 0.8 });
  });
  it('accepts friendly nicknames only', () => {
    expect(nicknameInput.safeParse({ nickname: ' Neon Cat_7 ' }).success).toBe(true);
    expect(nicknameInput.safeParse({ nickname: 'ab' }).success).toBe(false);
    expect(nicknameInput.safeParse({ nickname: '<script>' }).success).toBe(false);
    expect(nicknameInput.safeParse({ nickname: 'sh1t_Shit' }).success).toBe(false);
  });
  it('walls stop brawlers and straight shots, but lobbed shots fly over', () => {
    const walls = [{ x: 200, y: 0, w: 40, h: 500 }];
    let moved = { x: 150, y: 250 };
    for (let step = 0; step < 40; step += 1) moved = moveStep(moved, { x: 1, y: 0 }, 200, 0.05, walls);
    expect(moved.x).toBeLessThan(200 - ARENA.radius + 0.001);
    const shot = { x: 220, y: 250, dx: 1, dy: 0, travelled: 50, range: 400, power: 1, lob: false };
    expect(bulletAlive(shot, walls)).toBe(false);
    expect(bulletAlive({ ...shot, lob: true }, walls)).toBe(true);
  });
  it('a brawler in a bush is hidden until someone gets close', () => {
    const bushes = [{ x: 300, y: 200, w: 100, h: 100 }];
    expect(hiddenFrom({ x: 350, y: 250 }, { x: 100, y: 250 }, bushes)).toBe(true);
    expect(hiddenFrom({ x: 350, y: 250 }, { x: 300, y: 250 }, bushes)).toBe(false);
    expect(hiddenFrom({ x: 500, y: 250 }, { x: 100, y: 250 }, bushes)).toBe(false);
  });
  it('every map leaves both starting spots clear and both players get the same map', () => {
    for (const map of arenaMaps) for (const side of ['a', 'b'] as const) expect(touchesWall(spawnPoint(side), map.walls)).toBe(false);
    for (const event of arenaEvents) {
      expect(mapForBattle(event.id, 'battle-1')).toBe(mapForBattle(event.id, 'battle-1'));
      expect(event.maps).toContain(mapForBattle(event.id, 'some-battle').id);
    }
  });
  it('supers need four full hits, and each super does what its card says', () => {
    let charge = 0;
    for (let hit = 0; hit < 3; hit += 1) charge = chargeAfterHit(charge, 1);
    expect(charge).toBeLessThan(SUPER_CHARGE);
    expect(chargeAfterHit(charge, 3)).toBe(SUPER_CHARGE);
    expect(superShots('megashot', { x: 1, y: 0 })).toEqual([{ dx: 1, dy: 0, power: 3, lob: true }]);
    expect(superShots('ring', { x: 1, y: 0 })).toHaveLength(12);
    expect(superShots('heal', { x: 1, y: 0 })).toEqual([]);
    expect(attackShots('spread', { x: 1, y: 0 })).toHaveLength(3);
    expect(attackShots('lob', { x: 1, y: 0 })[0]?.lob).toBe(true);
  });
  it('Glass Cannon doubles damage, a shield halves it, and the storm only hurts outside the ring', () => {
    const glass = arenaEvents.find(event => event.id === 'glass');
    expect(shotDamage(200, 1, glass?.damageScale ?? 0, false)).toBe(400);
    expect(shotDamage(200, 1, 1, true)).toBe(100);
    expect(inStorm({ x: 400, y: 250 }, 90)).toBe(false);
    expect(inStorm({ x: 30, y: 30 }, 0)).toBe(false);
    expect(inStorm({ x: 30, y: 30 }, 60)).toBe(true);
  });
  it('a win is worth 8 trophies, a loss costs 5, and trophies decide the rank', () => {
    expect(TROPHY_WIN).toBe(8);
    expect(TROPHY_LOSS).toBe(5);
    expect(rankFor(0)).toMatchObject({ name: 'Rookie', toNext: 20, nextName: 'Scrapper' });
    expect(rankFor(20).name).toBe('Scrapper');
    expect(rankFor(9999)).toMatchObject({ name: 'Legend', toNext: null });
  });
  it('untrusted shots cannot claim more than a super’s strength', () => {
    expect(parseBattleMessage({ t: 'b', x: 100, y: 100, dx: 1, dy: 0, p: 99, l: 'yes' })).toMatchObject({ p: 3, l: false });
    expect(parseBattleMessage({ t: 'b', x: 100, y: 100, dx: 1, dy: 0 })).toMatchObject({ p: 1, l: false });
  });
});


describe('111 spreadsheet fighters and adapted abilities', () => {
  it('replaces all fighters and preserves old account ids', () => {
    expect(brawlers).toHaveLength(111); expect(new Set(brawlers.map(item => item.id)).size).toBe(111);
    expect(brawlers[0]).toMatchObject({ id: 'bolt', name: 'Shelly' });
    expect(brawlers[1]).toMatchObject({ id: 'ember', name: 'Nita' });
    expect(brawlers[110]?.name).toBe('Sirius');
    for (const fighter of brawlers) { expect(brawlerInput.safeParse({ brawler: fighter.id }).success).toBe(true); expect(fighter.starPowers).toHaveLength(2); expect(fighter.gadgets).toHaveLength(2); }
  });
  it('heals without exceeding max health and shields for four seconds', () => {
    const stats = brawlerStats('bolt', 1); const state = combatState({ x: 100, y: 100 }, 1000);
    activateAbility(state, 'heal', stats, { x: 1, y: 0 }, [], 5); expect(state.hp).toBe(2280);
    activateAbility(state, 'heal', stats, { x: 1, y: 0 }, [], 5); expect(state.hp).toBe(3200);
    activateAbility(state, 'shield', stats, { x: 1, y: 0 }, [], 5); expect(state.shieldUntil).toBe(9);
  });
  it('helpers fire for six seconds and stop afterward', () => {
    const stats = brawlerStats('bolt', 1); const state = combatState({ x: 100, y: 100 }, stats.hp);
    activateAbility(state, 'helper', stats, { x: 1, y: 0 }, [], 2);
    expect(helperShots(state, { x: 200, y: 100 }, 2)).toHaveLength(1);
    expect(helperShots(state, { x: 200, y: 100 }, 2.1)).toEqual([]);
    expect(helperShots(state, { x: 200, y: 100 }, 8)).toEqual([]);
  });
  it('dash cannot cross walls, stealth expires and zones emit rings', () => {
    const stats = brawlerStats('bolt', 1); const state = combatState({ x: 100, y: 100 }, stats.hp);
    activateAbility(state, 'dash', stats, { x: 1, y: 0 }, [{ x: 180, y: 0, w: 30, h: 500 }], 2); expect(state.position.x).toBeLessThan(180);
    activateAbility(state, 'stealth', stats, { x: 1, y: 0 }, [], 2); expect(state.hiddenUntil).toBe(6);
    activateAbility(state, 'zone', stats, { x: 1, y: 0 }, [], 2); expect(helperShots(state, { x: 200, y: 100 }, 2)).toHaveLength(12);
  });
  it('gadgets heal 25%, shield for three seconds, dash or fire three shots', () => {
    const stats = brawlerStats('bolt', 1); const state = combatState({ x: 100, y: 100 }, 1000);
    activateGadget(state, 'heal', stats, { x: 1, y: 0 }, [], 3); expect(state.hp).toBe(1800);
    activateGadget(state, 'shield', stats, { x: 1, y: 0 }, [], 3); expect(state.shieldUntil).toBe(6);
    activateGadget(state, 'dash', stats, { x: 1, y: 0 }, [], 3); expect(state.position.x).toBe(220);
    expect(activateGadget(state, 'burst', stats, { x: 1, y: 0 }, [], 3)).toHaveLength(3);
  });
  it('the two selectable perks change their advertised stats', () => {
    const stats = { ...brawlerStats('bolt', 1), starPowers: ['speed', 'heals'] };
    expect(withPerk(stats, 0).speed).toBeCloseTo(231); expect(withPerk(stats, 1).hp).toBe(3520);
    expect(withPerk({ ...stats, starPowers: ['reload'] }).reload).toBe(552.5);
    expect(withPerk({ ...stats, starPowers: ['damage'] }).damage).toBe(231);
  });
  it('both damage directions share shields, storm, and slowing control hits', () => {
    const stats = { ...brawlerStats('bolt', 1), super: 'control' as const };
    const bullet = { x: 100, y: 100, dx: 1, dy: 0, travelled: 0, range: 400, power: 2, lob: true };
    for (const target of ['player', 'bot']) {
      const state = combatState({ x: 100, y: 100 }, 3200); state.shieldUntil = 9; state.hiddenUntil = 9;
      expect(incomingDamage(state, [bullet], stats, arenaEvents[0]!, [], 0, 2)).toEqual([]);
      expect(state.hp, target).toBe(2990); expect(state.slowUntil).toBe(4); expect(state.hiddenUntil).toBe(0);
      state.position = { x: 30, y: 30 }; incomingDamage(state, [], stats, arenaEvents[1]!, [], 1, 60); expect(state.hp).toBe(2690);
    }
  });
});
