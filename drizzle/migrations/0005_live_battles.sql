CREATE TABLE public.battles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_a uuid NOT NULL REFERENCES public.players(player_code) ON DELETE CASCADE,
  brawler_a text NOT NULL,
  power_a integer NOT NULL,
  player_b uuid REFERENCES public.players(player_code) ON DELETE CASCADE,
  brawler_b text,
  power_b integer,
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','active','done')),
  winner uuid,
  reward integer NOT NULL DEFAULT 0,
  last_seen timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX battles_waiting_idx ON public.battles (status, created_at);
CREATE INDEX battles_player_a_idx ON public.battles (player_a);
CREATE INDEX battles_player_b_idx ON public.battles (player_b);
GRANT ALL ON public.battles TO service_role;
ALTER TABLE public.battles ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.battle_join(p uuid, p_brawler text)
RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE pw integer; bid uuid;
BEGIN
  SELECT power INTO pw FROM player_brawlers WHERE player_code = p AND brawler_id = p_brawler;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_owned'; END IF;
  DELETE FROM battles WHERE player_a = p AND status = 'waiting';
  UPDATE battles SET status = 'done' WHERE status = 'active' AND (player_a = p OR player_b = p);
  DELETE FROM battles WHERE created_at < now() - interval '1 day';
  SELECT id INTO bid FROM battles WHERE status = 'waiting' AND player_a <> p AND last_seen > now() - interval '8 seconds'
    ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
  IF FOUND THEN
    UPDATE battles SET player_b = p, brawler_b = p_brawler, power_b = pw, status = 'active', started_at = now() WHERE id = bid;
  ELSE
    INSERT INTO battles (player_a, brawler_a, power_a) VALUES (p, p_brawler, pw) RETURNING id INTO bid;
  END IF;
  RETURN bid;
END $$;

CREATE FUNCTION public.battle_lose(p uuid, b uuid, p_reward integer, p_cap integer)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r battles%ROWTYPE; w uuid; give integer := 0;
BEGIN
  SELECT * INTO r FROM battles WHERE id = b AND status = 'active' AND (player_a = p OR player_b = p) FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  w := CASE WHEN r.player_a = p THEN r.player_b ELSE r.player_a END;
  IF r.started_at < now() - interval '10 seconds' THEN
    give := greatest(0, player_battle(w, true, p_reward, p_cap, 0));
  END IF;
  UPDATE battles SET status = 'done', winner = w, reward = give WHERE id = b;
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION public.battle_join(uuid, text), public.battle_lose(uuid, uuid, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.battle_join(uuid, text), public.battle_lose(uuid, uuid, integer, integer) TO service_role;