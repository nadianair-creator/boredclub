import { createServerFn } from '@tanstack/react-start';
import { gameListInput, gameIdInput } from './games';

export const listGames = createServerFn({ method: 'GET' })
  .inputValidator(input => gameListInput.parse(input))
  .handler(async ({ data }) => {
    const { fetchGames } = await import('./games.server');
    return fetchGames(data.q, data.category, data.page);
  });

export const getGame = createServerFn({ method: 'GET' })
  .inputValidator(input => gameIdInput.parse(input))
  .handler(async ({ data }) => {
    const { fetchGame } = await import('./games.server');
    return fetchGame(data.id);
  });
