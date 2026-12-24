import { readYouTubeResults, type YouTubeResult } from './youtube';

export async function fetchYouTubeVideos(query: string, key: string | undefined): Promise<YouTubeResult> {
  if (!key) return { videos: [], error: 'Video search is not connected yet. Enjoy the starter picks while it is being set up.' };
  const url = new URL('https://youtube.googleapis.com/youtube/v3/search');
  url.search = new URLSearchParams({ part: 'snippet', type: 'video', q: query,
    maxResults: '12', safeSearch: 'strict', videoEmbeddable: 'true',
    fields: 'items(id/videoId,snippet/title,snippet/channelTitle)',
  }).toString();
  try {
    // The credential is never included in URLs, returned errors, or logs.
    const response = await fetch(url, { headers: { 'X-Goog-Api-Key': key }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) return { videos: [], error: 'Video search is unavailable right now. The daily allowance may be used up, or the connection needs checking. Please try again later.' };
    return { videos: readYouTubeResults(await response.json()), error: null };
  } catch {
    return { videos: [], error: 'Video search could not be reached. Please try again later.' };
  }
}