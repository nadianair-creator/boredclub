import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { youtubeSearchInput } from './youtube';
// Each search spends the shared video-search allowance, so only signed-in people may search.

export const searchYouTube = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => youtubeSearchInput.parse(input))
  .handler(async ({ data }) => {
    const { fetchYouTubeVideos } = await import('./youtube.server');
    return fetchYouTubeVideos(data.query, process.env['YOUTUBE_API_KEY']);
  });