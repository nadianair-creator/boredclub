import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useHydrated } from '@tanstack/react-router';
import { authUserQueryOptions, playerKey, playerQueryOptions } from '@/lib/arena-queries';
import { earnCoins } from '@/lib/arena.functions';
import type { PlayerState } from '@/lib/brawl';

export function usePlayer() {
  const hydrated = useHydrated();
  const { data: userId = null, isPending: checking } = useQuery(authUserQueryOptions(hydrated));
  const player = useQuery(playerQueryOptions(userId));
  return { userId, checking: !hydrated || checking, player: player.data ?? null, loading: Boolean(userId) && player.isPending, error: player.error };
}

const TICK_MS = 30 * 1000;
/** While `active` and the tab is visible, a signed-in player earns a few coins every 30 seconds. */
export function useCoinEarning(active: boolean, source: 'game' | 'video') {
  const earnOnce = useEarnCoins(source);
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') earnOnce(); }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [active, earnOnce]);
}
/** Returns a stable function that asks the server for coins; the server decides the amount and limits. */
export function useEarnCoins(source: 'game' | 'video') {
  const { userId } = usePlayer();
  const queryClient = useQueryClient();
  const earn = useServerFn(earnCoins);
  const latest = useRef({ userId, earn });
  latest.current = { userId, earn };
  const run = useRef(() => {
    const { userId: id, earn: call } = latest.current;
    if (!id) return;
    void call({ data: { source } }).then(result => {
      if (result.awarded > 0) queryClient.setQueryData<PlayerState>(playerKey(id), old => old ? { ...old, coins: old.coins + result.awarded, totalEarned: old.totalEarned + result.awarded, earnedToday: old.earnedToday + result.awarded } : old);
    }).catch(() => { /* coins are a bonus; never interrupt play */ });
  });
  return run.current;
}
