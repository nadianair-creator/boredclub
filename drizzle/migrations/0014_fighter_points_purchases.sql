ALTER TABLE public.players ADD COLUMN fighter_points integer NOT NULL DEFAULT 0 CHECK (fighter_points >= 0), ADD COLUMN last_points_daily date;
CREATE TABLE public.fighter_prices (brawler_id text PRIMARY KEY, price integer NOT NULL CHECK(price>=0));
GRANT ALL ON public.fighter_prices TO service_role;
ALTER TABLE public.fighter_prices ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.player_claim_points_daily(p uuid) RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
DECLARE n integer;
BEGIN UPDATE players SET fighter_points=fighter_points+100,last_points_daily=(now() AT TIME ZONE 'UTC')::date WHERE player_code=p AND (last_points_daily IS NULL OR last_points_daily < (now() AT TIME ZONE 'UTC')::date); GET DIAGNOSTICS n=ROW_COUNT; RETURN n>0; END $$;
REVOKE ALL ON FUNCTION public.player_claim_points_daily(uuid) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.player_claim_points_daily(uuid) TO service_role;
CREATE FUNCTION public.points_for_play() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF NEW.last_earn_at IS DISTINCT FROM OLD.last_earn_at AND NEW.coins>OLD.coins AND NEW.total_earned>OLD.total_earned THEN NEW.fighter_points := NEW.fighter_points+10; END IF; RETURN NEW; END $$;
CREATE TRIGGER points_for_play BEFORE UPDATE ON public.players FOR EACH ROW EXECUTE FUNCTION public.points_for_play();
CREATE FUNCTION public.points_for_live_win() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF OLD.status='active' AND NEW.status='done' AND NEW.winner IS NOT NULL AND (NEW.reward>0 OR NEW.trophies_won>0) THEN UPDATE players SET fighter_points=fighter_points+50 WHERE player_code=NEW.winner; END IF; RETURN NEW; END $$;
CREATE TRIGGER points_for_live_win AFTER UPDATE ON public.battles FOR EACH ROW EXECUTE FUNCTION public.points_for_live_win();
CREATE FUNCTION public.player_buy_fighter(p uuid,p_brawler text) RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$ DECLARE cost integer; BEGIN
SELECT price INTO cost FROM fighter_prices WHERE brawler_id=p_brawler; IF NOT FOUND THEN RAISE EXCEPTION 'invalid_fighter'; END IF;
PERFORM 1 FROM players WHERE player_code=p FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'player_missing'; END IF;
IF EXISTS(SELECT 1 FROM player_brawlers WHERE player_code=p AND brawler_id=p_brawler) THEN RETURN false; END IF;
UPDATE players SET fighter_points=fighter_points-cost WHERE player_code=p AND fighter_points>=cost; IF NOT FOUND THEN RAISE EXCEPTION 'not_enough_points'; END IF;
INSERT INTO player_brawlers(player_code,brawler_id) VALUES(p,p_brawler); RETURN true; END $$;
REVOKE ALL ON FUNCTION public.player_buy_fighter(uuid,text),public.points_for_play(),public.points_for_live_win() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.player_buy_fighter(uuid,text) TO service_role;
INSERT INTO public.fighter_prices(brawler_id,price) SELECT 'bolt',0;