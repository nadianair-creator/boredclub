import { useEffect, useState } from 'react';
import { ArrowRight, RotateCcw, Check, Play, Pause } from 'lucide-react';
import { type Activity, isMatchingPair, shuffledCards, questions, isCorrectAnswer } from '@/lib/activities';

export function ActivityPanel({ activity }: { activity: Activity }) {
  switch (activity.id) {
    case 'memory': return <Memory />;
    case 'doodle': return <Doodle />;
    case 'rather': return <Rather />;
    case 'trivia': return <Trivia />;
    case 'breathe': return <Breathe />;
    case 'challenge': return <Challenge />;
  }
}
function Memory() {
  const [cards, setCards] = useState(shuffledCards);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const first = flipped[0], second = flipped[1];
  useEffect(() => {
    if (first === undefined || second === undefined) return;
    const timer = setTimeout(() => {
      if (isMatchingPair(cards, first, second)) setMatched(old => [...old, first, second]);
      setFlipped([]);
    }, 750);
    return () => clearTimeout(timer);
  }, [first, second, cards]);
  return <><div className="activity-status"><span>Pairs: {matched.length / 2} / 6</span><span>Moves: {moves}</span></div><div className="memory-grid">{cards.map((card, i) => <button key={i} aria-label={`Card ${i + 1}${matched.includes(i) ? ', matched' : ''}`} className={`memory-card ${flipped.includes(i) || matched.includes(i) ? 'revealed' : ''}`} disabled={matched.includes(i) || flipped.includes(i) || flipped.length === 2} onClick={() => { setFlipped(old => [...old, i]); if (flipped.length === 1) setMoves(old => old + 1); }}>{flipped.includes(i) || matched.includes(i) ? card : '✦'}</button>)}</div>{matched.length === 12 && <p role="status" className="result">All matched! Your brain deserves a high five. ✋</p>}<button className="soft-button" onClick={() => { setCards(shuffledCards()); setFlipped([]); setMatched([]); setMoves(0); }}><RotateCcw size={16} /> New game</button></>;
}
const palette = ['ink', 'lavender', 'peach', 'mint', 'yellow', 'pink'] as const;
function Doodle() {
  const [pixels, setPixels] = useState<string[]>(Array(144).fill('blank'));
  const [color, setColor] = useState('ink');
  return <><p className="panel-hint">Tap the squares to make a little pixel masterpiece.</p><div className="palette">{palette.map(c => <button key={c} aria-label={`${c} brush`} aria-pressed={color === c} className={`swatch ${c}`} onClick={() => setColor(c)} />)}<button className="soft-button" onClick={() => setColor('blank')} aria-pressed={color === 'blank'}>Eraser</button></div><div className="pixel-grid">{pixels.map((c,i) => <button key={i} aria-label={`Pixel ${i + 1}`} className={`pixel ${c}`} onClick={() => setPixels(old => old.map((p,j) => j === i ? color : p))} />)}</div><button className="soft-button" onClick={() => setPixels(Array(144).fill('blank'))}><RotateCcw size={16} /> Clear canvas</button></>;
}
const dilemmas = [ ['Talk to animals', 'Speak every language'], ['Live in a treehouse', 'Live on a houseboat'], ['Explore the deep ocean', 'Explore outer space'], ['Always have the perfect playlist', 'Always have the perfect snack'], ['Be able to fly', 'Be able to teleport'] ];
function Rather() {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  return <><p className="question-heading">Would you rather…</p><div className="choices">{(dilemmas[index] ?? []).map((text,i) => <button key={text} className={`choice ${choice === i ? 'selected' : ''}`} onClick={() => setChoice(i)}>{text}{choice === i && <Check size={20} />}</button>)}</div><p className="panel-hint" role="status">{choice === null ? 'No wrong answers. Just interesting ones.' : 'Excellent choice. A little more you, discovered.'}</p><button className="dark-button" onClick={() => { setIndex((index + 1) % dilemmas.length); setChoice(null); }}>Next dilemma <ArrowRight size={17} /></button></>;
}
function Trivia() {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const question = questions[index];
  if (!question) return <div className="quiz-finish"><span>🏆</span><h3>You got {score} out of {questions.length}!</h3><p>A little wiser. A lot less bored.</p><button className="dark-button" onClick={() => { setIndex(0); setAnswer(null); setScore(0); }}>Play again <RotateCcw size={16} /></button></div>;
  return <><div className="activity-status"><span>Question {index + 1} / {questions.length}</span><span>{score} points</span></div><h3 className="question-heading">{question.question}</h3><div className="quiz-answers">{question.answers.map((text,i) => <button key={text} className={`choice ${answer !== null && question.correct === i ? 'selected' : ''}`} disabled={answer !== null} onClick={() => { setAnswer(i); if (isCorrectAnswer(index, i)) setScore(old => old+1); }}>{text}{answer !== null && question.correct === i && <Check size={18} />}</button>)}</div>{answer !== null && <><p role="status">{isCorrectAnswer(index, answer) ? 'You nailed it! ✨' : `Good guess! The answer is ${question.answers[question.correct]}.`}</p><button className="dark-button" onClick={() => { setIndex(old => old+1); setAnswer(null); }}>{index === questions.length-1 ? 'See results' : 'Next question'} <ArrowRight size={17} /></button></>}</>;
}
function Breathe() {
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => { if (!running) return; const timer = setInterval(() => setSeconds(old => { if (old >= 59) { setRunning(false); return 60; } return old+1; }), 1000); return () => clearInterval(timer); }, [running]);
  const phase = seconds % 12 < 4 ? 'Breathe in' : seconds % 12 < 8 ? 'Hold gently' : 'Breathe out';
  return <div className="breathing-panel"><div className={`breathing-orb ${running ? 'is-breathing' : ''}`}><span>{seconds === 60 ? 'Nicely done' : running ? phase : 'Find your calm'}</span></div><p className="panel-hint">{seconds === 60 ? 'One small minute, just for you.' : `${60-seconds} seconds of a little peace. Breathe comfortably.`}</p><button className="dark-button" onClick={() => { if (seconds === 60) setSeconds(0); setRunning(!running); }}>{running ? <Pause size={17} /> : <Play size={17} />}{running ? 'Pause' : seconds === 60 ? 'Start again' : 'Start breathing'}</button></div>;
}
const challenges = ['Find five things around you that are the same color. Bonus points for yellow.', 'Make up a 30-second dance to your favorite song. No audience needed.', 'Draw a creature using your non-dominant hand. Give it a ridiculous name.', 'Build the tallest tower you can from things on your desk.', 'Invent a new sandwich and give it a name worthy of a restaurant.', 'Look out the window and make up a story about the first thing you see.'];
function Challenge() {
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  return <><div className="challenge-note"><span>YOUR MISSION, SHOULD YOU ACCEPT IT</span><h3>{challenges[index]}</h3></div><button className="dark-button" onClick={() => setDone(true)} disabled={done}><Check size={18}/>{done ? 'Adventure complete!' : 'I did it!'}</button>{done && <p role="status">Look at you, making your own fun. ✨</p>}<button className="soft-button" onClick={() => { setIndex((index+1)%challenges.length); setDone(false); }}>Another adventure <ArrowRight size={16} /></button></>;
}
