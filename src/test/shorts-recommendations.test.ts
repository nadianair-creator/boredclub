import { describe, expect, it } from 'vitest';
import { learnedInterests, recommendShorts, shortRecommendationQuery, watchedTimeDelta, SHORT_WATCH_SECONDS, shortFeedbackInput, type ShortHistory } from '@/lib/shorts';
const history: ShortHistory[] = [{ video_id: 'aqz-KE-bpKQ', title: 'Minecraft gaming tips', creator: 'Game Club', feedback: 'watched' }];
const picks = [
  { id: 'J---aiyznGQ', title: 'Minecraft building ideas', by: 'Builders', tag: 'YouTube' },
  { id: 'tgbNymZ7vqY', title: 'Cooking a delicious cake', by: 'Chef', tag: 'YouTube' },
];
describe('Shorts learns from actual watching', () => {
  it('uses watched interests for the next feed, not unrelated videos', () => {
    expect(shortRecommendationQuery('', history)).toBe('gaming shorts');
    expect(recommendShorts(picks, history, false).map(item => item.id)).toEqual(['J---aiyznGQ']);
  });
  it('does not count scrolling, pauses, a hidden tab, or seeking as watching', () => {
    expect(watchedTimeDelta(0, 0, true, true)).toBe(0);
    expect(watchedTimeDelta(1, 3, false, true)).toBe(0);
    expect(watchedTimeDelta(1, 3, true, false)).toBe(0);
    expect(watchedTimeDelta(1, 30, true, true)).toBe(0);
    expect(watchedTimeDelta(3, 1, true, true)).toBe(0);
    expect(watchedTimeDelta(1, 3, true, true)).toBe(2);
    expect(SHORT_WATCH_SECONDS).toBe(8);
  });
  it('excludes Not interested videos and reduces that interest', () => {
    const disliked: ShortHistory[] = [{ video_id: 'J---aiyznGQ', title: 'Minecraft gaming tips', creator: 'Builders', feedback: 'not_interested' }];
    expect(recommendShorts(picks, disliked, true).map(item => item.id)).toEqual(['tgbNymZ7vqY']);
    expect(learnedInterests([...history, ...disliked])).toEqual([]);
  });
  it('honors a new search instead of trapping someone in an old interest', () => {
    expect(shortRecommendationQuery('cats', history)).toBe('cats shorts');
    expect(recommendShorts(picks, history, true)).toHaveLength(2);
  });
  it('starts fresh with no history and never includes duplicate videos', () => {
    expect(shortRecommendationQuery('', [])).toBe('shorts');
    expect(recommendShorts([...picks, ...picks], [], false)).toHaveLength(2);
  });
  it('validates saved video details without accepting a client-supplied viewer identity', () => {
    const result = shortFeedbackInput.parse({ id: 'aqz-KE-bpKQ', title: 'Minecraft', by: 'Game Club', feedback: 'watched', viewer_code: 'someone-else' });
    expect(result).not.toHaveProperty('viewer_code');
    expect(shortFeedbackInput.safeParse({ ...result, id: '../private' }).success).toBe(false);
  });
});
