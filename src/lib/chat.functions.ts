import { createServerFn } from '@tanstack/react-start';
import { messageInput, roomInput, type ChatMessage } from './chat';

// The chat table has no browser access at all. These functions are the only way in, and the
// room code a friend shares is the key: every read and write is limited to that one room.
export const getMessages = createServerFn({ method: 'GET' })
  .inputValidator((d) => roomInput.parse(d))
  .handler(async ({ data }): Promise<ChatMessage[]> => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: rows, error } = await supabaseAdmin
      .from('chat_messages')
      .select('id, sender_name, body, created_at')
      .eq('room_code', data.room)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(100);
    if (error) { console.error('getMessages failed', error.message); throw new Error('Could not load messages'); }
    return rows.reverse();
  });

export const sendMessage = createServerFn({ method: 'POST' })
  .inputValidator((d) => messageInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('chat_messages').insert({ room_code: data.room, sender_name: data.name, body: data.body });
    if (error) { console.error('sendMessage failed', error.message); throw new Error('Could not send message'); }
    return { ok: true };
  });
