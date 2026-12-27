import { queryOptions } from '@tanstack/react-query';
import { searchYouTube } from './youtube.functions';
import { getPlaylist, getPlaylistAccess, listMyPlaylists } from './playlists.functions';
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
// Who may edit needs a signed-in session, so these load in the browser only, never in the route loader.
export const playlistAccessQueryOptions = (code: string, userId: string | null) => queryOptions({
  queryKey: ['playlist-access', code, userId ?? 'signed-out'],
  queryFn: () => getPlaylistAccess({ data: { code } }),
  enabled: Boolean(userId) && Boolean(code), staleTime: 0, retry: false,
});
export const myPlaylistsQueryOptions = (userId: string | null) => queryOptions({
  queryKey: ['my-playlists', userId ?? 'signed-out'],
  queryFn: () => listMyPlaylists(),
  enabled: Boolean(userId), staleTime: 0, retry: false,
});
