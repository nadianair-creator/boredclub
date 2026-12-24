CREATE TABLE public.library_games (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  title_key text NOT NULL UNIQUE CHECK (char_length(title_key) BETWEEN 1 AND 120),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 600),
  category text NOT NULL CHECK (char_length(category) BETWEEN 1 AND 40),
  portrait boolean NOT NULL DEFAULT false,
  rank integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX library_games_rank_idx ON public.library_games (rank, id);
CREATE INDEX library_games_category_rank_idx ON public.library_games (category, rank, id);
GRANT SELECT ON public.library_games TO anon, authenticated;
GRANT ALL ON public.library_games TO service_role;
ALTER TABLE public.library_games ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view the game library" ON public.library_games FOR SELECT TO anon, authenticated USING (true);