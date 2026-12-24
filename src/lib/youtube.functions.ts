import { createServerFn } from '@tanstack/react-start';
import { youtubeSearchInput } from './youtube';

export const searchYouTube = createServerFn({ method: 'POST' })
  .inputValidator((input) => youtubeSearchInput.parse(input))
  .handler(async ({ data }) => {
    const { fetchYouTubeVideos } = await import('./youtube.server');
    return fetchYouTubeVideos(data.query, process.env['YOUTUBE_API_KEY']);
  });