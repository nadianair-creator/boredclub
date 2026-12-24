import { z } from 'zod';

export const gameCategories = ['Puzzle & Brain', 'Arcade', 'Sports', 'Racing', 'Adventure', 'Action', 'Strategy & Board', 'Creative & Style', 'Casual'] as const;
export type GameCategory = (typeof gameCategories)[number];
export type LibraryGame = { id: string; title: string; description: string; category: string; portrait: boolean };
export const GAMES_PER_PAGE = 24;
export const gameIdPattern = /^[a-z0-9][a-z0-9-]{0,79}$/;
export const gameListInput = z.object({ q: z.string().trim().max(60), category: z.string().max(40), page: z.number().int().min(1).max(500) });
export const gameIdInput = z.object({ id: z.string().regex(gameIdPattern) });

/** Two games are the same game when their titles match after removing case, accents, punctuation and filler words. */
export function gameTitleKey(title: string) {
  const plain = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ');
  const words = plain.split(/[^a-z0-9]+/).filter(Boolean);
  while (words.length > 1 && words[0] === 'the') words.shift();
  while (words.length > 1 && ['game', 'games', 'online', 'html5'].includes(words[words.length - 1] ?? '')) words.pop();
  return words.join('');
}

/** Keeps the first game for every title; `taken` holds titles that already exist elsewhere in the app. */
export function dedupeGames<T extends { title: string }>(games: T[], taken: string[] = []): T[] {
  const seen = new Set(taken.map(gameTitleKey));
  return games.filter(game => { const key = gameTitleKey(game.title); if (!key || seen.has(key)) return false; seen.add(key); return true; });
}

const groups: Record<GameCategory, string[]> = {
  'Puzzle & Brain': ['puzzle', 'match-3', 'memory', 'trivia', 'math', 'brain', '2048', 'hidden-object', 'block', 'jigsaw-puzzles', 'jewel', 'mahjong', 'tetris', 'educational', 'bubble-shooter', 'escape', 'word', 'quiz', 'sudoku'],
  Arcade: ['arcade', 'hyper-casual', 'clicker', 'skill', 'retro', 'tap', 'snake', 'spinner', 'pixel', 'idle', 'jumping', 'runner', 'platformer', 'parkour', 'ball', 'flash', 'addictive', 'crazy'],
  Sports: ['sports', 'basketball', 'soccer', 'bowling', 'golf', 'skateboard', 'archery', 'boxing', 'fishing', 'football', 'tennis', 'pool'],
  Racing: ['racing', 'driving', 'car', 'bike', 'dirt-bike', 'airplane', 'flight', 'truck', 'parking'],
  Adventure: ['adventure', 'animal', 'monster', 'dinosaur', 'cats', 'ninja', 'minecraft', 'stickman', 'survival', 'robots', 'anime'],
  Action: ['action', 'fighting', 'tanks', 'battle', 'io', 'two-player', 'multiplayer'],
  'Strategy & Board': ['strategy', 'board', 'card', 'chess', 'checkers', 'building', 'farming', 'mining', 'money', 'simulation', 'tower-defense', 'solitaire'],
  'Creative & Style': ['games-for-girls', 'dress-up', 'fashion', 'drawing', 'coloring', 'music', 'hair-salon', 'makeup', 'christmas', 'cooking'],
  Casual: ['casual', 'fun', 'mobile'],
};
const leftOut = ['shooter', 'first-person-shooter', 'zombie', 'war', 'sniper', 'gun', 'horror', 'scary', 'granny', 'gangster', 'hunting', 'surgery', 'killing', 'casino', 'slots'];
/** Maps a catalog's own category to one of ours, or null for themes the library leaves out. */
export function libraryCategory(raw: string): GameCategory | null {
  const key = raw.trim().toLowerCase();
  if (leftOut.includes(key)) return null;
  return gameCategories.find(name => groups[name].includes(key)) ?? 'Casual';
}

export const gamePlayUrl = (id: string) => `https://play.gamepix.com/${id}/embed?sid=1`;
export const gameCoverUrl = (id: string) => `https://img.gamepix.com/games/${id}/cover/${id}.png?w=320`;
export const totalGamePages = (total: number) => Math.max(1, Math.ceil(total / GAMES_PER_PAGE));
