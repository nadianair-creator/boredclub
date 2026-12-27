ALTER TABLE public.personal_playlists ADD COLUMN owner_id uuid;
COMMENT ON COLUMN public.personal_playlists.owner_id IS 'Signed-in account that owns the playlist; NULL for older playlists nobody has claimed yet.';
CREATE INDEX personal_playlists_owner_idx ON public.personal_playlists (owner_id, created_at DESC);