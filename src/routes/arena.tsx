import { useEffect, useMemo, useRef, useState } from 'react';
import { createFileRoute, type ErrorComponentProps } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Coins, Crosshair, Gift, ImagePlus, LogOut, Star, Swords, Trophy } from 'lucide-react';
import { BrawlerArt } from '@/components/brawler-art';
import { AvatarArt } from '@/components/avatar-art';
import { AVATARS, PROFILE_PHOTO_BUCKET, PROFILE_PHOTO_MAX_BYTES } from '@/lib/avatars';
import { Button } from '@/components/ui/button';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { BattleArena, createBotTransport, createLiveTransport, type BattleResult } from '@/components/battle-arena';
import { usePlayer } from '@/hooks/use-player';
import { lovable } from '@/integrations/lovable/index';
import { supabase } from '@/integrations/supabase/client';
import { leaderboardQueryOptions, playerKey } from '@/lib/arena-queries';
import { completePractice, startPractice, cancelBattle, getBattle, joinBattle, loseBattle, openStarDrop, purchaseFighter, purchaseAbility, setNickname, setProfilePhoto, setProfilePicture } from '@/lib/arena.functions';
import { DAILY_POINTS, PLAY_POINTS, WIN_POINTS, fighterPrices } from '@/lib/brawl';
import { ABILITY_COST, battleLoadout, ownsAbility, DAILY_EARN_CAP, DAILY_REWARD, EARN_AMOUNT, MAX_POWER, STARTER_BRAWLER, STAR_DROP_COST, TROPHY_LOSS, TROPHY_WIN, WIN_REWARD, abilityTitle, gadgetKind, gadgetNames, perkKind, perkNames, arenaEvents, attackNames, brawlerStats, brawlers, findBrawler, findEvent, mapForBattle, nicknameInput, rankFor, superNames, type Brawler, type BattleView, type EventId, type Fighter, type PlayerState } from '@/lib/brawl';

