CREATE OR REPLACE FUNCTION public.battle_settle(p uuid, b uuid, p_reward integer, p_cap integer, p_gain integer, p_loss integer)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r battles%ROWTYPE; w uuid; wb text; lb text; give integer := 0; gain integer := 0; loss integer := 0; old integer;
  pair_today integer; wins_today integer;
BEGIN
  SELECT * INTO r FROM battles WHERE id = b AND status = 'active' AND (player_a = p OR player_b = p) FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF r.player_a = p THEN w := r.player_b; wb := r.brawler_b; lb := r.brawler_a;
  ELSE w := r.player_a; wb := r.brawler_a; lb := r.brawler_b; END IF;
  IF w IS NULL OR w = p THEN
    UPDATE battles SET status = 'done' WHERE id = b;
    RETURN false;
  END IF;
  -- Serialise settlements for the winner so the daily limits below cannot be raced.
  PERFORM 1 FROM players WHERE player_code = w FOR UPDATE;
  -- A conceded fight is reported by the loser's device, so prizes are limited to stop two
  -- accounts trading wins: 5 paid fights per pair per day, 30 paid wins per account per day.
  SELECT count(*) INTO pair_today FROM battles
    WHERE status = 'done' AND winner IS NOT NULL AND (reward > 0 OR trophies_won > 0)
      AND started_at >= date_trunc('day', now())
      AND ((player_a = p AND player_b = w) OR (player_a = w AND player_b = p));
  SELECT count(*) INTO wins_today FROM battles
    WHERE status = 'done' AND winner = w AND (reward > 0 OR trophies_won > 0)
      AND started_at >= date_trunc('day', now());
  IF r.started_at < now() - interval '10 seconds' AND pair_today < 5 AND wins_today < 30 THEN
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

REVOKE ALL ON FUNCTION public.battle_settle(uuid, uuid, integer, integer, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.battle_settle(uuid, uuid, integer, integer, integer, integer) TO service_role;