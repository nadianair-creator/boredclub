import { describe, expect, it } from 'vitest';
import { practiceResultInput, starDropInput, WIN_POINTS } from '@/lib/brawl';

describe('Win reward requests', () => {
  it('awards the chosen 50 fighter points for wins', () => {
    expect(WIN_POINTS).toBe(50);
  });
  it('accepts a practice match result without allowing a supplied balance or account', () => {
    const id = 'a33c7340-e30e-4e77-9c2c-bd677d0118d3';
    expect(practiceResultInput.parse({ id, outcome: 'win', points: 50000, userId: 'rival' })).toEqual({ id, outcome: 'win' });
    expect(practiceResultInput.safeParse({ id: 'made-up', outcome: 'win' }).success).toBe(false);
    expect(practiceResultInput.safeParse({ id, outcome: 'victory' }).success).toBe(false);
  });
  it('separates free drops from paid drops and never accepts a caller price', () => {
    expect(starDropInput.parse({ free: true, cost: -500 })).toEqual({ free: true });
    expect(starDropInput.parse({})).toEqual({ free: false });
  });
});
