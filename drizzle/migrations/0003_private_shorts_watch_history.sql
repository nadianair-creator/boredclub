CREATE TABLE public.shorts_watch_history (
 viewer_code uuid NOT NULL,
 video_id text NOT NULL CHECK (video_id ~ '^[A-Za-z0-9_-]{11}$'),
 title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
 creator text NOT NULL CHECK (char_length(creator) BETWEEN 1 AND 120),
 feedback text NOT NULL CHECK (feedback IN ('watched', 'not_interested')),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(viewer_code, video_id)
);
REVOKE ALL ON public.shorts_watch_history FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shorts_watch_history TO service_role;
ALTER TABLE public.shorts_watch_history ENABLE ROW LEVEL SECURITY;
CREATE INDEX shorts_history_recent ON public.shorts_watch_history(viewer_code, created_at DESC, video_id);
CREATE FUNCTION public.remember_short(p_viewer uuid, p_video text, p_title text, p_creator text, p_feedback text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(p_viewer::text, 0));
 IF p_feedback = 'not_interested' THEN
  INSERT INTO public.shorts_watch_history(viewer_code,video_id,title,creator,feedback) VALUES(p_viewer,p_video,p_title,p_creator,p_feedback)
  ON CONFLICT(viewer_code,video_id) DO UPDATE SET feedback=EXCLUDED.feedback,created_at=now();
 ELSE
  INSERT INTO public.shorts_watch_history(viewer_code,video_id,title,creator,feedback) VALUES(p_viewer,p_video,p_title,p_creator,p_feedback)
  ON CONFLICT(viewer_code,video_id) DO NOTHING;
 END IF;
 DELETE FROM public.shorts_watch_history h WHERE h.viewer_code=p_viewer AND h.video_id IN
 (SELECT video_id FROM public.shorts_watch_history WHERE viewer_code=p_viewer ORDER BY created_at DESC,video_id OFFSET 80);
END;
$$;
REVOKE ALL ON FUNCTION public.remember_short(uuid,text,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.remember_short(uuid,text,text,text,text) TO service_role;