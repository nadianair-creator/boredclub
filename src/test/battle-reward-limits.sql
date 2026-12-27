-- Run through Lovable Cloud's data tool. The nested exception rolls back all test rows.
DO $$
DECLARE p uuid:=gen_random_uuid(); q uuid:=gen_random_uuid(); bid uuid; i integer; t integer; c integer;
BEGIN
 BEGIN
  INSERT INTO public.players(player_code,nickname) VALUES(p,'Limit winner'),(q,'Limit loser');
  INSERT INTO public.player_brawlers(player_code,brawler_id) VALUES(p,'bolt'),(q,'bolt');
  FOR i IN 1..7 LOOP
   INSERT INTO public.battles(player_a,brawler_a,power_a,player_b,brawler_b,power_b,status,started_at) VALUES(p,'bolt',1,q,'bolt',1,'active',now()-interval '30 seconds') RETURNING id INTO bid;
   IF NOT public.battle_settle(q,bid,25,400,8,5) THEN RAISE EXCEPTION 'settle % failed',i; END IF;
  END LOOP;
  SELECT trophies,coins INTO t,c FROM public.players WHERE player_code=p;
  IF t<>40 OR c<>125 THEN RAISE EXCEPTION 'only the first 5 fights per pair per day may pay: got % trophies, % coins',t,c; END IF;
  IF (SELECT count(*) FROM public.battles WHERE winner=p AND reward=0 AND trophies_won=0)<>2 THEN RAISE EXCEPTION 'fights 6 and 7 should pay no coins or trophies'; END IF;
  IF (SELECT fighter_points FROM public.players WHERE player_code=p)<>350 OR (SELECT free_star_drops FROM public.players WHERE player_code=p)<>7 THEN RAISE EXCEPTION 'each saved win must give 50 points and a drop'; END IF;
  IF public.battle_settle(q,bid,25,400,8,5) THEN RAISE EXCEPTION 'double settle accepted'; END IF;
  RAISE EXCEPTION 'limit_test_rollback';
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM<>'limit_test_rollback' THEN RAISE; END IF;
 END;
END $$;
