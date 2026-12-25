CREATE TABLE public.player_abilities (
 player_code uuid NOT NULL,
 brawler_id text NOT NULL,
 kind text NOT NULL CHECK (kind IN ('gadget','perk')),
 slot integer NOT NULL CHECK (slot IN (0,1)),
 PRIMARY KEY (player_code,brawler_id,kind,slot),
 FOREIGN KEY (player_code,brawler_id) REFERENCES public.player_brawlers(player_code,brawler_id) ON DELETE CASCADE
);
GRANT ALL ON public.player_abilities TO service_role;
REVOKE ALL ON public.player_abilities FROM anon, authenticated;
ALTER TABLE public.player_abilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.battles ADD COLUMN perk_a integer NOT NULL DEFAULT -1 CHECK (perk_a BETWEEN -1 AND 1), ADD COLUMN gadget_a integer NOT NULL DEFAULT -1 CHECK (gadget_a BETWEEN -1 AND 1), ADD COLUMN perk_b integer NOT NULL DEFAULT -1 CHECK (perk_b BETWEEN -1 AND 1), ADD COLUMN gadget_b integer NOT NULL DEFAULT -1 CHECK (gadget_b BETWEEN -1 AND 1);
CREATE FUNCTION public.player_buy_ability(p uuid,p_brawler text,p_kind text,p_slot integer) RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF p_kind IS NULL OR p_kind NOT IN ('gadget','perk') OR p_slot IS NULL OR p_slot NOT IN (0,1) THEN RAISE EXCEPTION 'invalid_ability'; END IF;
 PERFORM 1 FROM players WHERE player_code=p FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'player_missing'; END IF;
 IF NOT EXISTS (SELECT 1 FROM player_brawlers WHERE player_code=p AND brawler_id=p_brawler) THEN RAISE EXCEPTION 'not_owned'; END IF;
 IF EXISTS (SELECT 1 FROM player_abilities WHERE player_code=p AND brawler_id=p_brawler AND kind=p_kind AND slot=p_slot) THEN RETURN false; END IF;
 UPDATE players SET coins=coins-1000 WHERE player_code=p AND coins>=1000;
 IF NOT FOUND THEN RAISE EXCEPTION 'not_enough_coins'; END IF;
 INSERT INTO player_abilities(player_code,brawler_id,kind,slot) VALUES(p,p_brawler,p_kind,p_slot);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.player_buy_ability(uuid,text,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.player_buy_ability(uuid,text,text,integer) TO service_role;
CREATE FUNCTION public.battle_join_loadout(p uuid,p_brawler text,p_event text,p_perk integer,p_gadget integer) RETURNS uuid LANGUAGE plpgsql SET search_path=public AS $$
DECLARE bid uuid;
BEGIN
 IF p_perk IS NULL OR p_gadget IS NULL OR p_perk NOT BETWEEN -1 AND 1 OR p_gadget NOT BETWEEN -1 AND 1 THEN RAISE EXCEPTION 'invalid_ability'; END IF;
 IF p_perk>=0 AND NOT EXISTS(SELECT 1 FROM player_abilities WHERE player_code=p AND brawler_id=p_brawler AND kind='perk' AND slot=p_perk) THEN RAISE EXCEPTION 'ability_not_owned'; END IF;
 IF p_gadget>=0 AND NOT EXISTS(SELECT 1 FROM player_abilities WHERE player_code=p AND brawler_id=p_brawler AND kind='gadget' AND slot=p_gadget) THEN RAISE EXCEPTION 'ability_not_owned'; END IF;
 bid:=battle_join_event(p,p_brawler,p_event);
 UPDATE battles SET perk_a=CASE WHEN player_a=p THEN p_perk ELSE perk_a END, gadget_a=CASE WHEN player_a=p THEN p_gadget ELSE gadget_a END, perk_b=CASE WHEN player_b=p THEN p_perk ELSE perk_b END, gadget_b=CASE WHEN player_b=p THEN p_gadget ELSE gadget_b END WHERE id=bid;
 RETURN bid;
END $$;
REVOKE ALL ON FUNCTION public.battle_join_loadout(uuid,text,text,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.battle_join_loadout(uuid,text,text,integer,integer) TO service_role;