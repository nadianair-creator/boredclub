import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Gamepad2, Play, Sparkles, Shuffle, Zap } from 'lucide-react';

type Challenge = { kind: string; question: string; choices: string[]; message: string; answer?: number; game?: boolean; videoId?: string };
const challenges: Challenge[] = [
  { kind: 'PICK ONE', question: 'You get one gaming superpower. Which one?', choices: ['Never lose a match', 'Enter any game world', 'Play with anyone, anywhere'], message: 'Excellent choice. Let’s put that energy to work.' },
  { kind: 'QUICK QUIZ', question: 'Which planet has the most famous rings?', choices: ['Mars', 'Saturn', 'Venus'], answer: 1, message: 'Saturn! Those rings are made mostly of ice and rock.' },
  { kind: 'TINY CHALLENGE', question: 'Look around. Can you spot something blue?', choices: ['Found it!', 'Found something purple instead'], message: 'Challenge complete. Your next adventure is waiting.' },
  { kind: 'PICK ONE', question: 'Where would you spend an afternoon?', choices: ['Inside a giant arcade', 'Exploring a secret island', 'Making something nobody has seen'], message: 'That sounds like your kind of adventure.' },
  { kind: 'QUICK QUIZ', question: 'How many sides does a hexagon have?', choices: ['Five', 'Six', 'Eight'], answer: 1, message: 'Six sides. You’re warmed up and ready to go.' },
  { kind: 'TINY CHALLENGE', question: 'Make up a name for your imaginary game.', choices: ['Neon Cat Quest', 'The Floor Is Blue', 'I made up my own!'], message: 'Sounds like a future favorite. Game on.' },
  { kind: 'TINY GAME', question: 'Catch the blue spark five times.', choices: [], game: true, message: 'Five sparks caught. Nice moves!' },
  { kind: 'VIDEO BREAK', question: 'A tiny trip to the zoo.', choices: [], videoId: 'jNQXAC9IVRw', message: 'Ready for your next adventure?' },
];

export function OpeningChallenge({ onEnter }: { onEnter: () => void }) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [complete, setComplete] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [hits, setHits] = useState(0);
  const [spark, setSpark] = useState(4);
  const [videoStarted, setVideoStarted] = useState(false);
  const challenge = challenges[index] ?? challenges[0]!;
  useEffect(() => { setIndex(Math.floor(Math.random() * challenges.length)); setReady(true); }, []);
  const selectChallenge = (nextIndex: number) => {
    setIndex(nextIndex);
    setComplete(false);
    setWrong(false);
    setHits(0);
    setSpark(4);
    setVideoStarted(false);
  };
  const another = () => selectChallenge((index + 1 + Math.floor(Math.random() * (challenges.length - 1))) % challenges.length);
  return <main className="opening-screen" data-testid={ready ? 'opening-ready' : 'opening-loading'}>
    <section className="opening-content" aria-label="Opening challenge">
      <p className="opening-brand">Bored<span>Club.</span></p>
      <div className="opening-spark" aria-hidden="true"><Zap size={32} /></div>
      <p className="eyebrow">BEFORE YOU JUMP IN</p>
      <h1>A little challenge.<br /><span>Then, game on.</span></h1>
      <p className="opening-intro">Play a tiny game, watch a video, or try a fun question.</p>
      <div className="opening-modes" role="group" aria-label="Choose your opening activity">
        <button disabled={!ready} aria-pressed={Boolean(challenge.game)} onClick={() => selectChallenge(challenges.findIndex(pick => pick.game))}><Gamepad2 size={18} /> Games</button>
        <button disabled={!ready} aria-pressed={Boolean(challenge.videoId)} onClick={() => selectChallenge(challenges.findIndex(pick => pick.videoId))}><Play size={18} /> Videos</button>
        <button disabled={!ready} aria-pressed={!challenge.game && !challenge.videoId} onClick={() => selectChallenge(Math.floor(Math.random() * 6))}><Sparkles size={18} /> Questions</button>
      </div>
      <div className="opening-question">
        <p className="opening-kind"><Sparkles size={15} /> {challenge.kind}</p>
        <h2>{challenge.question}</h2>
        {complete ? <>
          <p className="opening-result" role="status">{challenge.message}</p>
          <button className="dark-button opening-enter" onClick={onEnter}>Enter Bored Club <ArrowRight size={18} /></button>
        </> : challenge.game ? <>
          <p className="opening-game-score" role="status">{hits} / 5 sparks caught</p>
          <div className="opening-game-grid" aria-label="Catch the spark">{Array.from({ length: 9 }, (_, tile) => <button key={tile} className={tile === spark ? 'spark-tile active' : 'spark-tile'} aria-label={tile === spark ? 'Catch blue spark' : `Empty tile ${tile + 1}`} disabled={!ready || tile !== spark} onClick={() => {
            const nextHits = hits + 1;
            setHits(nextHits);
            if (nextHits === 5) setComplete(true);
            else setSpark(previous => (previous + 1 + Math.floor(Math.random() * 8)) % 9);
          }}>{tile === spark && <Zap size={28} />}</button>)}</div>
        </> : challenge.videoId ? <>
          {videoStarted ? <div className="opening-video"><iframe title="Opening video: Me at the zoo" src={`https://www.youtube.com/embed/${challenge.videoId}?playsinline=1&rel=0`} allow="encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div> : <button className="dark-button opening-enter" disabled={!ready} onClick={() => setVideoStarted(true)}>Watch here <ArrowRight size={18} /></button>}
          <p className="opening-video-note">YouTube may ask you to sign in or block playback. You can always skip this pick.</p>
          <button className="dark-button opening-enter" onClick={onEnter}>I’m ready to explore <ArrowRight size={18} /></button>
        </> : <>
          <div className="opening-choices">{challenge.choices.map((choice, choiceIndex) => <button key={choice} disabled={!ready} onClick={() => {
            if (challenge.answer !== undefined && challenge.answer !== choiceIndex) { setWrong(true); return; }
            setComplete(true); setWrong(false);
          }}>{choice}<ArrowRight size={17} /></button>)}</div>
          {wrong && <p className="opening-feedback" role="status">Not quite—give it another go!</p>}
        </>}
      </div>
      <div className="opening-actions"><button onClick={another} disabled={!ready}><Shuffle size={15} /> Another challenge</button><button onClick={onEnter}>Skip and explore <ArrowRight size={15} /></button></div>
      <p className="opening-note">Just for fun. Your answers aren’t saved.</p>
    </section>
  </main>;
}

export function OpeningChallengeGate({ children }: { children: ReactNode }) {
  const [entered, setEntered] = useState(false);
  return entered ? children : <OpeningChallenge onEnter={() => setEntered(true)} />;
}