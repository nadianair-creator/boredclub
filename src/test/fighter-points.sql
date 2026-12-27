-- Run with Lovable Cloud's data tool; every test row is rolled back.
DO $$
DECLARE p uuid:=gen_random_uuid(); q uuid:=gen_random_uuid(); bid uuid; bought boolean; amount integer; price_row record;
BEGIN
 BEGIN
  INSERT INTO public.players(player_code,nickname,coins,fighter_points) VALUES(p,'Points test',1000,0),(q,'Points rival',0,0);
  INSERT INTO public.player_brawlers(player_code,brawler_id) VALUES(p,'bolt'),(q,'bolt');
  bought:=public.player_claim_points_daily(p);
  IF NOT bought OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>100 THEN RAISE EXCEPTION 'daily must award 100'; END IF;
  bought:=public.player_claim_points_daily(p);
  IF bought OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>100 THEN RAISE EXCEPTION 'daily paid twice'; END IF;
  amount:=public.player_earn(p,5,400,20);
  IF amount<>5 OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>110 THEN RAISE EXCEPTION 'play/watch must award 10'; END IF;
  amount:=public.player_earn(p,5,400,20);
  IF amount<>0 OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>110 THEN RAISE EXCEPTION 'rejected play paid points'; END IF;
  BEGIN PERFORM public.player_buy_fighter(p,'ember'); RAISE EXCEPTION 'insufficient accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'not_enough_points' THEN RAISE; END IF; END;
  IF EXISTS(SELECT 1 FROM public.player_brawlers WHERE player_code=p AND brawler_id='ember') OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>110 THEN RAISE EXCEPTION 'failed buy changed account'; END IF;
  UPDATE public.players SET fighter_points=30000 WHERE player_code=p;
  FOR price_row IN SELECT * FROM (VALUES ('ember',500),('cinder',1000),('mo',2000),('nortis',3000),('bpike',5000),('qaze',10000)) AS fixed_prices(brawler_id,price) LOOP
   DECLARE before_points integer; before_coins integer;
   BEGIN
    SELECT fighter_points,coins INTO before_points,before_coins FROM public.players WHERE player_code=p;
    bought:=public.player_buy_fighter(p,price_row.brawler_id);
    IF NOT bought OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>before_points-price_row.price THEN RAISE EXCEPTION 'wrong price'; END IF;
    IF (SELECT coins FROM public.players WHERE player_code=p)<>before_coins THEN RAISE EXCEPTION 'spent coins'; END IF;
    bought:=public.player_buy_fighter(p,price_row.brawler_id);
    IF bought OR (SELECT fighter_points FROM public.players WHERE player_code=p)<>before_points-price_row.price THEN RAISE EXCEPTION 'repeat charged twice'; END IF;
   END;
  END LOOP;
  IF EXISTS(SELECT 1 FROM public.player_brawlers WHERE player_code=q AND brawler_id='ember') THEN RAISE EXCEPTION 'other account unlocked'; END IF;
  BEGIN PERFORM public.player_buy_fighter(p,'unknown'); RAISE EXCEPTION 'unknown accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'invalid_fighter' THEN RAISE; END IF; END;
  UPDATE public.players SET fighter_points=0 WHERE player_code=p;
  INSERT INTO public.battles(player_a,player_b,brawler_a,brawler_b,power_a,power_b,status,started_at,event) VALUES(p,q,'bolt','bolt',1,1,'active',now()-interval '20 seconds','duel') RETURNING id INTO bid;
  PERFORM public.battle_settle(q,bid,25,400,8,5);
  IF (SELECT fighter_points FROM public.players WHERE player_code=p)<>50 THEN RAISE EXCEPTION 'eligible win must award 50'; END IF;
  PERFORM public.battle_settle(q,bid,25,400,8,5);
  IF (SELECT fighter_points FROM public.players WHERE player_code=p)<>50 THEN RAISE EXCEPTION 'settlement paid twice'; END IF;
  INSERT INTO public.battles(player_a,player_b,brawler_a,brawler_b,power_a,power_b,status,started_at,event) VALUES(p,q,'bolt','bolt',1,1,'active',now(),'duel') RETURNING id INTO bid;
  PERFORM public.battle_settle(q,bid,25,400,8,5);
  IF (SELECT fighter_points FROM public.players WHERE player_code=p)<>100 THEN RAISE EXCEPTION 'saved win must award points even without coin prizes'; END IF;
  RAISE EXCEPTION 'points_test_rollback';
 EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'points_test_rollback' THEN RAISE; END IF; END;
END $$;