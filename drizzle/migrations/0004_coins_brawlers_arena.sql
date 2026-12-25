CREATE TABLE public.players (
  player_code uuid PRIMARY KEY,
  nickname text NOT NULL CHECK (char_length(nickname) BETWEEN 3 AND 16),
  coins integer NOT NULL DEFAULT 0 CHECK (coins >= 0),
  total_earned integer NOT NULL DEFAULT 0,
  wins integer NOT NULL DEFAULT 0,
  last_daily date,
  earn_day date,
  earned_today integer NOT NULL DEFAULT 0,
  last_earn_at timestamptz,
  last_battle_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.player_brawlers (
  player_code uuid NOT NULL REFERENCES public.players(player_code) ON DELETE CASCADE,
  brawler_id text NOT NULL CHECK (char_length(brawler_id) BETWEEN 2 AND 24),
  power integer NOT NULL DEFAULT 1 CHECK (power BETWEEN 1 AND 10),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (player_code, brawler_id)
);
CREATE INDEX players_leaderboard_idx ON public.players (total_earned DESC, player_code);
GRANT ALL ON public.players, public.player_brawlers TO service_role;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_brawlers ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.player_enter(p uuid, p_name text, p_daily integer, p_starter text)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE n integer;
BEGIN
  INSERT INTO players (player_code, nickname) VALUES (p, p_name) ON CONFLICT DO NOTHING;
  INSERT INTO player_brawlers (player_code, brawler_id) VALUES (p, p_starter) ON CONFLICT DO NOTHING;
  UPDATE players SET coins = coins + p_daily, total_earned = total_earned + p_daily, last_daily = current_date
    WHERE player_code = p AND (last_daily IS NULL OR last_daily < current_date);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END $$;

CREATE FUNCTION public.player_earn(p uuid, p_amount integer, p_cap integer, p_min_seconds integer)
RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r players%ROWTYPE; today integer; give integer;
BEGIN
  SELECT * INTO r FROM players WHERE player_code = p FOR UPDATE;
  IF NOT FOUND THEN RETURN 0; END IF;
  IF r.last_earn_at IS NOT NULL AND r.last_earn_at > now() - make_interval(secs => p_min_seconds) THEN RETURN 0; END IF;
  today := CASE WHEN r.earn_day = current_date THEN r.earned_today ELSE 0 END;
  give := least(p_amount, p_cap - today);
  IF give <= 0 THEN RETURN 0; END IF;
  UPDATE players SET coins = coins + give, total_earned = total_earned + give, earn_day = current_date,
    earned_today = today + give, last_earn_at = now() WHERE player_code = p;
  RETURN give;
END $$;

CREATE FUNCTION public.player_star_drop(p uuid, p_cost integer, p_brawler text, p_bonus integer, p_max_power integer, p_refund integer)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE n integer; old_power integer; new_power integer; is_new boolean := false; maxed boolean := false;
BEGIN
  UPDATE players SET coins = coins - p_cost + p_bonus WHERE player_code = p AND coins >= p_cost;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n = 0 THEN RAISE EXCEPTION 'not_enough_coins'; END IF;
  IF p_brawler IS NOT NULL THEN
    SELECT power INTO old_power FROM player_brawlers WHERE player_code = p AND brawler_id = p_brawler FOR UPDATE;
    IF NOT FOUND THEN
      INSERT INTO player_brawlers (player_code, brawler_id) VALUES (p, p_brawler);
      is_new := true; new_power := 1;
    ELSIF old_power >= p_max_power THEN
      maxed := true; new_power := old_power;
      UPDATE players SET coins = coins + p_refund WHERE player_code = p;
    ELSE
      new_power := old_power + 1;
      UPDATE player_brawlers SET power = new_power WHERE player_code = p AND brawler_id = p_brawler;
    END IF;
  END IF;
  RETURN jsonb_build_object('is_new', is_new, 'maxed', maxed, 'power', new_power);
END $$;

CREATE FUNCTION public.player_battle(p uuid, p_won boolean, p_reward integer, p_cap integer, p_cooldown integer)
RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r players%ROWTYPE; today integer; give integer := 0;
BEGIN
  SELECT * INTO r FROM players WHERE player_code = p FOR UPDATE;
  IF NOT FOUND THEN RETURN -1; END IF;
  IF r.last_battle_at IS NOT NULL AND r.last_battle_at > now() - make_interval(secs => p_cooldown) THEN RETURN -1; END IF;
  today := CASE WHEN r.earn_day = current_date THEN r.earned_today ELSE 0 END;
  IF p_won THEN give := greatest(0, least(p_reward, p_cap - today)); END IF;
  UPDATE players SET coins = coins + give, total_earned = total_earned + give, earn_day = current_date,
    earned_today = today + give, last_battle_at = now(), wins = wins + CASE WHEN p_won THEN 1 ELSE 0 END
    WHERE player_code = p;
  RETURN give;
END $$;

CREATE FUNCTION public.player_rival(p uuid)
RETURNS TABLE (nickname text, brawler_id text, power integer) LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT pl.nickname, b.brawler_id, b.power FROM player_brawlers b JOIN players pl USING (player_code)
  WHERE b.player_code <> p ORDER BY random() LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.player_enter(uuid, text, integer, text), public.player_earn(uuid, integer, integer, integer),
  public.player_star_drop(uuid, integer, text, integer, integer, integer), public.player_battle(uuid, boolean, integer, integer, integer),
  public.player_rival(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.player_enter(uuid, text, integer, text), public.player_earn(uuid, integer, integer, integer),
  public.player_star_drop(uuid, integer, text, integer, integer, integer), public.player_battle(uuid, boolean, integer, integer, integer),
  public.player_rival(uuid) TO service_role;