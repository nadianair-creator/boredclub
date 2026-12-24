import { queryOptions } from '@tanstack/react-query';
import { searchYouTube } from './youtube.functions';
import { getPlaylist } from './playlists.functions';
import { playlistCodeInput } from './playlists';

export const youtubeQueryOptions = (query: string) => queryOptions({
  queryKey: ['youtube-search', query.trim()],
  queryFn: () => query.trim() ? searchYouTube({ data: { query: query.trim().slice(0, 120) } }) : Promise.resolve({ videos: [], error: null }),
  staleTime: 5 * 60 * 1000, retry: false,
});
export const playlistQueryOptions = (code: string, offset: number) => queryOptions({
  queryKey: ['playlist', code, offset],
  queryFn: () => playlistCodeInput.safeParse({ code }).success ? getPlaylist({ data: { code, offset } }) : Promise.resolve(null),
  staleTime: 0, retry: false,
});