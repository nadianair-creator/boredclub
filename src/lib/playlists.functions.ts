import { createServerFn } from '@tanstack/react-start';
import { playlistReadInput, playlistNameInput, playlistVideoInput, playlistRemoveInput } from './playlists';

export const createPlaylist = createServerFn({ method: 'POST' })
  .inputValidator(input => playlistNameInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: playlist, error } = await supabaseAdmin.from('personal_playlists').insert({ name: data.name }).select('code, name').single();
    if (error) throw new Error('Could not create the playlist. Try again.');
    return playlist;
  });

export const getPlaylist = createServerFn({ method: 'GET' })
  .inputValidator(input => playlistReadInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: playlist, error } = await supabaseAdmin.from('personal_playlists').select('code, name').eq('code', data.code).maybeSingle();
    if (error) throw new Error('Could not load the playlist. Try again.');
    if (!playlist) throw new Error('Playlist not found. Check your saved playlist link.');
    const { data: items, error: itemsError, count } = await supabaseAdmin.from('playlist_videos').select('video_id, title, creator', { count: 'exact' }).eq('playlist_code', data.code).order('created_at').order('video_id').range(data.offset, data.offset + 19);
    if (itemsError) throw new Error('Could not load saved videos. Try again.');
    return { ...playlist, total: count ?? 0, videos: items.map(item => ({ id: item.video_id, title: item.title, by: item.creator })) };
  });

export const addPlaylistVideo = createServerFn({ method: 'POST' })
  .inputValidator(input => playlistVideoInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('playlist_videos').upsert({ playlist_code: data.code, video_id: data.id, title: data.title, creator: data.by }, { onConflict: 'playlist_code,video_id', ignoreDuplicates: true });
    if (error) throw new Error('Could not save the video. Check your playlist link and try again.');
    return { ok: true };
  });

export const removePlaylistVideo = createServerFn({ method: 'POST' })
  .inputValidator(input => playlistRemoveInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('playlist_videos').delete().eq('playlist_code', data.code).eq('video_id', data.id);
    if (error) throw new Error('Could not remove the video. Try again.');
    return { ok: true };
  });