export const Route = createFileRoute('/arena')({
  validateSearch: (raw: Record<string, unknown>): { q?: string; page?: number } => ({ ...(typeof raw['q'] === 'string' && raw['q'] ? { q: raw['q'] } : {}), ...(typeof raw['page'] === 'number' && Number.isFinite(raw['page']) ? { page: raw['page'] } : {}) }),
  head: () => ({ meta: [{ title: 'Arena — coins, star drops and brawlers | Bored Club' }, { name: 'description', content: 'Collect coins at Bored Club, open star drops, unlock brawlers and fight other players live.' }, { property: 'og:title', content: 'Arena — coins, star drops and brawlers | Bored Club' }, { property: 'og:description', content: 'Collect coins, open star drops, unlock brawlers and fight other players live.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(leaderboardQueryOptions()),
  component: ArenaPage,
  errorComponent: ({ error }: ErrorComponentProps) => <div className="site-shell"><main className="page-main"><p role="alert" className="form-error">{error instanceof Error ? error.message : 'The Arena could not load.'} Please refresh the page.</p></main></div>,
  notFoundComponent: () => <div className="site-shell"><main className="page-main"><p role="alert" className="form-error">That page isn’t here.</p></main></div>,
});

function ArenaPage() {
  const { userId, checking, player, loading, error } = usePlayer();
  const [picked, setPicked] = useState(STARTER_BRAWLER);
  const [perk, setPerk] = useState(0); const [gadget, setGadget] = useState(0);
  const search = Route.useSearch(); const navigate = Route.useNavigate();
  const filtered = brawlers.filter(item => item.name.toLowerCase().includes((search.q ?? "").toLowerCase()));
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  const page = Math.min(pages, Math.max(1, Math.floor(search.page ?? 1)));
  const visible = filtered.slice((page - 1) * 12, page * 12);
  const owned = player?.brawlers ?? [{ id: STARTER_BRAWLER, power: 1, trophies: 0 }];
  const chosen = owned.find(item => item.id === picked) ?? { id: picked, power: 1, trophies: 0 };
  const selected = findBrawler(chosen.id)!;
  return (
    <div className="site-shell" data-testid={checking ? 'arena-loading' : 'arena-ready'}>
      <SiteHeader active="arena" />
      <main className="page-main arena-page">
        <div className="eyebrow page-eyebrow">THE ARENA</div>
        <h2 className="page-title">Bored Brawl <span>✳</span></h2>
        <p className="page-lead">Pick your fighter. Choose your event. Own the arena.</p>
        <BattleSection key={userId ?? 'guest'} userId={userId} player={player} chosen={{ ...chosen, perk, gadget }} />
        <FighterShop key={`${userId ?? 'guest'}-${selected.id}`} userId={userId} player={player} selected={selected} />
        <AbilityShop key={`${userId ?? 'guest'}-${selected.id}`} userId={userId} player={player} selected={selected} perk={perk} gadget={gadget} onPerk={setPerk} onGadget={setGadget} />
        {checking ? <p role="status" className="panel-hint">Checking your account…</p> : !userId ? <SignInPanel /> : loading ? <p role="status" className="panel-hint">Loading your coins…</p> : player ? <PlayerPanel userId={userId} player={player} /> : <p role="alert" className="form-error">{error instanceof Error ? 'We couldn’t load your coins. Please refresh the page.' : 'We couldn’t load your coins.'}</p>}
        <section className="arena-panel" aria-label="Brawlers">
          <h3><Swords size={18} /> All {brawlers.length} fighters</h3>
          <p className="panel-hint">Every fighter is free to try in practice. Buy your selected fighter with fighter points, or unlock one through star drops. Already-owned fighters stay yours; duplicate drops power them up (level {MAX_POWER} is the top).</p>
          <input className="text-field fighter-search" aria-label="Search fighters" placeholder="Find a fighter…" value={search.q ?? ''} onChange={event => { void navigate({ to: '.', search: ({ q: _q, ...previous }) => ({ ...previous, ...(event.target.value ? { q: event.target.value } : {}), page: 1 }), replace: true, resetScroll: false }); }} />
          <p className="panel-hint">{filtered.length} fighters · Page {page} of {pages}</p>
          <div className="brawler-grid">{visible.map(brawler => {
            const mine = owned.find(item => item.id === brawler.id);
            const stats = brawlerStats(brawler.id, mine?.power ?? 1);
            return <button key={brawler.id} type="button" className={`brawler-card ${brawler.rarity} ${chosen.id === brawler.id ? 'selected' : ''}`} aria-pressed={chosen.id === brawler.id} aria-label={`${brawler.name}, ${brawler.rarity}${mine ? `, power ${mine.power}, ${mine.trophies} trophies` : ', locked'}`} onClick={() => { setPicked(brawler.id); setPerk(0); setGadget(0); }}>
              <span className="brawler-face" aria-hidden="true"><BrawlerArt id={brawler.id} /></span>
              <strong>{brawler.name}</strong>
              <small>{brawler.rarity}{mine ? ` · power ${mine.power}` : ' · practice only'}</small>
              {!mine && <span>{fighterPrices[brawler.rarity].toLocaleString('en-US')} fighter points</span>}
              <span className="brawler-blurb">{brawler.blurb}</span>
              <span className="brawler-stats">Health {stats.hp} · Damage {stats.damage}</span>
              <span className="brawler-stats">{attackNames[brawler.attack]} · {superNames[brawler.super]}</span>
              {mine && <span className="brawler-trophies">{mine.trophies} trophies · {rankFor(mine.trophies).name}</span>}
            </button>;
          })}</div>
          {filtered.length === 0 && <p role="status">No fighters match that name.</p>}
          <div className="inline-form fighter-pagination"><button type="button" className="soft-button" disabled={page <= 1} onClick={() => { void navigate({ to: '.', search: previous => ({ ...previous, page: page - 1 }), resetScroll: false }); }}>Previous fighters</button><button type="button" className="soft-button" disabled={page >= pages} onClick={() => { void navigate({ to: '.', search: previous => ({ ...previous, page: page + 1 }), resetScroll: false }); }}>Next fighters</button></div>
        </section>
        <section className="arena-panel" aria-label="How to get fighter points">
          <h3><Star size={18} /> Fighter points</h3>
          <p className="panel-hint">A separate balance for buying fighters, saved to your account. Coins still buy gadgets, star powers and star drops. Shelly stays free.</p>
          <ul className="arena-list"><li><strong>+{DAILY_POINTS}</strong> once each day while signed in.</li><li><strong>+{PLAY_POINTS}</strong> alongside each game or watched-video coin award.</li><li><strong>+{WIN_POINTS}</strong> and one free star drop per practice or saved live win.</li></ul>
          <p className="panel-hint">Play and video points follow the existing coin-award checks and daily play limit. Practice wins and saved live wins give 50 points and one free drop. Existing live coin and trophy limits stay separate. Sign in before playing to save your prizes.</p>
        </section>
        <section className="arena-panel" aria-label="How to get coins">
          <h3><Coins size={18} /> How to get coins</h3>
          <ul className="arena-list">
            <li><strong>+{DAILY_REWARD}</strong> the first time you open Bored Club each day while signed in.</li>
            <li><strong>+{EARN_AMOUNT}</strong> for every 30 seconds you play a game here.</li>
            <li><strong>+{EARN_AMOUNT}</strong> for each video or Short you really watch.</li>
            <li><strong>+{WIN_REWARD}</strong> for winning a live battle.</li>
          </ul>
          <p className="panel-hint">Winning a live battle also gives the brawler you used <strong>{TROPHY_WIN} trophies</strong>; losing takes up to {TROPHY_LOSS} away. Your trophies across all brawlers decide your rank, from Rookie up to Legend.</p>
          <p className="panel-hint">Games, videos and battles can earn up to {DAILY_EARN_CAP} coins a day. The day resets at midnight UTC.</p>
        </section>
        <Leaderboard />
      </main>
      <SiteFooter />
    </div>
  );
}

function SignInPanel() {
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const signIn = async (provider: 'google' | 'lovable') => {
    setProblem(''); setBusy(true);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/arena` });
    setBusy(false);
    if (result.error) setProblem('Sign-in didn’t finish. Please try again.');
  };
  return <section className="arena-panel arena-signin" aria-label="Sign in">
    <h3><Gift size={18} /> Sign in to collect coins</h3>
    <p className="panel-hint">Your coins and brawlers are saved to your account, so they follow you to any phone or computer. Games, videos and chat still work without signing in.</p>
    <div className="signin-buttons">
      <Button type="button" className="google-button" disabled={busy} onClick={() => { void signIn('google'); }}>
        <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" /><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" /><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" /><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" /></svg>
        Continue with Google
      </Button>
    </div>
    {problem && <p role="alert" className="form-error">{problem}</p>}
  </section>;
}

function FighterShop({ userId, player, selected }: { userId: string | null; player: PlayerState | null; selected: Brawler }) {
  const queryClient = useQueryClient();
  const buy = useServerFn(purchaseFighter);
  const [message, setMessage] = useState('');
  const purchase = useMutation({ mutationFn: buy, onSuccess: result => { setMessage(result.message); if (result.ok) { queryClient.setQueryData(playerKey(userId), result.player); void queryClient.invalidateQueries({ queryKey: playerKey(userId) }); } } });
  const owned = selected.id === STARTER_BRAWLER || Boolean(player?.brawlers.some(item => item.id === selected.id));
  const cost = fighterPrices[selected.rarity];
  const balance = player?.fighterPoints ?? 0;
  return <section className="arena-panel" aria-label="Buy fighter">
    <h3>{selected.name} · Fighter</h3>
    <p><strong aria-label="Fighter points balance">{balance.toLocaleString('en-US')}</strong> fighter points</p>
    {owned ? <p className="panel-hint">Already unlocked · ready for live battles when signed in.</p> : <>
      <button type="button" className="dark-button" disabled={!userId || !player || balance < cost || purchase.isPending} onClick={() => { setMessage(''); purchase.mutate({ data: { brawler: selected.id } }); }}><Star size={16} /> {purchase.isPending ? 'Buying…' : `Buy ${selected.name} · ${cost.toLocaleString('en-US')} points`}</button>
      <p className="panel-hint">{!userId ? 'Sign in to earn points and buy fighters.' : balance < cost ? `You need ${(cost - balance).toLocaleString('en-US')} more fighter points.` : 'One-time unlock for your account. No coins are spent.'} Practice trials are still free.</p>
    </>}
    {message && <p role="status">{message}</p>}
    {purchase.error && <p role="alert" className="form-error">Could not buy this fighter. Please try again.</p>}
  </section>;
}

function AbilityShop({ userId, player, selected, perk, gadget, onPerk, onGadget }: { userId: string | null; player: PlayerState | null; selected: Brawler; perk: number; gadget: number; onPerk: (slot: number) => void; onGadget: (slot: number) => void }) {
  const queryClient = useQueryClient();
  const buy = useServerFn(purchaseAbility);
  const [message, setMessage] = useState('');
  const purchase = useMutation({ mutationFn: buy, onSuccess: result => { setMessage(result.message); if (result.ok) { queryClient.setQueryData(playerKey(userId), result.player); void queryClient.invalidateQueries({ queryKey: playerKey(userId) }); } } });
  const fighterOwned = Boolean(player?.brawlers.some(item => item.id === selected.id));
  const price = ABILITY_COST.toLocaleString('en-US');
  const options = (kind: 'perk' | 'gadget', items: string[], choice: number, choose: (slot: number) => void) => items.map((item, slot) => {
    const owned = ownsAbility(player?.abilities ?? [], selected.id, kind, slot);
    const title = abilityTitle(item);
    const label = kind === 'perk' ? 'star power' : 'gadget';
    return <div key={item} className="ability-shop-item">
      <button type="button" className="soft-button loadout-option" aria-pressed={choice === slot} onClick={() => choose(slot)}><strong>{title}</strong><span>{kind === 'perk' ? perkNames[perkKind(item)] : `${gadgetNames[gadgetKind(item)]} · 3 uses`}</span><span>{owned ? 'Owned · available in live fights' : 'Free trial in practice · locked in live fights'}</span></button>
      {!owned && <button type="button" className="dark-button ability-buy" aria-label={`Buy ${title} ${label} for ${price} coins`} disabled={!userId || !fighterOwned || !player || player.coins < ABILITY_COST || purchase.isPending} onClick={() => { setMessage(''); purchase.mutate({ data: { brawler: selected.id, kind, slot } }); }}><Coins size={16} /> Buy · {price} coins</button>}
    </div>;
  });
  return <section className="arena-panel fighter-loadout" aria-label="Fighter abilities">
    <h3>{selected.name} · Abilities</h3>
    <p className="panel-hint"><strong>{abilityTitle(selected.superDescription)}</strong> — Arena version: {superNames[selected.super]}. Your super stays free.</p>
    <p className="panel-hint">Each gadget and star power costs {price} coins once, for this fighter. Try every ability free in practice. Live fights use only your purchased choices.</p>
    <div className="loadout-columns"><div><h4>Choose a star power</h4>{options('perk', selected.starPowers, perk, onPerk)}</div><div><h4>Choose a gadget</h4>{options('gadget', selected.gadgets, gadget, onGadget)}</div></div>
    {!userId ? <p className="panel-hint">Sign in to buy abilities and keep them on your account.</p> : !fighterOwned ? <p className="panel-hint">Buy this fighter with points or unlock it through a star drop before buying abilities. Practice trials are still free.</p> : player && player.coins < ABILITY_COST ? <p className="panel-hint">You need {(ABILITY_COST - player.coins).toLocaleString('en-US')} more coins to buy an ability.</p> : null}
    {message && <p role="status">{message}</p>}
    {purchase.error && <p role="alert" className="form-error">Could not buy this ability. Please try again.</p>}
    <p className="panel-hint">These are simplified Arena versions, not exact copies of every spreadsheet effect. Stats are balanced for Bored Club.</p>
  </section>;
}

function PlayerPanel({ userId, player }: { userId: string; player: PlayerState }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(player.nickname);
  const [nameError, setNameError] = useState('');
  const [drop, setDrop] = useState('');
  const rename = useServerFn(setNickname);
  const pickAvatar = useServerFn(setProfilePicture);
  const savePhoto = useServerFn(setProfilePhoto);
  const open = useServerFn(openStarDrop);
  const store = (next: PlayerState) => { queryClient.setQueryData(playerKey(userId), next); void queryClient.invalidateQueries({ queryKey: ['leaderboard'] }); };
  const renameMutation = useMutation({ mutationFn: rename, onSuccess: next => { store(next); setNameError(''); } });
  const avatarMutation = useMutation({ mutationFn: pickAvatar, onSuccess: next => store(next) });
  const [photoError, setPhotoError] = useState('');
  const photoMutation = useMutation({ mutationFn: savePhoto, onSuccess: next => { store(next); setPhotoError(''); } });
  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(''); photoMutation.reset();
    const extension = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : null;
    if (!extension) { setPhotoError('Choose a JPG, PNG or WebP image.'); return; }
    if (file.size < 1 || file.size > PROFILE_PHOTO_MAX_BYTES) { setPhotoError('Choose a photo up to 5 MB.'); return; }
    const path = `${userId}/avatar-${crypto.randomUUID()}.${extension}`;
    try {
      const { error } = await supabase.storage.from(PROFILE_PHOTO_BUCKET).upload(path, file, { contentType: file.type, cacheControl: '3600' });
      if (error) { setPhotoError('Could not upload that photo. Please try again.'); return; }
      photoMutation.mutate({ data: { path } });
    } catch { setPhotoError('Could not upload that photo. Please try again.'); }
  };
  const dropMutation = useMutation({ mutationFn: open, onSuccess: result => { setDrop(result.message); if (result.ok) store(result.player); } });
  const signOut = async () => {
    await queryClient.cancelQueries({ queryKey: ['player'] });
    queryClient.removeQueries({ queryKey: ['player'] });
    await supabase.auth.signOut();
  };
  return <>
    <section className="arena-panel arena-wallet" aria-label="Your coins">
      <div className="wallet-identity">
        <AvatarArt id={player.avatar} photo={player.avatarPhotoUrl} size={56} className="wallet-avatar" />
        <div className="wallet-identity-text"><strong>{player.nickname}</strong><span className="panel-hint">{player.avatar || player.avatarPhotoUrl ? 'Your profile picture' : 'No profile picture yet — pick one below.'}</span></div>
      </div>
      <div className="wallet-stats">
        <p><Coins size={20} /> <strong aria-label="Coin balance">{player.coins}</strong> coins</p>
        <p><Star size={20} /> <strong>{player.fighterPoints.toLocaleString('en-US')}</strong> fighter points</p>
        <p><Trophy size={18} /> <span aria-label="Trophies and rank">{player.trophies} trophies · {rankFor(player.trophies).name}</span></p>
        <p>{player.wins} wins</p>
        <p className="panel-hint">{player.earnedToday} of {DAILY_EARN_CAP} coins earned from play today</p>
      </div>
      <form className="inline-form" onSubmit={event => {
        event.preventDefault();
        const parsed = nicknameInput.safeParse({ nickname: name });
        if (!parsed.success) { setNameError(parsed.error.issues[0]?.message ?? 'Please choose another nickname.'); return; }
        renameMutation.mutate({ data: parsed.data });
      }}>
        <input className="text-field" aria-label="Nickname" value={name} maxLength={16} onChange={event => setName(event.target.value)} />
        <button className="soft-button" disabled={renameMutation.isPending || name.trim() === player.nickname}>Save nickname</button>
        <button type="button" className="soft-button" onClick={() => { void signOut(); }}><LogOut size={15} /> Sign out</button>
      </form>
      <p className="panel-hint">Your nickname is shown on the leaderboard and to players you fight.</p>
      {(nameError || renameMutation.error) && <p role="alert" className="form-error">{nameError || 'Could not save that nickname. Please try again.'}</p>}
      <div className="avatar-picker">
        <p className="panel-hint"><strong>Profile picture</strong> — pick one. It shows next to your name on the leaderboard.</p>
        <div className="avatar-grid" role="group" aria-label="Profile picture">
          {AVATARS.map(item => <button key={item.id} type="button" className={`avatar-choice ${player.avatar === item.id ? 'selected' : ''}`} aria-pressed={player.avatar === item.id} aria-label={`${item.name} profile picture`} disabled={avatarMutation.isPending || photoMutation.isPending} onClick={() => { if (player.avatar !== item.id || player.avatarPhotoUrl) avatarMutation.mutate({ data: { avatar: item.id } }); }}><AvatarArt id={item.id} size={44} /></button>)}
        </div>
        <div className="avatar-upload">
          <label className="soft-button avatar-upload-button"><ImagePlus size={16} /> {photoMutation.isPending ? 'Saving photo…' : 'Upload a photo'}<input type="file" aria-label="Upload a profile photo" accept="image/jpeg,image/png,image/webp" disabled={avatarMutation.isPending || photoMutation.isPending} onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; void uploadPhoto(file); }} /></label>
          <p className="panel-hint">JPG, PNG or WebP, up to 5 MB. Choosing a cartoon replaces your photo.</p>
        </div>
        {(photoError || photoMutation.error) && <p role="alert" className="form-error">{photoError || 'Could not save your profile photo. Please try again.'}</p>}
        {avatarMutation.error && <p role="alert" className="form-error">Could not save your profile picture. Please try again.</p>}
      </div>
    </section>
    <section className="arena-panel" aria-label="Star drops">
      <h3><Star size={18} /> Star drops</h3>
      <p className="panel-hint">Win a practice or live match to earn a free star drop. Extra drops cost {STAR_DROP_COST} coins. Each holds either bonus coins or a fighter — rare, super rare, epic, mythic, legendary or ultra legendary.</p>
      <p><strong>{player.freeStarDrops}</strong> free star drops saved</p>
      <button className="dark-button" disabled={dropMutation.isPending || player.freeStarDrops < 1} onClick={() => { setDrop(''); dropMutation.mutate({ data: { free: true } }); }}><Gift size={17} /> Open a free star drop</button>
      <p className="panel-hint">Free drops spend no coins or fighter points.</p>
      <button className="dark-button" disabled={dropMutation.isPending || player.coins < STAR_DROP_COST} onClick={() => { setDrop(''); dropMutation.mutate({ data: { free: false } }); }}><Star size={17} /> {dropMutation.isPending ? 'Opening…' : `Open a star drop · ${STAR_DROP_COST} coins`}</button>
      {player.coins < STAR_DROP_COST && <p className="panel-hint">You need {STAR_DROP_COST - player.coins} more coins.</p>}
      {drop && <p role="status" className="star-drop-result">{drop}</p>}
      {dropMutation.error && <p role="alert" className="form-error">Could not open the star drop. Please try again.</p>}
    </section>
  </>;
}

type Fight = { mode: 'practice'; me: Fighter; rival: Fighter; round: number; event: EventId; seed: string; rewardId: string | null } | { mode: 'live'; view: BattleView & { rival: Fighter } };
const resultText: Record<BattleResult, string> = { win: 'You won!', lose: 'You lost this one.', draw: 'It’s a draw.', left: 'Your rival left the battle.' };
function BattleSection({ userId, player, chosen }: { userId: string | null; player: PlayerState | null; chosen: { id: string; power: number; perk: number; gadget: number } }) {
  const queryClient = useQueryClient();
  const [eventId, setEventId] = useState<EventId>('duel');
  const [fight, setFight] = useState<Fight | null>(null);
  const [waitingId, setWaitingId] = useState<string | null>(null);
  const [result, setResult] = useState<{ outcome: BattleResult; live: boolean } | null>(null);
  const join = useServerFn(joinBattle);
  const cancel = useServerFn(cancelBattle);
  const lose = useServerFn(loseBattle);
  const poll = useServerFn(getBattle);
  const begin = useServerFn(startPractice);
  const complete = useServerFn(completePractice);
  const finishedRef = useRef(false);
  const practiceReward = useMutation({ mutationFn: complete, onSuccess: saved => { queryClient.setQueryData(playerKey(userId), saved.player); void queryClient.invalidateQueries({ queryKey: playerKey(userId) }); } });
  const liveResult = useQuery({ queryKey: ['battle-result', userId, fight?.mode === 'live' ? fight.view.id : null], queryFn: () => poll({ data: { id: fight?.mode === 'live' ? fight.view.id : '' } }), enabled: Boolean(userId && fight?.mode === 'live' && result), refetchInterval: query => query.state.data?.status === 'done' ? false : 1000, staleTime: 0, retry: false });
  useEffect(() => { if (liveResult.data?.status === 'done') { void queryClient.invalidateQueries({ queryKey: playerKey(userId) }); void queryClient.invalidateQueries({ queryKey: ['leaderboard'] }); } }, [liveResult.data?.status, queryClient, userId]);
  const start = (view: BattleView) => {
    if (view.status === 'active' && view.rival) { setWaitingId(null); setResult(null); finishedRef.current = false; setFight({ mode: 'live', view: { ...view, rival: view.rival } }); }
    else if (view.status === 'waiting') setWaitingId(view.id);
    else setWaitingId(null);
  };
  const joinMutation = useMutation({ mutationFn: join, onSuccess: start });
  const { mutate: cancelWaiting } = useMutation({ mutationFn: cancel });
  const loseMutation = useMutation({ mutationFn: lose });
  const waiting = useQuery({ queryKey: ['battle', waitingId], queryFn: () => poll({ data: { id: waitingId ?? '' } }), enabled: Boolean(waitingId), refetchInterval: 1500, staleTime: 0, gcTime: 0, retry: false });
  useEffect(() => { if (waitingId && waiting.data && waiting.data.id === waitingId && waiting.data.status !== 'waiting') start(waiting.data); if (waitingId && waiting.data === null) setWaitingId(null); }, [waitingId, waiting.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const waitingRef = useRef<string | null>(null);
  waitingRef.current = waitingId;
  const stopLooking = () => { if (waitingId) cancelWaiting({ data: { id: waitingId } }); setWaitingId(null); };
  useEffect(() => () => { if (waitingRef.current) cancelWaiting({ data: { id: waitingRef.current } }); }, [cancelWaiting]);
  const transportKey = fight ? (fight.mode === 'live' ? fight.view.id : `practice-${fight.round}`) : null;
  const fightEvent = findEvent(fight ? (fight.mode === 'live' ? fight.view.event : fight.event) : eventId);
  const fightMap = useMemo(() => mapForBattle(fightEvent.id, fight ? (fight.mode === 'live' ? fight.view.id : fight.seed) : ''), [transportKey, fightEvent.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const transport = useMemo(() => !fight ? null : fight.mode === 'live' ? createLiveTransport(fight.view.id) : createBotTransport(fight.rival, fight.me, fightMap, fightEvent), [transportKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { transport?.close(); }, [transport]);
  const finished = (outcome: BattleResult) => {
    if (!fight || finishedRef.current) return;
    finishedRef.current = true;
    const live = fight.mode === 'live';
    if (live && outcome === 'lose') loseMutation.mutate({ data: { id: fight.view.id } });
    if (fight.mode === 'practice' && fight.rewardId && userId) practiceReward.mutate({ data: { id: fight.rewardId, outcome } });
    setResult({ outcome, live });
  };
  const name = player?.nickname ?? 'You';
  const launchPractice = (rewardId: string | null) => {
    const rivalBrawler = brawlers[Math.floor(Math.random() * brawlers.length)] ?? brawlers[0]!;
    finishedRef.current = false; practiceReward.reset(); setResult(null); setWaitingId(null);
    setFight(previous => ({ mode: 'practice', me: { brawler: chosen.id, power: chosen.power, name, perk: chosen.perk, gadget: chosen.gadget }, rival: { brawler: rivalBrawler.id, power: chosen.power, name: `${rivalBrawler.name} bot` }, round: (previous?.mode === 'practice' ? previous.round : 0) + 1, event: eventId, seed: String(Math.random()), rewardId }));
  };
  const practiceStart = useMutation({ mutationFn: begin, onSuccess: saved => launchPractice(saved.id) });
  const practice = () => { if (userId) practiceStart.mutate({}); else launchPractice(null); };
  const leave = () => { setFight(null); setResult(null); };
  const picked = findBrawler(chosen.id);
  const liveLoadout = battleLoadout(player?.abilities ?? [], chosen.id, chosen.perk, chosen.gadget, false);
  return <section className="arena-panel arcade-panel" aria-label="Battle">
    <h3><Swords size={18} /> Battle</h3>
    {!fight && <>
      <div className="arcade-lobby">
        <div className="arcade-fighter">
          <span className="arcade-power">POWER {chosen.power}</span>
          <BrawlerArt id={chosen.id} />
          <strong>{picked?.name ?? brawlers[0]?.name}</strong>
          <span>{picked ? attackNames[picked.attack] : 'Straight shot'}</span>
        </div>
        <div className="arcade-event-picker">
          <p className="eyebrow">CHOOSE YOUR EVENT</p>
          <div className="event-grid" role="group" aria-label="Event">{arenaEvents.map(item => <button key={item.id} type="button" className={`event-card event-${item.id}`} aria-pressed={eventId === item.id} disabled={Boolean(waitingId)} onClick={() => setEventId(item.id)}><span className="event-emblem" aria-hidden="true">{item.id === 'duel' ? <Swords size={26} /> : item.id === 'storm' ? <Star size={26} /> : <Crosshair size={26} />}</span><strong>{item.name}</strong><span>{item.blurb}</span></button>)}</div>
        </div>
      </div>
      <div className="inline-form arena-actions">
        {userId && player && <button className="dark-button" disabled={joinMutation.isPending || Boolean(waitingId) || !player.brawlers.some(item => item.id === chosen.id)} onClick={() => joinMutation.mutate({ data: { brawler: chosen.id, event: eventId, ...liveLoadout } })}><Swords size={17} /> Find a live battle</button>}
        <button className="dark-button arcade-play" disabled={Boolean(waitingId) || practiceStart.isPending || Boolean(userId && !player)} onClick={practice}><Swords size={22} /> Practice against a bot</button>
      </div>
      {!userId && <p className="panel-hint">Sign in above to fight real players and win coins and trophies. Practice is free. Sign in before a match to save 50 fighter points and a free star drop when you win.</p>}
      {userId && (liveLoadout.perk === -1 || liveLoadout.gadget === -1) && <p className="panel-hint">Unpurchased choices are left out of live fights. You can still fight without them or try them free in practice.</p>}
      {waitingId && <div className="arena-waiting"><p role="status">Looking for another player in {findEvent(eventId).name}…</p><p className="panel-hint">Live battles need someone else looking at the same time — ask a friend to open the Arena, pick the same event and press “Find a live battle” too.</p><button className="soft-button" onClick={stopLooking}>Stop looking</button></div>}
      {practiceStart.error && <p role="alert" className="form-error">{practiceStart.error.message}</p>}
      {joinMutation.error && <p role="alert" className="form-error">{joinMutation.error.message}</p>}
    </>}
    {fight && transport && <>
      <p className="panel-hint">{fight.mode === 'live' ? `Live battle against ${fight.view.rival.name}` : 'Practice round — win 50 points and a free star drop when signed in'} · <span data-testid="battle-setting">{fightEvent.name} on {fightMap.name}</span></p>
      {!result && <BattleArena key={transportKey} me={fight.mode === 'live' ? fight.view.me : fight.me} rival={fight.mode === 'live' ? fight.view.rival : fight.rival} side={fight.mode === 'live' ? fight.view.side : 'a'} transport={transport} live={fight.mode === 'live'} map={fightMap} event={fightEvent} onEnd={finished} />}
      {result && <div className="battle-result" role="status"><h4>{result.live && liveResult.data?.status === 'done' ? resultText[liveResult.data.winner === 'me' ? 'win' : liveResult.data.winner === 'rival' ? 'lose' : 'draw'] : resultText[result.outcome]}</h4>
        <p className="panel-hint">{result.live ? liveResult.data?.status === 'done' ? liveResult.data.winner === 'me' ? `Saved: +${liveResult.data.fighterPointsAwarded} fighter points and ${liveResult.data.starDropsAwarded} free star drop. +${liveResult.data.reward} coins and ${liveResult.data.trophies} trophies.` : 'Result saved. No win rewards this time.' : result.outcome === 'win' ? 'Waiting for your rival’s game to confirm the win. Your points and free star drop will be saved when it does.' : 'No win rewards this time.' : result.outcome === 'win' ? !userId ? 'Sign in before playing to save win rewards. No account rewards were saved for this guest match.' : practiceReward.data?.awarded ? `Saved: +${WIN_POINTS} fighter points and 1 free star drop. No coins or points spent.` : practiceReward.isPending ? 'Saving your 50 fighter points and free star drop…' : practiceReward.error ? 'Your reward could not be saved. Try again below.' : 'No reward saved for this match.' : 'No win rewards this time. Practice does not change your trophies.'}</p>
        {result.outcome === 'win' && userId && <p className="panel-hint">Open your saved free drop in Star drops below.</p>}
        {practiceReward.error && fight.mode === 'practice' && fight.rewardId && <button className="soft-button" onClick={() => practiceReward.mutate({ data: { id: fight.rewardId!, outcome: result.outcome } })}>Retry saving reward</button>}
        {loseMutation.error && fight.mode === 'live' && <><p role="alert">Could not save the defeat. Retry so your rival receives their win rewards.</p><button className="soft-button" disabled={loseMutation.isPending} onClick={() => loseMutation.mutate({ data: { id: fight.view.id } })}>Retry saving battle</button></>}
        {liveResult.error && <button className="soft-button" onClick={() => { void liveResult.refetch(); }}>Check saved result</button>}
      </div>}
      <div className="inline-form arena-actions">{result && fight.mode === 'practice' && <button className="dark-button" disabled={practiceStart.isPending || practiceReward.isPending} onClick={practice}>Practice again</button>}<button className="soft-button" onClick={leave}>{result ? 'Back to the Arena' : 'Leave battle'}</button></div>
    </>}
  </section>;
}

function Leaderboard() {
  const [by, setBy] = useState<'coins' | 'trophies'>('coins');
  const { data } = useSuspenseQuery(leaderboardQueryOptions(by));
  return <section className="arena-panel" aria-label="Leaderboard">
    <h3><Trophy size={18} /> Leaderboard</h3>
    <div className="board-tabs" role="group" aria-label="Rank players by">
      <button type="button" className="soft-button" aria-pressed={by === 'coins'} onClick={() => setBy('coins')}>Most coins</button>
      <button type="button" className="soft-button" aria-pressed={by === 'trophies'} onClick={() => setBy('trophies')}>Most trophies</button>
    </div>
    <p className="panel-hint">{by === 'coins' ? 'The top 20 players by coins collected so far. Spending coins on star drops doesn’t lower your place.' : 'The top 20 players by trophies won in live battles.'}</p>
    {data.error && <p role="alert" className="form-error">{data.error}</p>}
    {!data.error && data.rows.length === 0 && <p role="status" className="panel-hint">Nobody is on the board yet. Sign in and be the first!</p>}
    {data.rows.length > 0 && <ol className="leaderboard">{data.rows.map((row, index) => <li key={`${index}-${row.nickname}`}><span className="leader-rank">{index + 1}</span><AvatarArt id={row.avatar} photo={row.avatarPhotoUrl} size={30} className="leader-avatar" /><span className="leader-name">{row.nickname}</span><span className="leader-wins">{by === 'coins' ? `${row.trophies} trophies` : `${rankFor(row.trophies).name} · ${row.wins} wins`}</span><strong>{by === 'coins' ? `${row.coins} coins` : `${row.trophies} trophies`}</strong></li>)}</ol>}
  </section>;
}
