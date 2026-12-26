import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useHydrated } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { authUserQueryOptions } from '@/lib/arena-queries';
import { brawlers } from '@/lib/brawl';
import { getStarterPreferences, saveStarterFavorites, recordStarterChoice, suggestStarter } from '@/lib/starter.functions';
import type { StarterChoice } from '@/lib/starter';
import { GoogleSignInButton } from './google-sign-in';

export function PersonalStarter({ current, choiceEvent, onPick }: { current: number; choiceEvent: StarterChoice | null; onPick: (index: number) => void }) {
  const hydrated = useHydrated();
  const { data: userId } = useQuery(authUserQueryOptions(hydrated));
  const read = useServerFn(getStarterPreferences);
  const save = useServerFn(saveStarterFavorites);
  const record = useServerFn(recordStarterChoice);
  const suggest = useServerFn(suggestStarter);
  const client = useQueryClient();
  const key = ['starter-preferences', userId] as const;
  const preferences = useQuery({ queryKey: key, queryFn: () => read(), enabled: Boolean(userId), retry: false, staleTime: 60_000 });
  const [draft, setDraft] = useState<string[] | null>(null);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const favorites = draft ?? preferences.data?.favorites ?? [];
  const purchase = useMutation({ mutationFn: save, onSuccess: () => { setNotice('Favorite fighters saved.'); void client.invalidateQueries({ queryKey: key }); } });
  const history = useMutation({ mutationFn: record, onSuccess: () => { void client.invalidateQueries({ queryKey: key }); } });
  const ai = useMutation({ mutationFn: suggest, retry: false, onSuccess: result => { if (result.suggestion) onPick(result.suggestion.index); } });
  const recorded = useRef<StarterChoice | null>(null);
  useEffect(() => { if (!userId || !choiceEvent || recorded.current === choiceEvent) return; recorded.current = choiceEvent; history.mutate({ data: choiceEvent }); }, [userId, choiceEvent]);
  if (!hydrated) return null;
  return <div className="personal-starter" aria-label="Personal starter suggestion">
    <details><summary>Your personal pick · AI</summary>
      {!userId ? <><p>Sign in to save favorite fighters and starter choices for personal suggestions. Everything else still works without signing in.</p><GoogleSignInButton returnPath="/" /></> : <>
        <p>Choose up to three favorite fighters. Your last 30 starter choices help keep suggestions fresh.</p>
        <label>Find a favorite fighter<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search fighters" /></label>
        <div className="starter-favorites">{brawlers.filter(f => favorites.includes(f.id) || (search.length > 0 && f.name.toLowerCase().includes(search.toLowerCase()))).slice(0, 12).map(f => <label key={f.id}><input type="checkbox" checked={favorites.includes(f.id)} disabled={!favorites.includes(f.id) && favorites.length >= 3} onChange={() => { setNotice(''); setDraft(favorites.includes(f.id) ? favorites.filter(id => id !== f.id) : [...favorites, f.id]); }} />{f.name}</label>)}</div>
        <button className="dark-button opening-enter" disabled={purchase.isPending || preferences.isPending || ai.isPending} onClick={() => purchase.mutate({ data: { fighters: favorites } })}>Save favorite fighters</button>
        <p>{favorites.length} / 3 favorites · {preferences.data?.choices.length ?? 0} past choices</p>
        <p>When you ask, AI Gateway uses your saved fighter preferences and starter choices—not your name or account details.</p>
        <button className="dark-button opening-enter" disabled={ai.isPending || purchase.isPending || history.isPending || preferences.isPending || draft !== null && JSON.stringify(draft) !== JSON.stringify(preferences.data?.favorites ?? [])} onClick={() => ai.mutate({ data: { current } })}>{ai.isPending ? 'Finding your personal pick…' : 'Suggest something for me'}</button>
        {ai.isPending && <p role="status">Choosing a fresh activity. You can still use the starter below.</p>}
        {ai.data?.suggestion && <p role="status">AI pick: {ai.data.suggestion.reason}</p>}
        {notice && <p role="status">{notice}</p>}
        {(preferences.error || purchase.error || history.error || ai.error || ai.data?.error) && <p role="alert">{ai.data?.error ?? 'Could not update your personal pick. The usual starter still works.'}</p>}
      </>}
    </details>
  </div>;
}
