import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { starDropInput, practiceResultInput, abilityInput, battleIdInput, brawlerInput, earnInput, fighterPurchaseInput, leaderboardInput, nicknameInput, avatarInput, profilePhotoInput } from './brawl';
import { beginPractice, finishPractice, buyFighter, buyAbility, battleView, earnForPlaying, enterPlayer, joinQueue, leaveQueue, openDrop, renamePlayer, reportDefeat, setPlayerAvatar, setPlayerPhoto, topPlayers } from './arena.server';

export const getLeaderboard = createServerFn({ method: 'GET' }).inputValidator(input => leaderboardInput.parse(input ?? {})).handler(async ({ data }) => topPlayers(data.by));
export const enterArena = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => enterPlayer(context.userId));
export const setNickname = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(input => nicknameInput.parse(input))
  .handler(async ({ data, context }) => renamePlayer(context.userId, data.nickname));
export const setProfilePicture = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(input => avatarInput.parse(input))
  .handler(async ({ data, context }) => setPlayerAvatar(context.userId, data.avatar));
export const setProfilePhoto = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(input => profilePhotoInput.parse(input))
  .handler(async ({ data, context }) => setPlayerPhoto(context.userId, data.path));
export const earnCoins = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(input => earnInput.parse(input))
  .handler(async ({ context }) => earnForPlaying(context.userId));
export const openStarDrop = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => starDropInput.parse(input ?? {})).handler(async ({ context, data }) => openDrop(context.userId, data.free));
export const startPractice = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => beginPractice(context.userId));
export const completePractice = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => practiceResultInput.parse(input)).handler(async ({ context, data }) => finishPractice(context.userId, data.id, data.outcome));
export const purchaseFighter = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(input => fighterPurchaseInput.parse(input))
  .handler(async ({ data, context }) => buyFighter(context.userId, data.brawler));
export const purchaseAbility = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(input => abilityInput.parse(input))
  .handler(async ({ data, context }) => buyAbility(context.userId, data.brawler, data.kind, data.slot));
export const joinBattle = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(input => brawlerInput.parse(input))
  .handler(async ({ data, context }) => joinQueue(context.userId, data.brawler, data.event, data.perk, data.gadget));
export const getBattle = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(input => battleIdInput.parse(input))
  .handler(async ({ data, context }) => battleView(context.userId, data.id));
export const cancelBattle = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(input => battleIdInput.parse(input))
  .handler(async ({ data, context }) => leaveQueue(context.userId, data.id));
export const loseBattle = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(input => battleIdInput.parse(input))
  .handler(async ({ data, context }) => reportDefeat(context.userId, data.id));
