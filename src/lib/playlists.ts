import { z } from 'zod';

export const playlistCodeInput = z.object({ code: z.string().uuid() });
export const playlistReadInput = playlistCodeInput.extend({ offset: z.number().int().min(0).max(1000000).default(0) });
export const playlistNameInput = z.object({ name: z.string().trim().min(1).max(80) });
export const playlistVideoInput = playlistCodeInput.extend({
  id: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  title: z.string().trim().min(1).max(200),
  by: z.string().trim().min(1).max(120),
});
export const playlistRemoveInput = playlistCodeInput.extend({ id: z.string().regex(/^[A-Za-z0-9_-]{11}$/) });
export type PlaylistRole = 'owner' | 'editor' | 'viewer';
export const MAX_PLAYLIST_EDITORS = 20;
export const playlistInviteInput = playlistCodeInput.extend({ invite: z.string().uuid() });
export const playlistEditorInput = playlistCodeInput.extend({ editor: z.string().uuid() });
/** Owners and the friends they invited may edit. A playlist without an owner (made before owners existed) is watch-only for everyone. */
export function playlistRole(ownerId: string | null, editorIds: readonly string[], userId: string | null): PlaylistRole {
  if (!userId || !ownerId) return 'viewer';
  if (ownerId === userId) return 'owner';
  return editorIds.includes(userId) ? 'editor' : 'viewer';
}
export const canEditPlaylist = (role: PlaylistRole) => role !== 'viewer';
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The one place playlist links are written: always opens My playlists, with the private invite when the owner shares one. */
export function playlistLink(origin: string, code: string, invite?: string) {
  return `${origin}/videos?${new URLSearchParams({ view: 'playlists', p: code, ...(invite ? { invite } : {}) }).toString()}`;
}
/** Reads a pasted playlist link (new or older p-only links) or a bare code. */
export function parsePlaylistLink(text: string): { code: string; invite?: string } | null {
  const raw = text.trim();
  let code = raw;
  let invite: string | null = null;
  try { const url = new URL(raw); code = url.searchParams.get('p') ?? raw; invite = url.searchParams.get('invite'); } catch { /* A pasted code is also accepted. */ }
  if (!uuidPattern.test(code)) return null;
  return invite && uuidPattern.test(invite) ? { code, invite } : { code };
}
