ALTER TABLE public.players ADD COLUMN free_star_drops integer NOT NULL DEFAULT 0 CHECK (free_star_drops >= 0);
ALTER TABLE public.battles ADD COLUMN fighter_points_awarded integer NOT NULL DEFAULT 0;
ALTER TABLE public.battles ADD COLUMN star_drops_awarded integer NOT NULL DEFAULT 0;
DROP TRIGGER points_for_live_win ON public.battles;
CREATE OR REPLACE FUNCTION public.points_for_live_win() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF OLD.status='active' AND NEW.status='done' AND NEW.winner IS NOT NULL THEN
  UPDATE public.players SET fighter_points=fighter_points+50,free_star_drops=free_star_drops+1 WHERE player_code=NEW.winner;
  NEW.fighter_points_awarded:=50; NEW.star_drops_awarded:=1;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER points_for_live_win BEFORE UPDATE ON public.battles FOR EACH ROW EXECUTE FUNCTION public.points_for_live_win();
CREATE TABLE public.practice_matches (player_code uuid PRIMARY KEY, id uuid NOT NULL DEFAULT gen_random_uuid(), started_at timestamptz NOT NULL DEFAULT now(), outcome text CHECK(outcome IN ('win','lose','draw','left')));
GRANT ALL ON public.practice_matches TO service_role;
REVOKE ALL ON public.practice_matches FROM anon,authenticated;
ALTER TABLE public.practice_matches ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.practice_begin(p uuid) RETURNS uuid LANGUAGE plpgsql SET search_path=public AS $$
DECLARE match_id uuid:=gen_random_uuid();
BEGIN
 PERFORM 1 FROM public.players WHERE player_code=p FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'missing_player'; END IF;
 INSERT INTO public.practice_matches(player_code,id,started_at,outcome) VALUES(p,match_id,now(),NULL) ON CONFLICT(player_code) DO UPDATE SET id=EXCLUDED.id,started_at=EXCLUDED.started_at,outcome=NULL;
 RETURN match_id;
END $$;
CREATE FUNCTION public.practice_finish(p uuid,match_id uuid,result text) RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
DECLARE current_match public.practice_matches%ROWTYPE;
BEGIN
 IF result NOT IN ('win','lose','draw','left') OR result IS NULL THEN RAISE EXCEPTION 'invalid_result'; END IF;
 PERFORM 1 FROM public.players WHERE player_code=p FOR UPDATE;
 SELECT * INTO current_match FROM public.practice_matches WHERE player_code=p AND id=match_id FOR UPDATE;
 IF NOT FOUND OR current_match.outcome IS NOT NULL THEN RETURN false; END IF;
 UPDATE public.practice_matches SET outcome=result WHERE player_code=p AND id=match_id;
 IF result='win' THEN UPDATE public.players SET fighter_points=fighter_points+50,free_star_drops=free_star_drops+1 WHERE player_code=p; RETURN true; END IF;
 RETURN false;
END $$;
CREATE FUNCTION public.player_free_star_drop(p uuid,p_brawler text,p_bonus integer) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
 UPDATE public.players SET free_star_drops=free_star_drops-1 WHERE player_code=p AND free_star_drops>0;
 IF NOT FOUND THEN RAISE EXCEPTION 'no_free_drops'; END IF;
 result:=public.player_star_drop(p,0,p_brawler,p_bonus,10,50);
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.practice_begin(uuid),public.practice_finish(uuid,uuid,text),public.player_free_star_drop(uuid,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.practice_begin(uuid),public.practice_finish(uuid,uuid,text),public.player_free_star_drop(uuid,text,integer) TO service_role;