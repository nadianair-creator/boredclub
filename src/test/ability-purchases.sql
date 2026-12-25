-- Run through Lovable Cloud's data tool. The nested exception rolls back all test rows.
DO $$
DECLARE p uuid:=gen_random_uuid(); q uuid:=gen_random_uuid(); bid uuid; bought boolean; balance integer;
BEGIN
 BEGIN
  INSERT INTO public.players(player_code,nickname,coins) VALUES(p,'Ability test',3000),(q,'Ability rival',999);
  INSERT INTO public.player_brawlers(player_code,brawler_id) VALUES(p,'bolt'),(p,'ember'),(q,'bolt');
  bought:=public.player_buy_ability(p,'bolt','gadget',0);
  SELECT coins INTO balance FROM public.players WHERE player_code=p;
  IF NOT bought OR balance<>2000 THEN RAISE EXCEPTION 'gadget must cost exactly 1000'; END IF;
  bought:=public.player_buy_ability(p,'bolt','gadget',0);
  SELECT coins INTO balance FROM public.players WHERE player_code=p;
  IF bought OR balance<>2000 THEN RAISE EXCEPTION 'duplicate purchase charged twice'; END IF;
  bought:=public.player_buy_ability(p,'bolt','perk',1);
  SELECT coins INTO balance FROM public.players WHERE player_code=p;
  IF NOT bought OR balance<>1000 THEN RAISE EXCEPTION 'star power must cost exactly 1000'; END IF;
  BEGIN PERFORM public.player_buy_ability(q,'bolt','perk',0); RAISE EXCEPTION 'insufficient balance accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'not_enough_coins' THEN RAISE; END IF; END;
  IF EXISTS(SELECT 1 FROM public.player_abilities WHERE player_code=q) OR (SELECT coins FROM public.players WHERE player_code=q)<>999 THEN RAISE EXCEPTION 'failed purchase changed account'; END IF;
  BEGIN PERFORM public.player_buy_ability(p,'bolt','perk',2); RAISE EXCEPTION 'invalid slot accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'invalid_ability' THEN RAISE; END IF; END;
  BEGIN PERFORM public.player_buy_ability(p,'brick','gadget',0); RAISE EXCEPTION 'locked fighter accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'not_owned' THEN RAISE; END IF; END;
  BEGIN PERFORM public.battle_join_loadout(q,'bolt','duel',1,0); RAISE EXCEPTION 'another account ability accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'ability_not_owned' THEN RAISE; END IF; END;
  BEGIN PERFORM public.battle_join_loadout(p,'ember','duel',1,0); RAISE EXCEPTION 'another fighter ability accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'ability_not_owned' THEN RAISE; END IF; END;
  BEGIN PERFORM public.battle_join_loadout(p,'bolt','duel',0,0); RAISE EXCEPTION 'another slot ability accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'ability_not_owned' THEN RAISE; END IF; END;
  bid:=public.battle_join_loadout(p,'bolt','duel',1,0);
  IF NOT EXISTS(SELECT 1 FROM public.battles WHERE id=bid AND player_a=p AND perk_a=1 AND gadget_a=0) THEN RAISE EXCEPTION 'purchased loadout not saved'; END IF;
  PERFORM public.battle_join_loadout(q,'bolt','duel',-1,-1);
  IF NOT EXISTS(SELECT 1 FROM public.battles WHERE id=bid AND player_b=q AND perk_a=1 AND gadget_a=0 AND perk_b=-1 AND gadget_b=-1) THEN RAISE EXCEPTION 'rival loadout not saved separately'; END IF;
  RAISE EXCEPTION 'ability_test_rollback';
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM<>'ability_test_rollback' THEN RAISE; END IF;
 END;
END $$;