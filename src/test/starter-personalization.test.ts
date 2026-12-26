import { describe, it, expect, vi } from 'vitest';
import { brawlers } from '@/lib/brawl';
import { challenges, choiceInput, favoriteInput, starterHistory, validateSuggestion, suggestionCandidates } from '@/lib/starter';
const gateway = vi.hoisted(() => ({ stream: vi.fn() }));
vi.mock('@lovable.dev/ai-gateway', () => ({ streamResponse: gateway.stream, GatewayError: class extends Error {} }));
import { makeStarterSuggestion } from '@/lib/starter.server';
describe('Personal starter rules', () => {
  it('allows at most three real favorite fighters', () => {
    expect(favoriteInput.parse({ fighters: brawlers.slice(0,3).map(f => f.id) }).fighters).toHaveLength(3);
    expect(favoriteInput.safeParse({ fighters: brawlers.slice(0,4).map(f => f.id) }).success).toBe(false);
    expect(favoriteInput.safeParse({ fighters: ['invented-fighter'] }).success).toBe(false);
  });
  it('keeps only thirty valid past choices and rejects invented answers', () => {
    expect(starterHistory(Array.from({ length: 40 }, () => ({ index: 0, choice: 1 })))).toHaveLength(30);
    expect(choiceInput.safeParse({ index: 0, choice: 5 }).success).toBe(false);
    expect(starterHistory([{ index: 999, choice: null }])).toEqual([]);
  });
  it('AI can only choose an existing activity other than the current one', () => {
    expect(suggestionCandidates(0)).toHaveLength(challenges.length - 1);
    expect(() => validateSuggestion({ index: 0, reason: 'Same one' }, 0)).toThrow();
    expect(() => validateSuggestion({ index: 999, reason: 'Invented' }, 0)).toThrow();
  });
  it('sends favorites and actual past choices to Gateway and consumes a completed suggestion', async () => {
    gateway.stream.mockImplementation(async function* () {
      yield { type: 'response.output_text.delta', delta: JSON.stringify({ index: 6, reason: 'Try a quick spark game.' }) };
      yield { type: 'response.completed', response: { status: 'completed' } };
    });
    const result = await makeStarterSuggestion([brawlers[0]!.id], [{ index: 0, choice: 1 }], 1);
    expect(result.suggestion?.index).toBe(6);
    const request = gateway.stream.mock.calls.at(-1)![0];
    const input = JSON.parse(request.input[0].content);
    expect(input.favoriteFighters[0].name).toBe(brawlers[0]!.name);
    expect(input.pastChoices[0].choice).toBe(challenges[0]!.choices[1]);
    expect(request.model).toBe('openai/gpt-6-astra');
  });
  it('does not display incomplete or refused output and does not replay it', async () => {
    gateway.stream.mockClear();
    gateway.stream.mockImplementation(async function* () { yield { type: 'response.output_text.delta', delta: '{"index":6,"reason":"partial"}' }; });
    expect((await makeStarterSuggestion([], [], 0)).suggestion).toBeNull();
    expect(gateway.stream).toHaveBeenCalledTimes(1);
    gateway.stream.mockImplementation(async function* () {
      yield { type: 'response.refusal.done' };
      yield { type: 'response.completed', response: { status: 'completed' } };
    });
    expect((await makeStarterSuggestion([], [], 0)).suggestion).toBeNull();
  });
});
