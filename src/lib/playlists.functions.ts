import { createServerFn } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { playlistCodeInput, playlistReadInput, playlistNameInput, playlistVideoInput, playlistRemoveInput, playlistInviteInput, playlistEditorInput, MAX_PLAYLIST_EDITORS, type PlaylistRole } from './playlists';

export const createPlaylist = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => playlistNameInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: playlist, error } = await supabaseAdmin.from('personal_playlists').insert({ name: data.name, owner_id: context.userId }).select('code, name').single();
    if (error) throw new Error('Could not create the playlist. Try again.');
    return playlist;
  });

/** Anyone with the link can watch; the owner and the invite are never part of this answer. */
export const getPlaylist = createServerFn({ method: 'GET' })
  .inputValidator(input => playlistReadInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: playlist, error } = await supabaseAdmin.from('personal_playlists').select('code, name, owner_id').eq('code', data.code).maybeSingle();
    if (error) throw new Error('Could not load the playlist. Try again.');
    if (!playlist) throw new Error('Playlist not found. Check your saved playlist link.');
    const { data: items, error: itemsError, count } = await supabaseAdmin.from('playlist_videos').select('video_id, title, creator', { count: 'exact' }).eq('playlist_code', data.code).order('created_at').order('video_id').range(data.offset, data.offset + 19);
    if (itemsError) throw new Error('Could not load saved videos. Try again.');
    return { code: playlist.code, name: playlist.name, hasOwner: playlist.owner_id !== null, total: count ?? 0, videos: items.map(item => ({ id: item.video_id, title: item.title, by: item.creator })) };
  });

export const getPlaylistAccess = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => playlistCodeInput.parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader('Cache-Control', 'private, no-store');
    const { roleFor } = await import('./playlists.server');
    const access = await roleFor(data.code, context.userId);
    if (!access || access.role !== 'owner') return { role: access?.role ?? ('viewer' as PlaylistRole), invite: null, editors: [] as { id: string; name: string }[] };
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: rows, error } = await supabaseAdmin.from('playlist_editors').select('user_id').eq('playlist_code', data.code).order('created_at').order('user_id').limit(MAX_PLAYLIST_EDITORS);
    if (error) throw new Error('Could not load invited friends. Try again.');
    const ids = rows.map(row => row.user_id);
    const { data: players } = ids.length ? await supabaseAdmin.from('players').select('player_code, nickname').in('player_code', ids) : { data: [] };
    const names = new Map((players ?? []).map(player => [player.player_code, player.nickname]));
    return { role: access.role, invite: access.invite, editors: ids.map((id, index) => ({ id, name: names.get(id) ?? `Friend ${index + 1}` })) };
  });

export const listMyPlaylists = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader('Cache-Control', 'private, no-store');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: owned, error } = await supabaseAdmin.from('personal_playlists').select('code, name').eq('owner_id', context.userId).order('created_at', { ascending: false }).order('code').limit(50);
    if (error) throw new Error('Could not load your playlists. Try again.');
    const { data: joined, error: joinedError } = await supabaseAdmin.from('playlist_editors').select('playlist_code').eq('user_id', context.userId).order('created_at', { ascending: false }).order('playlist_code').limit(50);
    if (joinedError) throw new Error('Could not load your playlists. Try again.');
    const codes = joined.map(row => row.playlist_code);
    const { data: shared, error: sharedError } = codes.length ? await supabaseAdmin.from('personal_playlists').select('code, name').in('code', codes) : { data: [], error: null };
    if (sharedError) throw new Error('Could not load your playlists. Try again.');
    return [...owned.map(item => ({ ...item, role: 'owner' as PlaylistRole })), ...(shared ?? []).map(item => ({ ...item, role: 'editor' as PlaylistRole }))];
  });

/** Makes a fresh private invite; any earlier invite link stops working. */
export const makePlaylistInvite = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => playlistCodeInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const invite = crypto.randomUUID();
    const { data: updated, error } = await supabaseAdmin.from('personal_playlists').update({ invite_code: invite }).eq('code', data.code).eq('owner_id', context.userId).select('code');
    if (error) throw new Error('Could not make an invite. Try again.');
    if (!updated.length) throw new Error('Only this playlist’s owner can do that.');
    return { invite };
  });

export const joinPlaylist = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => playlistInviteInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: playlist, error } = await supabaseAdmin.from('personal_playlists').select('owner_id').eq('code', data.code).eq('invite_code', data.invite).not('owner_id', 'is', null).maybeSingle();
    if (error) throw new Error('Could not use the invite. Try again.');
    if (!playlist) throw new Error('This invite no longer works. Ask the owner for a new one.');
    if (playlist.owner_id === context.userId) return { ok: true };
    const { count, error: countError } = await supabaseAdmin.from('playlist_editors').select('user_id', { count: 'exact', head: true }).eq('playlist_code', data.code).neq('user_id', context.userId);
    if (countError) throw new Error('Could not use the invite. Try again.');
    if ((count ?? 0) >= MAX_PLAYLIST_EDITORS) throw new Error(`This playlist already has ${MAX_PLAYLIST_EDITORS} invited friends.`);
    const { error: joinError } = await supabaseAdmin.from('playlist_editors').upsert({ playlist_code: data.code, user_id: context.userId }, { onConflict: 'playlist_code,user_id', ignoreDuplicates: true });
    if (joinError) throw new Error('Could not use the invite. Try again.');
    return { ok: true };
  });

export const removePlaylistEditor = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => playlistEditorInput.parse(input))
  .handler(async ({ data, context }) => {
    const { requireOwner } = await import('./playlists.server');
    await requireOwner(data.code, context.userId);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    // The removed friend still holds the invite link, so switch it off first or they could simply rejoin.
    const { error: inviteError } = await supabaseAdmin.from('personal_playlists').update({ invite_code: null }).eq('code', data.code).eq('owner_id', context.userId);
    if (inviteError) throw new Error('Could not remove that friend. Try again.');
    const { error } = await supabaseAdmin.from('playlist_editors').delete().eq('playlist_code', data.code).eq('user_id', data.editor);
    if (error) throw new Error('Could not remove that friend. Try again.');
    return { ok: true };
  });

export const addPlaylistVideo = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => playlistVideoInput.parse(input))
  .handler(async ({ data, context }) => {
    const { requireEditor } = await import('./playlists.server');
    await requireEditor(data.code, context.userId);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('playlist_videos').upsert({ playlist_code: data.code, video_id: data.id, title: data.title, creator: data.by }, { onConflict: 'playlist_code,video_id', ignoreDuplicates: true });
    if (error) throw new Error('Could not save the video. Try again.');
    return { ok: true };
  });

export const removePlaylistVideo = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => playlistRemoveInput.parse(input))
  .handler(async ({ data, context }) => {
    const { requireEditor } = await import('./playlists.server');
    await requireEditor(data.code, context.userId);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('playlist_videos').delete().eq('playlist_code', data.code).eq('video_id', data.id);
    if (error) throw new Error('Could not remove the video. Try again.');
    return { ok: true };
  });
