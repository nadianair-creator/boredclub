import { getCookie, setCookie, setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
import { learnedInterests, recommendShorts, shortRecommendationQuery, type ShortHistory, type shortFeedbackInput } from './shorts';
import { fetchYouTubeVideos } from './youtube.server';

const cookieName = 'bored-shorts-viewer-v1';
function viewerCode(): string | null {
  setResponseHeader('Cache-Control', 'private, no-store');
  const code = getCookie(cookieName);
  return code && z.string().uuid().safeParse(code).success ? code : null;
}
async function readHistory(code: string | null): Promise<ShortHistory[]> {
  if (!code) return [];
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data, error } = await supabaseAdmin.from('shorts_watch_history').select('video_id,title,creator,feedback').eq('viewer_code', code).order('created_at', { ascending: false }).order('video_id').limit(80);
  if (error) throw new Error('Could not read your Shorts preferences. Please try again.');
  return data.map(item => ({ ...item, feedback: item.feedback === 'not_interested' ? 'not_interested' : 'watched' }));
}
export async function fetchPersonalShorts(query: string) {
  const history = await readHistory(viewerCode());
  const result = await fetchYouTubeVideos(shortRecommendationQuery(query, history), process.env['YOUTUBE_API_KEY']);
  return { ...result, videos: recommendShorts(result.videos, history, Boolean(query.trim())), interests: learnedInterests(history), watched: history.filter(item => item.feedback === 'watched').length };
}
export async function saveShortFeedback(input: z.infer<typeof shortFeedbackInput>) {
  let code = viewerCode();
  const newViewer = !code;
  code ??= crypto.randomUUID();
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error } = await supabaseAdmin.rpc('remember_short', { p_viewer: code, p_video: input.id, p_title: input.title, p_creator: input.by, p_feedback: input.feedback });
  if (error) throw new Error('Could not remember this Short. Please try again.');
  if (newViewer) setCookie(cookieName, code, { httpOnly: true, secure: true, sameSite: 'none', partitioned: true, path: '/', maxAge: 60 * 60 * 24 * 180 });
  return { ok: true };
}
export async function forgetShorts() {
  const code = viewerCode();
  if (code) {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('shorts_watch_history').delete().eq('viewer_code', code);
    if (error) throw new Error('Could not clear your Shorts history. Please try again.');
  }
  return { ok: true };
}
