CREATE TABLE public.personal_playlists (code uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80), created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.playlist_videos (playlist_code uuid NOT NULL REFERENCES public.personal_playlists(code) ON DELETE CASCADE, video_id text NOT NULL CHECK (video_id ~ '^[A-Za-z0-9_-]{11}$'), title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200), creator text NOT NULL CHECK (char_length(creator) BETWEEN 1 AND 120), created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (playlist_code, video_id));
GRANT ALL ON public.personal_playlists, public.playlist_videos TO service_role;
REVOKE ALL ON public.personal_playlists, public.playlist_videos FROM anon, authenticated;
ALTER TABLE public.personal_playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playlist_videos ENABLE ROW LEVEL SECURITY;
CREATE INDEX playlist_videos_order_idx ON public.playlist_videos(playlist_code, created_at, video_id);