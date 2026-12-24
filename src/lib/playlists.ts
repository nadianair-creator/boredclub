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