import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Gamepad2, Play, Sparkles, Shuffle, Zap } from 'lucide-react';

type TinyGame = 'spark' | 'order' | 'pairs';
type Challenge = { kind: string; question: string; choices: string[]; message: string; answer?: number; game?: TinyGame; videoId?: string; videoTitle?: string };
const openingPickKey = 'boredclub-opening-pick';
const challenges: Challenge[] = [
  { kind: 'PICK ONE', question: 'You get one gaming superpower. Which one?', choices: ['Never lose a match', 'Enter any game world', 'Play with anyone, anywhere'], message: 'Excellent choice. Let’s put that energy to work.' },
  { kind: 'QUICK QUIZ', question: 'Which planet has the most famous rings?', choices: ['Mars', 'Saturn', 'Venus'], answer: 1, message: 'Saturn! Those rings are made mostly of ice and rock.' },
  { kind: 'TINY CHALLENGE', question: 'Look around. Can you spot something blue?', choices: ['Found it!', 'Found something purple instead'], message: 'Challenge complete. Your next adventure is waiting.' },
  { kind: 'PICK ONE', question: 'Where would you spend an afternoon?', choices: ['Inside a giant arcade', 'Exploring a secret island', 'Making something nobody has seen'], message: 'That sounds like your kind of adventure.' },
  { kind: 'QUICK QUIZ', question: 'How many sides does a hexagon have?', choices: ['Five', 'Six', 'Eight'], answer: 1, message: 'Six sides. You’re warmed up and ready to go.' },
  { kind: 'TINY CHALLENGE', question: 'Make up a name for your imaginary game.', choices: ['Neon Cat Quest', 'The Floor Is Blue', 'I made up my own!'], message: 'Sounds like a future favorite. Game on.' },
  { kind: 'TINY GAME', question: 'Catch the blue spark five times.', choices: [], game: 'spark', message: 'Five sparks caught. Nice moves!' },
  { kind: 'VIDEO BREAK', question: 'A tiny trip to the zoo.', choices: [], videoId: 'jNQXAC9IVRw', videoTitle: 'Me at the zoo', message: 'Ready for your next adventure?' },
  { kind: 'PICK ONE', question: 'Your sidekick is an animal. Who joins you?', choices: ['A dragon with tiny wings', 'A detective penguin', 'A cat that controls lightning'], message: 'Your new duo is ready for an adventure.' },
  { kind: 'QUICK QUIZ', question: 'Which animal has three hearts?', choices: ['Octopus', 'Tiger', 'Koala'], answer: 0, message: 'An octopus has three hearts. That’s a lot of love!' },
  { kind: 'PICK ONE', question: 'Which strange power would you choose?', choices: ['Talk to plants', 'Pause time for ten seconds', 'Turn any floor into a trampoline'], message: 'Now imagine the first thing you’d do with it.' },
  { kind: 'TINY CHALLENGE', question: 'Invent a victory pose for your next win.', choices: ['Superhero stance!', 'Tiny happy dance!', 'My own secret pose!'], message: 'Keep that pose ready for your next victory.' },
  { kind: 'QUICK QUIZ', question: 'What is the largest planet in our solar system?', choices: ['Earth', 'Jupiter', 'Mercury'], answer: 1, message: 'Jupiter! More than 1,300 Earths could fit inside it.' },
  { kind: 'PICK ONE', question: 'You discover a secret door. Where does it lead?', choices: ['A floating city', 'An underwater arcade', 'A library of magic spells'], message: 'A secret adventure is officially on the menu.' },
  { kind: 'QUICK QUIZ', question: 'Which fruit has its seeds on the outside?', choices: ['Banana', 'Mango', 'Strawberry'], answer: 2, message: 'Strawberry! Tiny seeds, big surprise.' },
  { kind: 'TINY CHALLENGE', question: 'Can you find something shaped like a circle?', choices: ['Found one nearby', 'I drew one in the air'], message: 'Round one complete. Nice spotting!' },
  { kind: 'PICK ONE', question: 'Design a ridiculous racing vehicle.', choices: ['A rocket-powered bathtub', 'A giant roller skate', 'A flying pizza slice'], message: 'That race would definitely not be boring.' },
  { kind: 'QUICK QUIZ', question: 'How many legs does a spider have?', choices: ['Six', 'Eight', 'Ten'], answer: 1, message: 'Eight legs! Plenty for a victory dance.' },
  { kind: 'PICK ONE', question: 'What would your dream game level be made of?', choices: ['Glowing crystals', 'Bouncy clouds', 'Chocolate mountains'], message: 'Your dream level sounds worth exploring.' },
  { kind: 'TINY CHALLENGE', question: 'Think of three things that start with B.', choices: ['Got all three!', 'Bears, bananas, bubbles!'], message: 'Brain warm-up complete. Boredom, beware!' },
  { kind: 'QUICK QUIZ', question: 'What do bees collect to make honey?', choices: ['Nectar', 'Sand', 'Dew'], answer: 0, message: 'Nectar from flowers. Sweet teamwork!' },
  { kind: 'PICK ONE', question: 'Which treasure would you keep?', choices: ['A map that changes every day', 'A never-empty snack bag', 'Shoes that let you double-jump'], message: 'A treasure like that deserves an adventure.' },
  { kind: 'QUICK QUIZ', question: 'Which of these is a mammal?', choices: ['Shark', 'Dolphin', 'Octopus'], answer: 1, message: 'Dolphin! It breathes air, just like you.' },
  { kind: 'TINY CHALLENGE', question: 'Make up a silly name for a new planet.', choices: ['Wobbletopia', 'Planet Pickle', 'I invented a better one!'], message: 'Your planet is officially ready for imaginary visitors.' },
  { kind: 'PICK ONE', question: 'You can shrink one thing to pocket size. What is it?', choices: ['My whole bedroom', 'A friendly dinosaur', 'A roller coaster'], message: 'Small enough for a pocket. Big enough for fun.' },
  { kind: 'QUICK QUIZ', question: 'Which colour do blue and yellow paint make?', choices: ['Purple', 'Orange', 'Green'], answer: 2, message: 'Green! You’re ready to create something colourful.' },
  { kind: 'TINY GAME', question: 'Tap the numbers from 1 to 5 in order.', choices: [], game: 'order', message: 'Five in a row. You’re on a roll!' },
  { kind: 'TINY GAME', question: 'Flip the cards and find three matching pairs.', choices: [], game: 'pairs', message: 'All three pairs found. Great memory!' },
  { kind: 'VIDEO BREAK', question: 'Meet a cat with musical talent.', choices: [], videoId: 'J---aiyznGQ', videoTitle: 'Keyboard Cat', message: 'Ready for your next adventure?' },
  { kind: 'VIDEO BREAK', question: 'Take a cartoon break with Big Buck Bunny.', choices: [], videoId: 'aqz-KE-bpKQ', videoTitle: 'Big Buck Bunny', message: 'Ready for your next adventure?' },
  { kind: 'VIDEO BREAK', question: 'Explore the colours of Costa Rica.', choices: [], videoId: 'LXb3EKWsInQ', videoTitle: 'Costa Rica in 4K', message: 'Ready for your next adventure?' },
  { kind: 'VIDEO BREAK', question: 'Let the Muppets take over the music.', choices: [], videoId: 'tgbNymZ7vqY', videoTitle: 'Bohemian Rhapsody, Muppet style', message: 'Ready for your next adventure?' },
];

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