import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { enterArena, getLeaderboard } from './arena.functions';

export const authUserKey = ['auth-user'] as const;
/** Who is signed in on this device; the root layout keeps it in step with sign-in and sign-out. */
export const authUserQueryOptions = (enabled: boolean) => queryOptions({
  queryKey: authUserKey,
  queryFn: async () => (await supabase.auth.getSession()).data.session?.user.id ?? null,
  enabled, staleTime: Infinity, retry: false,
});
export const playerKey = (userId: string | null | undefined) => ['player', userId ?? 'signed-out'] as const;
/** Opening the app while signed in loads the player's coins and gives the daily reward once a day. */
export const playerQueryOptions = (userId: string | null | undefined) => queryOptions({
  queryKey: playerKey(userId),
  queryFn: () => enterArena(),
  enabled: Boolean(userId), staleTime: 60 * 1000, retry: false, refetchOnWindowFocus: false,
});
export const leaderboardQueryOptions = (by: 'coins' | 'trophies' = 'coins') => queryOptions({ queryKey: ['leaderboard', by], queryFn: () => getLeaderboard({ data: { by } }), staleTime: 30 * 1000 });
