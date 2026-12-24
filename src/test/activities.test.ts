import { describe, expect, it } from 'vitest';
import { isCorrectAnswer, isMatchingPair, shuffledCards } from '@/lib/activities';
describe('Memory rules', () => {
  it('matches two distinct cards only when their symbols agree', () => {
    expect(isMatchingPair(['🍒', '🍋', '🍒'], 0, 2)).toBe(true);
    expect(isMatchingPair(['🍒', '🍋', '🍒'], 0, 1)).toBe(false);
    expect(isMatchingPair(['🍒'], 0, 0)).toBe(false);
    expect(isMatchingPair([], 0, 1)).toBe(false);
  });
  it('deals six pairs across twelve cards', () => {
    const cards = shuffledCards();
    expect(cards).toHaveLength(12);
    expect(new Set(cards).size).toBe(6);
    for (const symbol of new Set(cards)) expect(cards.filter(card => card === symbol)).toHaveLength(2);
  });
});
describe('Trivia scoring', () => {
  it('awards a point only for the correct answer', () => {
    expect(isCorrectAnswer(0,0)).toBe(true);
    expect(isCorrectAnswer(0,1)).toBe(false);
    expect(isCorrectAnswer(1,1)).toBe(true);
    expect(isCorrectAnswer(2,2)).toBe(true);
    expect(isCorrectAnswer(3,1)).toBe(true);
    expect(isCorrectAnswer(4,0)).toBe(true);
    expect(isCorrectAnswer(20,0)).toBe(false);
  });
});
