ALTER TABLE public.personal_playlists ADD COLUMN invite_code uuid;
COMMENT ON COLUMN public.personal_playlists.invite_code IS 'Private invite the owner shares so chosen signed-in friends can become editors; NULL until the owner makes one.';
CREATE TABLE public.playlist_editors (
  playlist_code uuid NOT NULL REFERENCES public.personal_playlists(code) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (playlist_code, user_id)
);
CREATE INDEX playlist_editors_user_idx ON public.playlist_editors (user_id, created_at DESC);
GRANT ALL ON public.playlist_editors TO service_role;
ALTER TABLE public.playlist_editors ENABLE ROW LEVEL SECURITY;