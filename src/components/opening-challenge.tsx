import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Gamepad2, Play, Sparkles, Shuffle, Zap } from 'lucide-react';

import { challenges, type StarterChoice } from '@/lib/starter';
import { PersonalStarter } from '@/components/personal-starter';
const openingPickKey = 'boredclub-opening-pick';

function MiniGame({ game, onComplete }: { game: 'order' | 'pairs'; onComplete: () => void }) {
  const [next, setNext] = useState(1);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('');
  const cards = ['🌙', '⭐', '⚡', '⭐', '⚡', '🌙'];
  if (game === 'order') return <>
    <p className="opening-game-score" role="status">{feedback || `Next number: ${next}`}</p>
    <div className="opening-game-grid" aria-label="Number order">{[3, 1, 5, 2, 4].map(number => <button key={number} className={`spark-tile${number < next ? ' active' : ''}`} aria-label={`Number ${number}`} disabled={number < next} onClick={() => {
      if (number !== next) { setFeedback(`Try ${next} next!`); return; }
      setFeedback('');
      if (number === 5) onComplete();
      else setNext(next + 1);
    }}>{number}</button>)}</div>
  </>;
  return <>
    <p className="opening-game-score" role="status">{matched.length / 2} / 3 pairs found{feedback && ` · ${feedback}`}</p>
    <div className="opening-game-grid" aria-label="Match the cards">{cards.map((symbol, tile) => <button key={tile} className={`spark-tile${matched.includes(tile) ? ' active' : ''}`} aria-label={`Card ${tile + 1}`} disabled={matched.includes(tile) || (flipped.length < 2 && flipped.includes(tile))} onClick={() => {
      const previous = flipped.length === 2 ? [] : flipped;
      const first = previous[0];
      setFlipped([...previous, tile]);
      setFeedback('');
      if (first === undefined) return;
      if (cards[first] === symbol) {
        const found = [...matched, first, tile];
        setMatched(found);
        setFlipped([]);
        if (found.length === cards.length) onComplete();
      } else setFeedback('No match. Pick another card to try again!');
    }}>{matched.includes(tile) || flipped.includes(tile) ? symbol : '?'}</button>)}</div>
  </>;
}

