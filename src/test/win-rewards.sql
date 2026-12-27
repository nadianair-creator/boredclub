-- Run through Lovable Cloud's data tool. Test rows roll back.
DO $$
DECLARE p uuid:=gen_random_uuid(); q uuid:=gen_random_uuid(); m uuid; other uuid; b uuid; paid boolean; opened jsonb;
BEGIN
 BEGIN
  INSERT INTO public.players(player_code,nickname,coins) VALUES(p,'Win reward test',0),(q,'Win rival test',0);
  INSERT INTO public.player_brawlers(player_code,brawler_id) VALUES(p,'bolt'),(q,'bolt');
  m:=public.practice_begin(p);
  paid:=public.practice_finish(q,m,'win');
  IF paid THEN RAISE EXCEPTION 'another account claimed match'; END IF;
  paid:=public.practice_finish(p,m,'win');
  IF NOT paid OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>50 OR (SELECT free_star_drops FROM public.players WHERE player_code=p)<>1 THEN RAISE EXCEPTION 'practice win missing 50 points and drop'; END IF;
  paid:=public.practice_finish(p,m,'win');
  IF paid OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>50 THEN RAISE EXCEPTION 'practice double award'; END IF;
  opened:=public.player_free_star_drop(p,'ember',0);
  IF (SELECT coins FROM public.players WHERE player_code=p)<>0 OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>50 OR (SELECT free_star_drops FROM public.players WHERE player_code=p)<>0 OR NOT EXISTS(SELECT 1 FROM public.player_brawlers WHERE player_code=p AND brawler_id='ember') THEN RAISE EXCEPTION 'free drop spent balances or missed unlock'; END IF;
  BEGIN PERFORM public.player_free_star_drop(p,'ember',0); RAISE EXCEPTION 'empty drop accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'no_free_drops' THEN RAISE; END IF; END;
  m:=public.practice_begin(p); paid:=public.practice_finish(p,m,'lose');
  IF paid OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>50 THEN RAISE EXCEPTION 'loss awarded'; END IF;
  paid:=public.practice_finish(p,m,'win'); IF paid THEN RAISE EXCEPTION 'loss changed to win'; END IF;
  m:=public.practice_begin(p); other:=public.practice_begin(p);
  paid:=public.practice_finish(p,m,'win'); IF paid THEN RAISE EXCEPTION 'old match accepted'; END IF;
  paid:=public.practice_finish(p,other,'win'); IF NOT paid THEN RAISE EXCEPTION 'second win unpaid'; END IF;
  INSERT INTO public.battles(player_a,player_b,brawler_a,brawler_b,power_a,power_b,status,started_at) VALUES(p,q,'bolt','bolt',1,1,'active',now()) RETURNING id INTO b;
  paid:=public.battle_settle(q,b,25,400,8,5);
  IF NOT paid OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>150 OR (SELECT free_star_drops FROM public.players WHERE player_code=p)<>2 OR (SELECT coins FROM public.players WHERE player_code=p)<>0 OR (SELECT fighter_points_awarded FROM public.battles WHERE id=b)<>50 OR (SELECT star_drops_awarded FROM public.battles WHERE id=b)<>1 THEN RAISE EXCEPTION 'saved live win missing reward or changed coin limits'; END IF;
  paid:=public.battle_settle(q,b,25,400,8,5);
  IF paid OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>150 OR (SELECT free_star_drops FROM public.players WHERE player_code=p)<>2 THEN RAISE EXCEPTION 'live double award'; END IF;
  IF (SELECT fighter_points FROM public.players WHERE player_code=q)<>0 THEN RAISE EXCEPTION 'loser rewarded'; END IF;
  RAISE EXCEPTION 'win_test_rollback';
 EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'win_test_rollback' THEN RAISE; END IF; END;
END $$;
