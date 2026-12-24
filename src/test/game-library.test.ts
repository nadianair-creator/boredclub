import { describe, expect, it } from 'vitest';
import { dedupeGames, gameTitleKey, libraryCategory, totalGamePages, gameIdInput } from '@/lib/games';

describe('game library has no duplicates', () => {
  it('treats titles that differ only by case, punctuation or filler words as the same game', () => {
    expect(gameTitleKey('The Tic-Tac-Toe Game')).toBe(gameTitleKey('tic tac toe'));
    expect(gameTitleKey('Moto X3M!')).toBe(gameTitleKey('moto x3m online'));
    expect(gameTitleKey('Moto X3M')).not.toBe(gameTitleKey('Moto X3M 2'));
  });
  it('keeps one copy of each game across catalogs and skips games the site already has', () => {
    const games = [{ title: 'Drop Planets', from: 'a' }, { title: 'drop planets', from: 'b' }, { title: 'Tic Tac Toe', from: 'b' }, { title: 'Chess', from: 'b' }];
    expect(dedupeGames(games, ['Tic-tac-toe'])).toEqual([{ title: 'Drop Planets', from: 'a' }, { title: 'Chess', from: 'b' }]);
  });
});
describe('game library sorting', () => {
  it('groups catalog categories and leaves out violent or scary themes', () => {
    expect(libraryCategory('match-3')).toBe('Puzzle & Brain');
    expect(libraryCategory('Driving')).toBe('Racing');
    expect(libraryCategory('something-new')).toBe('Casual');
    expect(libraryCategory('first-person-shooter')).toBeNull();
    expect(libraryCategory('horror')).toBeNull();
  });
  it('counts pages of 24 games', () => { expect(totalGamePages(600)).toBe(25); expect(totalGamePages(0)).toBe(1); expect(totalGamePages(25)).toBe(2); });
  it('rejects game ids that are not plain catalog names', () => { expect(gameIdInput.safeParse({ id: 'drop-planets' }).success).toBe(true); expect(gameIdInput.safeParse({ id: '../evil?x=1' }).success).toBe(false); });
});
