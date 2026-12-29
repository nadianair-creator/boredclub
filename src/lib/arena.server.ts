import { PROFILE_PHOTO_BUCKET } from './avatars';
import { ABILITY_COST, BATTLE_SECONDS, TROPHY_LOSS, TROPHY_WIN, findEvent, DAILY_EARN_CAP, DAILY_REWARD, EARN_AMOUNT, EARN_MIN_SECONDS, MAXED_REFUND, MAX_POWER, STARTER_BRAWLER, STAR_DROP_COST, WIN_REWARD, findBrawler, rollStarDrop, type BattleView, type PlayerState } from './brawl';

// Every helper takes the user id verified by the sign-in check; never a client-sent one.
async function admin() { return (await import('@/integrations/supabase/client.server')).supabaseAdmin; }
async function signedPhotoUrl(db: Awaited<ReturnType<typeof admin>>, path: string | null) {
  if (!path) return null;
  const { data, error } = await db.storage.from(PROFILE_PHOTO_BUCKET).createSignedUrl(path, 60 * 60);
  return error || !data ? null : data.signedUrl;
}
async function readPlayer(userId: string, dailyAwarded = false, pointsDailyAwarded = false): Promise<PlayerState> {
  const db = await admin();
  const [player, owned, abilities] = await Promise.all([
    db.from('players').select('nickname,avatar,avatar_photo,coins,fighter_points,free_star_drops,total_earned,wins,trophies,earn_day,earned_today').eq('player_code', userId).maybeSingle(),
    db.from('player_brawlers').select('brawler_id,power,trophies').eq('player_code', userId).order('created_at'),
    db.from('player_abilities').select('brawler_id,kind,slot').eq('player_code', userId).order('brawler_id').order('kind').order('slot').limit(500),
  ]);
  if (player.error || owned.error || abilities.error || !player.data) throw new Error('Could not load your coins. Please try again.');
  const today = new Date().toISOString().slice(0, 10);
  const avatarPhotoUrl = await signedPhotoUrl(db, player.data.avatar_photo);
  return { nickname: player.data.nickname, avatar: player.data.avatar ?? null, avatarPhotoUrl, coins: player.data.coins, fighterPoints: player.data.fighter_points, freeStarDrops: player.data.free_star_drops, pointsDailyAwarded, totalEarned: player.data.total_earned, wins: player.data.wins, trophies: player.data.trophies, earnedToday: player.data.earn_day === today ? player.data.earned_today : 0, dailyAwarded, brawlers: owned.data.map(row => ({ id: row.brawler_id, power: row.power, trophies: row.trophies })), abilities: abilities.data.flatMap(row => row.kind === 'perk' || row.kind === 'gadget' ? [{ brawler: row.brawler_id, kind: row.kind, slot: row.slot }] : []) };
}
export async function buyFighter(userId: string, brawler: string) {
  const db = await admin();
  const { data, error } = await db.rpc('player_buy_fighter', { p: userId, p_brawler: brawler });
  if (error) {
    if (error.message.includes('not_enough_points')) return { ok: false as const, message: 'You need more fighter points. No points were spent.' };
    throw new Error('Could not buy this fighter. Please try again.');
  }
  return { ok: true as const, player: await readPlayer(userId), message: data ? `${findBrawler(brawler)?.name ?? 'Fighter'} unlocked for live battles!` : 'You already own this fighter. No points were spent.' };
}
export async function buyAbility(userId: string, brawler: string, kind: 'perk' | 'gadget', slot: number) {
  const db = await admin();
  const { data, error } = await db.rpc('player_buy_ability', { p: userId, p_brawler: brawler, p_kind: kind, p_slot: slot });
  if (error) {
    if (error.message.includes('not_enough_coins')) return { ok: false as const, message: `You need ${ABILITY_COST.toLocaleString('en-US')} coins for this ability.` };
    if (error.message.includes('not_owned')) return { ok: false as const, message: 'Buy this fighter with points or unlock it through a star drop first. You can still try its abilities in practice.' };
    throw new Error('Could not buy this ability. Please try again.');
  }
  return { ok: true as const, player: await readPlayer(userId), message: data ? 'Ability unlocked! It is now available in live fights.' : 'You already own this ability. No coins were spent.' };
}
export async function enterPlayer(userId: string) {
  const db = await admin();
  const { data, error } = await db.rpc('player_enter', { p: userId, p_name: `Player ${1000 + Math.floor(Math.random() * 9000)}`, p_daily: DAILY_REWARD, p_starter: STARTER_BRAWLER });
  if (error) throw new Error('Could not load your coins. Please try again.');
  const points = await db.rpc('player_claim_points_daily', { p: userId });
  if (points.error) throw new Error('Could not collect your daily fighter points. Please try again.');
  return readPlayer(userId, Boolean(data), Boolean(points.data));
}
export async function setPlayerAvatar(userId: string, avatar: string) {
  const db = await admin();
  const previous = await db.from('players').select('avatar_photo').eq('player_code', userId).maybeSingle();
  const { error } = await db.from('players').update({ avatar, avatar_photo: null }).eq('player_code', userId);
  if (error) throw new Error('Could not save your profile picture. Please try again.');
  if (previous.data?.avatar_photo) await db.storage.from(PROFILE_PHOTO_BUCKET).remove([previous.data.avatar_photo]);
  return readPlayer(userId);
}
export async function setPlayerPhoto(userId: string, path: string) {
  if (!path.startsWith(`${userId}/avatar-`)) throw new Error('Could not save your profile photo. Please try again.');
  const db = await admin();
  const fileName = path.slice(userId.length + 1);
  const { data: files, error: fileError } = await db.storage.from(PROFILE_PHOTO_BUCKET).list(userId, { limit: 1, search: fileName });
  if (fileError || !files?.some(file => file.name === fileName)) throw new Error('Your photo did not finish uploading. Please try again.');
  const previous = await db.from('players').select('avatar_photo').eq('player_code', userId).maybeSingle();
  const { error } = await db.from('players').update({ avatar: null, avatar_photo: path }).eq('player_code', userId);
  if (error) throw new Error('Could not save your profile photo. Please try again.');
  if (previous.data?.avatar_photo && previous.data.avatar_photo !== path) await db.storage.from(PROFILE_PHOTO_BUCKET).remove([previous.data.avatar_photo]);
  return readPlayer(userId);
}
export async function renamePlayer(userId: string, nickname: string) {
  const db = await admin();
  const { error } = await db.from('players').update({ nickname }).eq('player_code', userId);
  if (error) throw new Error('Could not save that nickname. Please try again.');
  return readPlayer(userId);
}
export async function earnForPlaying(userId: string) {
  const db = await admin();
  const { data, error } = await db.rpc('player_earn', { p: userId, p_amount: EARN_AMOUNT, p_cap: DAILY_EARN_CAP, p_min_seconds: EARN_MIN_SECONDS });
  if (error) throw new Error('Could not add coins. Please try again.');
  return { awarded: data ?? 0, player: await readPlayer(userId) };
}
export async function openDrop(userId: string, free = false) {
  const roll = rollStarDrop(Math.random);
  const db = await admin();
  const { data, error } = free ? await db.rpc('player_free_star_drop', { p: userId, p_brawler: (roll.kind === 'brawler' ? roll.brawlerId : null) as string, p_bonus: roll.kind === 'coins' ? roll.coins : 0 }) : await db.rpc('player_star_drop', { p: userId, p_cost: STAR_DROP_COST, p_brawler: (roll.kind === 'brawler' ? roll.brawlerId : null) as string, p_bonus: roll.kind === 'coins' ? roll.coins : 0, p_max_power: MAX_POWER, p_refund: MAXED_REFUND });
  if (error) {
    if (error.message.includes('no_free_drops')) return { ok: false as const, message: 'Win a match to earn a free star drop.' };
    if (error.message.includes('not_enough_coins')) return { ok: false as const, message: `You need ${STAR_DROP_COST} coins to open a star drop.` };
    throw new Error('Could not open the star drop. Please try again.');
  }
  const player = await readPlayer(userId);
  if (roll.kind === 'coins') return { ok: true as const, player, message: `${roll.coins} bonus coins!`, brawlerId: null };
  const result = (data ?? {}) as { is_new?: boolean; maxed?: boolean; power?: number };
  const name = findBrawler(roll.brawlerId)?.name ?? 'A brawler';
  const message = result.is_new ? `New brawler unlocked: ${name}!` : result.maxed ? `${name} is already at full power, so you got ${MAXED_REFUND} coins instead.` : `${name} powered up to level ${result.power ?? 2}!`;
  return { ok: true as const, player, message, brawlerId: roll.brawlerId };
}
export async function topPlayers(by: 'coins' | 'trophies') {
  const db = await admin();
  const { data, error } = await db.from('players').select('nickname,avatar,avatar_photo,total_earned,wins,trophies').order(by === 'trophies' ? 'trophies' : 'total_earned', { ascending: false }).order('player_code').limit(20);
  if (error) return { rows: [], error: 'The leaderboard is unavailable right now.' };
  const rows = await Promise.all(data.map(async row => ({ nickname: row.nickname, avatar: row.avatar, avatarPhotoUrl: await signedPhotoUrl(db, row.avatar_photo), coins: row.total_earned, wins: row.wins, trophies: row.trophies })));
  return { rows, error: null };
}

