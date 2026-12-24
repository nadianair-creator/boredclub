import { z } from 'zod';

export const youtubeSearchInput = z.object({ query: z.string().trim().min(1).max(120) });
export type VideoPick = { id: string; title: string; by: string; tag: string };
export type YouTubeResult = { videos: VideoPick[]; error: string | null };
const responseSchema = z.object({ items: z.array(z.object({
  id: z.object({ videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/) }),
  snippet: z.object({ title: z.string(), channelTitle: z.string() }),
})) });

export function readYouTubeResults(value: unknown): VideoPick[] {
  return responseSchema.parse(value).items.slice(0, 12).map(item => ({
    id: item.id.videoId, title: item.snippet.title, by: item.snippet.channelTitle, tag: 'YouTube',
  }));
}
export function youtubePlaybackError(code: number): string {
  if (code === 100) return 'This video is unavailable or private. Try the next Short.';
  if (code === 101 || code === 150) return 'YouTube blocked playback here. This video may require sign-in or restrict embedding. Try the next Short.';
  if (code === 153) return 'YouTube could not verify this player. Retry the player or try the next Short.';
  return 'YouTube could not play this video here. It may require sign-in or be blocked. Try the next Short.';
}
