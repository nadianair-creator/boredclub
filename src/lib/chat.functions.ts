import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { PROFILE_PHOTO_BUCKET } from './avatars';
import { messageInput, roomInput, type ChatMessage } from './chat';

// The chat table has no browser access at all. These functions are the only way in, and the
// room code a friend shares is the key: every read and write is limited to that one room.
export const getMessages = createServerFn({ method: 'GET' })
  .inputValidator((d) => roomInput.parse(d))
  .handler(async ({ data }): Promise<ChatMessage[]> => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: rows, error } = await supabaseAdmin
      .from('chat_messages')
      .select('id, sender_name, sender_id, body, created_at')
      .eq('room_code', data.room)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(100);
    if (error) { console.error('getMessages failed', error.message); throw new Error('Could not load messages'); }
    const ordered = rows.reverse();
    const senderIds = [...new Set(ordered.map(row => row.sender_id).filter((id): id is string => typeof id === 'string'))];
    const profiles = senderIds.length === 0 ? [] : (await supabaseAdmin.from('players').select('player_code,avatar,avatar_photo').in('player_code', senderIds)).data ?? [];
    const profileById = new Map(profiles.map(profile => [profile.player_code, profile]));
    const photoUrls = new Map<string, string | null>();
    await Promise.all(profiles.map(async profile => {
      if (!profile.avatar_photo) return;
      const { data: signed, error: signError } = await supabaseAdmin.storage.from(PROFILE_PHOTO_BUCKET).createSignedUrl(profile.avatar_photo, 60 * 60);
      photoUrls.set(profile.player_code, signError || !signed ? null : signed.signedUrl);
    }));
    return ordered.map(row => {
      const profile = row.sender_id ? profileById.get(row.sender_id) : undefined;
      return { id: row.id, sender_name: row.sender_name, body: row.body, created_at: row.created_at, avatar: profile?.avatar ?? null, avatarPhotoUrl: profile ? photoUrls.get(profile.player_code) ?? null : null };
    });
  });

export const sendMessage = createServerFn({ method: 'POST' })
  .inputValidator((d) => messageInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    // Chat remains guest-friendly. When a session token is present, verify it before linking the message.
    const authorization = getRequest().headers.get('authorization');
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
    let senderId: string | null = null;
    if (token) {
      const { data: verified } = await supabaseAdmin.auth.getUser(token);
      senderId = verified.user?.id ?? null;
    }
    const { error } = await supabaseAdmin.from('chat_messages').insert({ room_code: data.room, sender_name: data.name, body: data.body, sender_id: senderId });
    if (error) { console.error('sendMessage failed', error.message); throw new Error('Could not send message'); }
    return { ok: true };
  });
