import { z } from 'zod';
import type { VideoPick } from './youtube';

export const SHORT_WATCH_SECONDS = 8;
export const shortsQueryInput = z.object({ query: z.string().trim().max(100).default('') });
export const shortFeedbackInput = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  title: z.string().trim().min(1).max(200),
  by: z.string().trim().min(1).max(120),
  feedback: z.enum(['watched', 'not_interested']),
});
export type ShortHistory = { video_id: string; title: string; creator: string; feedback: 'watched' | 'not_interested' };
const topics = [
  { label: 'gaming', pattern: /\b(gam(e|es|ing|er)|minecraft|roblox|fortnite|brawl|pokemon|nintendo)\b/ },
  { label: 'cats', pattern: /\b(cat|cats|kitten|kittens)\b/ },
  { label: 'dogs', pattern: /\b(dog|dogs|puppy|puppies)\b/ },
  { label: 'music', pattern: /\b(music|song|sing|singer|singing|guitar|piano|concert|dance|dancing)\b/ },
  { label: 'comedy', pattern: /\b(comedy|funny|laugh|laughing|joke|jokes|prank)\b/ },
  { label: 'sports', pattern: /\b(sports|sport|football|soccer|basketball|tennis|skate|skating)\b/ },
  { label: 'cooking', pattern: /\b(cook|cooking|recipe|recipes|food|baking|cake)\b/ },
  { label: 'art', pattern: /\b(art|draw|drawing|paint|painting|craft|crafts|diy)\b/ },
  { label: 'science', pattern: /\b(science|space|experiment|experiments|planet|planets)\b/ },
];
export function shortTopics(title: string): string[] {
  const clean = title.toLowerCase().replace(/#/g, ' ');
  return topics.filter(topic => topic.pattern.test(clean)).map(topic => topic.label);
}
export function learnedInterests(history: ShortHistory[]): string[] {
  const scores = new Map<string, number>();
  for (const item of history) for (const topic of shortTopics(item.title)) {
    scores.set(topic, (scores.get(topic) ?? 0) + (item.feedback === 'watched' ? 1 : -2));
  }
  return [...scores].filter(([, score]) => score > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([topic]) => topic).slice(0, 3);
}
export function shortRecommendationQuery(query: string, history: ShortHistory[]): string {
  if (query.trim()) return `${query.trim()} shorts`;
  const topic = learnedInterests(history)[0];
  if (topic) return `${topic} shorts`;
  const creator = history.find(item => item.feedback === 'watched')?.creator;
  return creator ? `${creator.slice(0, 100)} shorts` : 'shorts';
}
export function recommendShorts(videos: VideoPick[], history: ShortHistory[], explicitSearch: boolean): VideoPick[] {
  const blocked = new Set(history.filter(item => item.feedback === 'not_interested').map(item => item.video_id));
  const watched = history.filter(item => item.feedback === 'watched');
  const interests = learnedInterests(history);
  const score = (video: VideoPick) => shortTopics(video.title).reduce((total, topic) => total + (interests.includes(topic) ? 2 : 0), 0)
    + (watched.some(item => item.creator.toLowerCase() === video.by.toLowerCase()) ? 3 : 0);
  const candidates = [...new Map(videos.filter(video => !blocked.has(video.id)).map(video => [video.id, video])).values()]
    .filter(video => explicitSearch || watched.length === 0 || score(video) > 0)
    .sort((a, b) => score(b) - score(a));
  const unseen = candidates.filter(video => !watched.some(item => item.video_id === video.id));
  return unseen.length ? unseen : candidates;
}
// Ignore pauses, background tabs, and seeks; a scroll or a loading iframe is never a watch.
export function watchedTimeDelta(previous: number, current: number, playing: boolean, visible: boolean): number {
  const delta = current - previous;
  return playing && visible && Number.isFinite(delta) && delta > 0 && delta <= 3 ? delta : 0;
}