export async function battleView(userId: string, id: string): Promise<BattleView | null> {
  const db = await admin();
  const { data: battle, error } = await db.from('battles').select('id,player_a,brawler_a,power_a,perk_a,gadget_a,player_b,brawler_b,power_b,perk_b,gadget_b,status,winner,reward,fighter_points_awarded,star_drops_awarded,started_at,event,trophies_won,trophies_lost').eq('id', id).maybeSingle();
  if (error) throw new Error('Could not load the battle. Please try again.');
  if (!battle || (battle.player_a !== userId && battle.player_b !== userId)) return null;
  const side = battle.player_a === userId ? 'a' : 'b';
  if (battle.status === 'waiting') await db.from('battles').update({ last_seen: new Date().toISOString() }).eq('id', id).eq('status', 'waiting');
  // A fight nobody finished (both players left) closes itself after the time limit.
  if (battle.status === 'active' && battle.started_at && Date.now() - Date.parse(battle.started_at) > (BATTLE_SECONDS + 60) * 1000) {
    await db.from('battles').update({ status: 'done' }).eq('id', id).eq('status', 'active');
    battle.status = 'done';
  }
  const ids = [battle.player_a, battle.player_b].filter((value): value is string => Boolean(value));
  const { data: names } = await db.from('players').select('player_code,nickname').in('player_code', ids);
  const nameOf = (code: string | null) => names?.find(row => row.player_code === code)?.nickname ?? 'Player';
  const a = { brawler: battle.brawler_a, power: battle.power_a, name: nameOf(battle.player_a), perk: battle.perk_a, gadget: battle.gadget_a };
  const b = battle.player_b && battle.brawler_b && battle.power_b ? { brawler: battle.brawler_b, power: battle.power_b, name: nameOf(battle.player_b), perk: battle.perk_b, gadget: battle.gadget_b } : null;
  const status = battle.status === 'active' || battle.status === 'done' ? battle.status : 'waiting';
  if (side === 'b' && !b) return null;
  return { id: battle.id, status, side, me: side === 'a' ? a : b!, rival: side === 'a' ? b : a, winner: battle.winner ? (battle.winner === userId ? 'me' : 'rival') : null, reward: battle.winner === userId ? battle.reward : 0, fighterPointsAwarded: battle.winner === userId ? battle.fighter_points_awarded : 0, starDropsAwarded: battle.winner === userId ? battle.star_drops_awarded : 0, event: findEvent(battle.event).id, trophies: !battle.winner ? 0 : battle.winner === userId ? battle.trophies_won : -battle.trophies_lost };
}
export async function joinQueue(userId: string, brawler: string, event: string, perk: number, gadget: number) {
  const db = await admin();
  const { data, error } = await db.rpc('battle_join_loadout', { p: userId, p_brawler: brawler, p_event: findEvent(event).id, p_perk: perk, p_gadget: gadget });
  if (error?.message.includes('ability_not_owned')) throw new Error('Buy the selected abilities before using them in a live battle.');
  if (error || !data) throw new Error(error?.message.includes('not_owned') ? 'You haven’t unlocked that brawler yet.' : 'Could not find a battle. Please try again.');
  const view = await battleView(userId, data);
  if (!view) throw new Error('Could not find a battle. Please try again.');
  return view;
}
export async function leaveQueue(userId: string, id: string) {
  const db = await admin();
  await db.from('battles').delete().eq('id', id).eq('player_a', userId).eq('status', 'waiting');
  return { ok: true };
}
export async function reportDefeat(userId: string, id: string) {
  const db = await admin();
  const { error } = await db.rpc('battle_settle', { p: userId, b: id, p_reward: WIN_REWARD, p_cap: DAILY_EARN_CAP, p_gain: TROPHY_WIN, p_loss: TROPHY_LOSS });
  if (error) throw new Error('Could not save the battle result.');
  return { ok: true };
}

export async function beginPractice(userId: string) {
  const db = await admin();
  const { data, error } = await db.rpc('practice_begin', { p: userId });
  if (error || !data) throw new Error('Could not start a rewarded practice match. Please try again.');
  return { id: data };
}
export async function finishPractice(userId: string, id: string, outcome: 'win' | 'lose' | 'draw' | 'left') {
  const db = await admin();
  const { data, error } = await db.rpc('practice_finish', { p: userId, match_id: id, result: outcome });
  if (error) throw new Error('Could not save your practice reward. Please try again.');
  const match = await db.from('practice_matches').select('outcome').eq('player_code', userId).eq('id', id).maybeSingle();
  if (match.error) throw new Error('Could not check your practice reward.');
  return { awarded: Boolean(data) || match.data?.outcome === 'win', player: await readPlayer(userId) };
}
