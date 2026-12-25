CREATE OR REPLACE FUNCTION public.battle_join(p uuid, p_brawler text)
RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE pw integer; bid uuid;
BEGIN
  SELECT power INTO pw FROM player_brawlers WHERE player_code = p AND brawler_id = p_brawler;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_owned'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('battle_join'));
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
REVOKE ALL ON FUNCTION public.battle_join(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.battle_join(uuid, text) TO service_role;