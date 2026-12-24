import { queryOptions } from '@tanstack/react-query';
import { listGames, getGame } from './games.functions';
import { gameIdPattern } from './games';

export const gamesQueryOptions = (q: string, category: string, page: number) => queryOptions({
  queryKey: ['library-games', q, category, page],
  queryFn: () => listGames({ data: { q, category, page } }),
  staleTime: 10 * 60 * 1000,
});
export const gameQueryOptions = (id: string) => queryOptions({
  queryKey: ['library-game', id],
  queryFn: () => gameIdPattern.test(id) ? getGame({ data: { id } }) : Promise.resolve(null),
  staleTime: 10 * 60 * 1000,
});