export function OpeningChallenge({ onEnter }: { onEnter: () => void }) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [complete, setComplete] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [hits, setHits] = useState(0);
  const [spark, setSpark] = useState(4);
  const [videoStarted, setVideoStarted] = useState(false);
  const [choiceEvent, setChoiceEvent] = useState<StarterChoice | null>(null);
  const seen = useRef(new Set<number>());
  const challenge = challenges[index] ?? challenges[0]!;
  useEffect(() => {
    let previous = -1;
    try {
      const stored = window.sessionStorage.getItem(openingPickKey);
      const saved = stored === null ? -1 : Number(stored);
      if (Number.isInteger(saved) && saved >= 0 && saved < challenges.length) previous = saved;
    } catch { /* storage can be unavailable; random picks still work */ }
    const candidates = challenges.flatMap((_, candidate) => candidate === previous ? [] : [candidate]);
    const first = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
    seen.current = new Set([first]);
    setIndex(first);
    setReady(true);
    try { window.sessionStorage.setItem(openingPickKey, String(first)); } catch { /* keep the pick in memory */ }
  }, []);
  const selectChallenge = (nextIndex: number) => {
    seen.current.add(nextIndex);
    setChoiceEvent({ index: nextIndex, choice: null });
    try { window.sessionStorage.setItem(openingPickKey, String(nextIndex)); } catch { /* keep the pick in memory */ }
    setIndex(nextIndex);
    setComplete(false);
    setWrong(false);
    setHits(0);
    setSpark(4);
    setVideoStarted(false);
  };
  const pickChallenge = (mode?: 'games' | 'videos' | 'questions') => {
    const candidates = challenges.flatMap((pick, candidate) => {
      const matches = mode === 'games' ? pick.game : mode === 'videos' ? pick.videoId : mode === 'questions' ? !pick.game && !pick.videoId : true;
      return matches ? [candidate] : [];
    });
    const different = candidates.filter(candidate => candidate !== index);
    const unseen = different.filter(candidate => !seen.current.has(candidate));
    const pool = unseen.length ? unseen : different.length ? different : candidates;
    if (!unseen.length) for (const candidate of candidates) seen.current.delete(candidate);
    selectChallenge(pool[Math.floor(Math.random() * pool.length)] ?? index);
  };
  const another = () => pickChallenge();
  return <main className="opening-screen" data-testid={ready ? 'opening-ready' : 'opening-loading'}>
    <section className="opening-content" aria-label="Opening challenge">
      <p className="opening-brand">Bored<span>Club.</span></p>
      <div className="opening-spark" aria-hidden="true"><Zap size={32} /></div>
      <p className="eyebrow">BEFORE YOU JUMP IN</p>
      <h1>A little challenge.<br /><span>Then, game on.</span></h1>
      <p className="opening-intro">Play a tiny game, watch a video, or try a fun question.</p>
      <div className="opening-modes" role="group" aria-label="Choose your opening activity">
        <button disabled={!ready} aria-pressed={Boolean(challenge.game)} onClick={() => pickChallenge('games')}><Gamepad2 size={18} /> Games</button>
        <button disabled={!ready} aria-pressed={Boolean(challenge.videoId)} onClick={() => pickChallenge('videos')}><Play size={18} /> Videos</button>
        <button disabled={!ready} aria-pressed={!challenge.game && !challenge.videoId} onClick={() => pickChallenge('questions')}><Sparkles size={18} /> Questions</button>
      </div>
      <PersonalStarter current={index} choiceEvent={choiceEvent} onPick={selectChallenge} />
      <div className="opening-question">
        <p className="opening-kind"><Sparkles size={15} /> {challenge.kind}</p>
        <h2>{ready ? challenge.question : 'Finding your challenge…'}</h2>
        {complete ? <>
          <p className="opening-result" role="status">{challenge.message}</p>
          <button className="dark-button opening-enter" onClick={onEnter}>Enter Bored Club <ArrowRight size={18} /></button>
        </> : challenge.game && challenge.game !== 'spark' ? <MiniGame key={challenge.game} game={challenge.game} onComplete={() => setComplete(true)} /> : challenge.game === 'spark' ? <>
          <p className="opening-game-score" role="status">{hits} / 5 sparks caught</p>
          <div className="opening-game-grid" aria-label="Catch the spark">{Array.from({ length: 9 }, (_, tile) => <button key={tile} className={tile === spark ? 'spark-tile active' : 'spark-tile'} aria-label={tile === spark ? 'Catch blue spark' : `Empty tile ${tile + 1}`} disabled={!ready || tile !== spark} onClick={() => {
            const nextHits = hits + 1;
            setHits(nextHits);
            if (nextHits === 5) setComplete(true);
            else setSpark(previous => (previous + 1 + Math.floor(Math.random() * 8)) % 9);
          }}>{tile === spark && <Zap size={28} />}</button>)}</div>
        </> : challenge.videoId ? <>
          {videoStarted ? <div className="opening-video"><iframe key={challenge.videoId} title={`Opening video: ${challenge.videoTitle}`} src={`https://www.youtube.com/embed/${challenge.videoId}?playsinline=1&rel=0`} allow="encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div> : <button className="dark-button opening-enter" disabled={!ready} onClick={() => setVideoStarted(true)}>Watch here <ArrowRight size={18} /></button>}
          <p className="opening-video-note">YouTube may ask you to sign in or block playback. You can always skip this pick.</p>
          <button className="dark-button opening-enter" onClick={onEnter}>I’m ready to explore <ArrowRight size={18} /></button>
        </> : <>
          <div className="opening-choices">{challenge.choices.map((choice, choiceIndex) => <button key={choice} disabled={!ready} onClick={() => {
            setChoiceEvent({ index, choice: choiceIndex });
            if (challenge.answer !== undefined && challenge.answer !== choiceIndex) { setWrong(true); return; }
            setComplete(true); setWrong(false);
          }}>{choice}<ArrowRight size={17} /></button>)}</div>
          {wrong && <p className="opening-feedback" role="status">Not quite—give it another go!</p>}
        </>}
      </div>
      <div className="opening-actions"><button onClick={another} disabled={!ready}><Shuffle size={15} /> Another challenge</button><button onClick={onEnter}>Skip and explore <ArrowRight size={15} /></button></div>
      <p className="opening-note">Just for fun. Signed-in choices help personalize your next pick.</p>
    </section>
  </main>;
}

export function OpeningChallengeGate({ children }: { children: ReactNode }) {
  const [entered, setEntered] = useState(false);
  return entered ? children : <OpeningChallenge onEnter={() => setEntered(true)} />;
}