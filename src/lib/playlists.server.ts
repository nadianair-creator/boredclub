import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { playlistRole, type PlaylistRole } from './playlists';

/** What the signed-in person may do with a playlist; null when the playlist does not exist. */
export async function roleFor(code: string, userId: string): Promise<{ role: PlaylistRole; invite: string | null } | null> {
  const { data: playlist, error } = await supabaseAdmin.from('personal_playlists').select('owner_id, invite_code').eq('code', code).maybeSingle();
  if (error) throw new Error('Could not check the playlist. Try again.');
  if (!playlist) return null;
  const { data: editor, error: editorError } = await supabaseAdmin.from('playlist_editors').select('user_id').eq('playlist_code', code).eq('user_id', userId).maybeSingle();
  if (editorError) throw new Error('Could not check the playlist. Try again.');
  const role = playlistRole(playlist.owner_id, editor ? [editor.user_id] : [], userId);
  return { role, invite: role === 'owner' ? playlist.invite_code : null };
}
export async function requireEditor(code: string, userId: string) {
  const access = await roleFor(code, userId);
  if (!access || access.role === 'viewer') throw new Error('Only this playlist’s owner and invited friends can change it.');
}
export async function requireOwner(code: string, userId: string) {
  const access = await roleFor(code, userId);
  if (!access || access.role !== 'owner') throw new Error('Only this playlist’s owner can do that.');
}
