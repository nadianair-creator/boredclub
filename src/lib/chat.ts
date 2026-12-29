import { z } from 'zod';
// Letters and digits that are hard to mix up when read aloud or typed.
export const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_LENGTH = 8;
const roomPattern = new RegExp(`^[${ROOM_ALPHABET}]{${ROOM_LENGTH}}$`);
export function normalizeRoomCode(input: string) { return input.toUpperCase().replace(/[^A-Z0-9]/g, ''); }
export function isRoomCode(value: string) { return roomPattern.test(value); }
export function newRoomCode(randomBytes: Uint8Array) {
  return Array.from(randomBytes.slice(0, ROOM_LENGTH), byte => ROOM_ALPHABET[byte % ROOM_ALPHABET.length]).join('');
}
export const MAX_NAME = 24;
export const MAX_MESSAGE = 500;
const room = z.string().refine(isRoomCode, 'Invalid room code');
export const roomInput = z.object({ room });
export const messageInput = z.object({
  room,
  name: z.string().trim().min(1).max(MAX_NAME),
  body: z.string().trim().min(1).max(MAX_MESSAGE),
});
export type ChatMessage = { id: string; sender_name: string; body: string; created_at: string; avatar: string | null; avatarPhotoUrl: string | null };
