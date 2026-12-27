import { describe, expect, it } from 'vitest';
import { DAILY_POINTS, PLAY_POINTS, WIN_POINTS, fighterPrices, fighterPurchaseInput } from '@/lib/brawl';

describe('Fighter points choices', () => {
  it('awards 100 daily, 10 per play or watch award, and 50 per eligible live win', () => {
    expect(DAILY_POINTS).toBe(100);
    expect(PLAY_POINTS).toBe(10);
    expect(WIN_POINTS).toBe(50);
  });
  it('uses the chosen rarity prices while keeping the starter free', () => {
    expect(fighterPrices).toEqual({ starter: 0, rare: 500, 'super-rare': 1000, epic: 2000, mythic: 3000, legendary: 5000, 'ultra-legendary': 10000 });
  });
  it('only accepts existing fighter IDs and never a caller-supplied price or account', () => {
    expect(fighterPurchaseInput.parse({ brawler: 'ember', price: 0, userId: 'other' })).toEqual({ brawler: 'ember' });
    expect(fighterPurchaseInput.safeParse({ brawler: 'made-up' }).success).toBe(false);
  });
});