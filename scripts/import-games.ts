// Builds the game library list from GamePix's public feed and writes it as CSV for loading into library_games.
// Run: bun scripts/import-games.ts /tmp/games.csv [how many]
import { writeFileSync } from 'node:fs';
import { activities } from '../src/lib/activities';
import { dedupeGames, gameIdPattern, gameTitleKey, libraryCategory } from '../src/lib/games';

type FeedItem = { title?: string; namespace?: string; description?: string; category?: string; orientation?: string };
const out = process.argv[2] ?? '/tmp/games.csv';
const wanted = Number(process.argv[3] ?? 600);
const found: { id: string; title: string; description: string; category: string; portrait: boolean }[] = [];
for (let page = 1; page <= 12 && dedupeGames(found, activities.map(a => a.title)).length < wanted; page++) {
  const response = await fetch(`https://feeds.gamepix.com/v2/json?sid=1&pagination=96&page=${page}`);
  if (!response.ok) throw new Error(`Feed page ${page} failed: ${response.status}`);
  const feed = (await response.json()) as { items?: FeedItem[] };
  for (const item of feed.items ?? []) {
    const category = libraryCategory(item.category ?? '');
    const title = (item.title ?? '').trim().slice(0, 120);
    if (!category || !title || !item.namespace || !gameIdPattern.test(item.namespace)) continue;
    found.push({ id: item.namespace, title, description: (item.description ?? '').replace(/\s+/g, ' ').trim().slice(0, 600), category, portrait: item.orientation === 'portrait' });
  }
}
const ids = new Set<string>();
const games = dedupeGames(found, activities.map(a => a.title)).filter(game => !ids.has(game.id) && ids.add(game.id)).slice(0, wanted);
const cell = (value: string) => `"${value.replace(/"/g, '""')}"`;
writeFileSync(out, ['id,title,title_key,description,category,portrait,rank', ...games.map((g, i) => [cell(g.id), cell(g.title), cell(gameTitleKey(g.title)), cell(g.description), cell(g.category), g.portrait, i + 1].join(','))].join('\n') + '\n');
console.log(`${games.length} games written to ${out} (${found.length} read)`);
