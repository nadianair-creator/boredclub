ALTER TABLE public.player_brawlers ADD COLUMN trophies integer NOT NULL DEFAULT 0 CHECK (trophies >= 0);
ALTER TABLE public.players ADD COLUMN trophies integer NOT NULL DEFAULT 0 CHECK (trophies >= 0);
ALTER TABLE public.battles ADD COLUMN event text NOT NULL DEFAULT 'duel';
ALTER TABLE public.battles ADD COLUMN trophies_won integer NOT NULL DEFAULT 0;
ALTER TABLE public.battles ADD COLUMN trophies_lost integer NOT NULL DEFAULT 0;
CREATE INDEX players_trophies_idx ON public.players (trophies DESC, player_code);

CREATE FUNCTION public.battle_join_event(p uuid, p_brawler text, p_event text)
RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE pw integer; bid uuid;
BEGIN
  SELECT power INTO pw FROM player_brawlers WHERE player_code = p AND brawler_id = p_brawler;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_owned'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('battle_join'));
  DELETE FROM battles WHERE player_a = p AND status = 'waiting';
  UPDATE battles SET status = 'done' WHERE status = 'active' AND (player_a = p OR player_b = p);
  DELETE FROM battles WHERE created_at < now() - interval '1 day';
  SELECT id INTO bid FROM battles WHERE status = 'waiting' AND event = p_event AND player_a <> p AND last_seen > now() - interval '8 seconds'
    ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
  IF FOUND THEN
    UPDATE battles SET player_b = p, brawler_b = p_brawler, power_b = pw, status = 'active', started_at = now() WHERE id = bid;
  ELSE
    INSERT INTO battles (player_a, brawler_a, power_a, event) VALUES (p, p_brawler, pw, p_event) RETURNING id INTO bid;
  END IF;
  RETURN bid;
END $$;

CREATE FUNCTION public.battle_settle(p uuid, b uuid, p_reward integer, p_cap integer, p_gain integer, p_loss integer)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r battles%ROWTYPE; w uuid; wb text; lb text; give integer := 0; gain integer := 0; loss integer := 0; old integer;
BEGIN
  SELECT * INTO r FROM battles WHERE id = b AND status = 'active' AND (player_a = p OR player_b = p) FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF r.player_a = p THEN w := r.player_b; wb := r.brawler_b; lb := r.brawler_a;
  ELSE w := r.player_a; wb := r.brawler_a; lb := r.brawler_b; END IF;
  IF r.started_at < now() - interval '10 seconds' THEN
    give := greatest(0, player_battle(w, true, p_reward, p_cap, 0));
    UPDATE player_brawlers SET trophies = trophies + p_gain WHERE player_code = w AND brawler_id = wb;
    IF FOUND THEN gain := p_gain; END IF;
    SELECT trophies INTO old FROM player_brawlers WHERE player_code = p AND brawler_id = lb FOR UPDATE;
    IF FOUND THEN
      loss := least(old, p_loss);
      UPDATE player_brawlers SET trophies = old - loss WHERE player_code = p AND brawler_id = lb;
    END IF;
    UPDATE players SET trophies = (SELECT coalesce(sum(pb.trophies), 0) FROM player_brawlers pb WHERE pb.player_code = players.player_code)
      WHERE player_code IN (w, p);
  END IF;
  UPDATE battles SET status = 'done', winner = w, reward = give, trophies_won = gain, trophies_lost = loss WHERE id = b;
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION public.battle_join_event(uuid, text, text), public.battle_settle(uuid, uuid, integer, integer, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.battle_join_event(uuid, text, text), public.battle_settle(uuid, uuid, integer, integer, integer, integer) TO service_role;