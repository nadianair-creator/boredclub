export const videos = [
  { id: 'aqz-KE-bpKQ', title: 'Big Buck Bunny', by: 'Blender', tag: 'Cartoon' },
  { id: 'J---aiyznGQ', title: 'Keyboard Cat', by: 'Keyboard Cat!', tag: 'Funny' },
  { id: 'tgbNymZ7vqY', title: 'Bohemian Rhapsody, Muppet style', by: 'The Muppets', tag: 'Funny' },
  { id: 'LXb3EKWsInQ', title: 'Costa Rica in 4K', by: 'Jacob + Katie Schwarz', tag: 'Chill' },
  { id: 'ZbZSe6N_BXs', title: 'Happy', by: 'Pharrell Williams', tag: 'Music' },
  { id: 'OPf0YbXqDm0', title: 'Uptown Funk', by: 'Mark Ronson ft. Bruno Mars', tag: 'Music' },
  { id: '9bZkp7q19f0', title: 'Gangnam Style', by: 'PSY', tag: 'Music' },
  { id: 'jNQXAC9IVRw', title: 'Me at the zoo', by: 'jawed', tag: 'Internet history' },
] as const;
/** Search the starter picks by title, creator, or category. */
export function searchVideos(query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return videos.filter(video => terms.every(term => `${video.title} ${video.by} ${video.tag}`.toLowerCase().includes(term)));
}
export function youtubeSearchUrl(query: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query.trim())}`;
}
const idPattern = /^[A-Za-z0-9_-]{11}$/;
export function isYouTubeId(value: string) { return idPattern.test(value); }
/** Finds the video id in a YouTube link (watch, youtu.be, shorts, embed) or a bare id. */
export function parseYouTubeId(input: string): string | null {
  const text = input.trim();
  if (isYouTubeId(text)) return text;
  let url: URL;
  try { url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`); } catch { return null; }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
  let id: string | null | undefined = null;
  if (host === 'youtu.be') id = url.pathname.split('/')[1];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const parts = url.pathname.split('/');
    id = parts[1] === 'watch' ? url.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(parts[1] ?? '') ? parts[2] : null;
  }
  return id && isYouTubeId(id) ? id : null;
}
