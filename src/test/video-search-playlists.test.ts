import { afterEach, describe, expect, it, vi } from 'vitest';
import { readYouTubeResults, youtubeSearchInput, youtubePlaybackError } from '@/lib/youtube';
import { fetchYouTubeVideos } from '@/lib/youtube.server';
import { playlistCodeInput, playlistNameInput, playlistVideoInput, playlistRole, canEditPlaylist, playlistLink, parsePlaylistLink } from '@/lib/playlists';

afterEach(() => vi.unstubAllGlobals());
describe('In-app video search', () => {
  it('turns YouTube video results into playable picks', () => {
    expect(readYouTubeResults({ items: [{ id: { videoId: 'aqz-KE-bpKQ' }, snippet: { title: 'Big Buck Bunny', channelTitle: 'Blender' } }] })).toEqual([{ id: 'aqz-KE-bpKQ', title: 'Big Buck Bunny', by: 'Blender', tag: 'YouTube' }]);
  });
  it('requires search words and accepts a typed query', () => {
    expect(youtubeSearchInput.parse({ query: ' funny cats ' })).toEqual({ query: 'funny cats' });
    expect(youtubeSearchInput.safeParse({ query: '  ' }).success).toBe(false);
  });
  it('keeps missing-key and failed-provider errors safe', async () => {
    expect((await fetchYouTubeVideos('cats', undefined)).error).toContain('not connected');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('private-provider-diagnostic', { status: 403 })));
    const result = await fetchYouTubeVideos('cats', 'test-only-credential');
    expect(result.videos).toEqual([]);
    expect(result.error).toContain('unavailable');
    expect(JSON.stringify(result)).not.toContain('private-provider-diagnostic');
    expect(JSON.stringify(result)).not.toContain('test-only-credential');
  });
  it('requests video-only, embeddable, strict-filtered results without a key in the URL', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] })));
    vi.stubGlobal('fetch', fetchMock);
    await fetchYouTubeVideos('funny cats', 'test-only-credential');
    const call = fetchMock.mock.calls[0];
    expect(call).toBeDefined();
    const url = new URL(String(call?.[0]));
    expect(url.searchParams.get('q')).toBe('funny cats');
    expect(url.searchParams.get('type')).toBe('video');
    expect(url.searchParams.get('videoEmbeddable')).toBe('true');
    expect(url.searchParams.get('safeSearch')).toBe('strict');
    expect(url.searchParams.has('key')).toBe(false);
  });
});
describe('Personal playlists', () => {
  it('requires a named playlist', () => {
    expect(playlistNameInput.parse({ name: ' My cartoons ' })).toEqual({ name: 'My cartoons' });
    expect(playlistNameInput.safeParse({ name: ' ' }).success).toBe(false);
  });
  it('requires a complete playlist code on every video save', () => {
    const video = { code: '718b381a-d9be-45fd-bc4e-3fe64c9ea274', id: 'aqz-KE-bpKQ', title: 'Big Buck Bunny', by: 'Blender' };
    expect(playlistVideoInput.safeParse(video).success).toBe(true);
    expect(playlistVideoInput.safeParse({ ...video, code: '' }).success).toBe(false);
    expect(playlistVideoInput.safeParse({ ...video, id: '../bad-id' }).success).toBe(false);
    expect(playlistCodeInput.safeParse({ code: 'short' }).success).toBe(false);
  });
});
describe('Playlist owners', () => {
  const owner = '11111111-1111-4111-8111-111111111111';
  const friend = '22222222-2222-4222-8222-222222222222';
  const stranger = '33333333-3333-4333-8333-333333333333';
  const code = '718b381a-d9be-45fd-bc4e-3fe64c9ea274';
  it('lets only the owner and invited friends edit', () => {
    expect(canEditPlaylist(playlistRole(owner, [friend], owner))).toBe(true);
    expect(canEditPlaylist(playlistRole(owner, [friend], friend))).toBe(true);
    expect(canEditPlaylist(playlistRole(owner, [friend], stranger))).toBe(false);
    expect(canEditPlaylist(playlistRole(owner, [friend], null))).toBe(false);
  });
  it('keeps older playlists without an owner watch-only for everyone', () => {
    expect(playlistRole(null, [], owner)).toBe('viewer');
    expect(playlistRole(null, [friend], friend)).toBe('viewer');
  });
  it('still opens links saved before owners existed', () => {
    expect(parsePlaylistLink(`https://boredclub.lovable.app/videos?p=${code}`)).toEqual({ code });
    expect(parsePlaylistLink(code)).toEqual({ code });
    expect(parsePlaylistLink(playlistLink('https://boredclub.lovable.app', code, owner))).toEqual({ code, invite: owner });
    expect(parsePlaylistLink('https://boredclub.lovable.app/videos?p=nope')).toBeNull();
  });
});
describe('Inline playback failures', () => {
  it('keeps unavailable videos inside the app with a next-Short instruction', () => {
    expect(youtubePlaybackError(100)).toBe('This video is unavailable or private. Try the next Short.');
  });
  it('does not claim an owner-blocked embed can play', () => {
    for (const code of [101, 150]) expect(youtubePlaybackError(code)).toBe('YouTube blocked playback here. This video may require sign-in or restrict embedding. Try the next Short.');
  });
});
