import { queryOptions } from '@tanstack/react-query';
import { searchYouTube } from './youtube.functions';
import { getPlaylist } from './playlists.functions';
import { playlistCodeInput } from './playlists';
import { getPersonalShorts } from './shorts.functions';
import type { VideoPick } from './youtube';

export const emptySearch: { videos: VideoPick[]; error: string | null } = { videos: [], error: null };
// Search needs a signed-in session, so it runs in the browser only, never in the route loader.
export const youtubeQueryOptions = (query: string, userId: string | null) => queryOptions({
  queryKey: ['youtube-search', query.trim(), userId ?? 'signed-out'],
  queryFn: () => searchYouTube({ data: { query: query.trim().slice(0, 120) } }),
  enabled: Boolean(userId) && Boolean(query.trim()), staleTime: 5 * 60 * 1000, retry: false,
});
export const playlistQueryOptions = (code: string, offset: number) => queryOptions({
  queryKey: ['playlist', code, offset],
  queryFn: () => playlistCodeInput.safeParse({ code }).success ? getPlaylist({ data: { code, offset } }) : Promise.resolve(null),
  staleTime: 0, retry: false,
});
export const emptyShorts = { videos: [], error: null, interests: [], watched: 0 };
// Shorts need a signed-in session, so they load in the browser only, never in the route loader.
export const personalShortsQueryOptions = (query: string, userId: string | null) => queryOptions({
  queryKey: ['personal-shorts', query.trim(), userId ?? 'signed-out'],
  queryFn: () => getPersonalShorts({ data: { query: query.trim().slice(0, 100) } }),
  enabled: Boolean(userId), staleTime: Infinity, gcTime: 5 * 60 * 1000, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false,
});
