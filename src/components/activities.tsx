import { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Check, Play, Pause } from 'lucide-react';
import { type Activity, type Mark, type Hand, isMatchingPair, shuffledCards, questions, isCorrectAnswer, ticTacToeWinner, computerMove, hands, rpsResult, scrambleWords, scrambleWord, isScrambleSolved, guessHint } from '@/lib/activities';

export function ActivityPanel({ activity }: { activity: Activity }) {
  switch (activity.id) {
    case 'memory': return <Memory />;
    case 'doodle': return <Doodle />;
    case 'rather': return <Rather />;
    case 'trivia': return <Trivia />;
    case 'breathe': return <Breathe />;
    case 'challenge': return <Challenge />;
    case 'tictactoe': return <TicTacToe />;
    case 'rps': return <RockPaperScissors />;
    case 'scramble': return <Scramble />;
    case 'guess': return <GuessNumber />;
    case 'reaction': return <Reaction />;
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
  const [customColor, setCustomColor] = useState('#8b5cf6');
  const [hexDraft, setHexDraft] = useState('#8b5cf6');
  return <><p className="panel-hint">Choose any color with the picker, or type its hex code. Tap squares to paint.</p><div className="palette">{palette.map(c => <button key={c} aria-label={`${c} brush`} aria-pressed={color === c} className={`swatch ${c}`} onClick={() => setColor(c)} />)}<button className="soft-button" onClick={() => setColor('blank')} aria-pressed={color === 'blank'}>Eraser</button></div><div className="doodle-colors"><label>Choose any color<input type="color" aria-label="Choose any color" value={customColor} onChange={e => { setCustomColor(e.target.value); setHexDraft(e.target.value); setColor(e.target.value); }} /></label><label>Hex color<input className="text-field" aria-label="Hex color" value={hexDraft} maxLength={7} placeholder="#8b5cf6" spellCheck={false} onChange={e => { const value = e.target.value; setHexDraft(value); if (/^#[0-9a-fA-F]{6}$/.test(value)) { setCustomColor(value); setColor(value); } }} /></label></div>{!/^#[0-9a-fA-F]{6}$/.test(hexDraft) && <p className="panel-hint">Use # followed by six letters or numbers, such as #12abef.</p>}<p className="panel-hint" role="status">{color === 'blank' ? 'Eraser selected' : `Brush: ${color}`}</p><div className="pixel-grid">{pixels.map((c,i) => <button key={i} aria-label={`Pixel ${i + 1}`} className={`pixel ${c.startsWith('#') ? '' : c}`} style={c.startsWith('#') ? { backgroundColor: c } : undefined} onClick={() => setPixels(old => old.map((p,j) => j === i ? color : p))} />)}</div><button className="soft-button" onClick={() => setPixels(Array(144).fill('blank'))}><RotateCcw size={16} /> Clear canvas</button></>;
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
const adventurePlaces = ['Living room', 'Bedroom', 'Kitchen', 'Garden or balcony', 'Somewhere else'];
function Challenge() {
  const [place, setPlace] = useState('');
  const [customPlace, setCustomPlace] = useState('');
  const [observation, setObservation] = useState('');
  const [done, setDone] = useState(false);
  const location = place === 'Somewhere else' ? customPlace.trim() : place;
  return <form className="adventure-form" onSubmit={e => { e.preventDefault(); if (location && observation.trim()) setDone(true); }}>
    <div className="challenge-note"><span>YOUR NEXT LITTLE ADVENTURE</span><h3>Look around. What do you see?</h3><p className="panel-hint">Choose a part of your house or wherever you’re staying. You can stay right where you are.</p></div>
    <fieldset className="adventure-places" disabled={done}><legend>1. Choose your place</legend><div className="adventure-place-grid">{adventurePlaces.map(option => <button key={option} type="button" className={`choice ${place === option ? 'selected' : ''}`} aria-pressed={place === option} onClick={() => setPlace(option)}>{option}{place === option && <Check size={16} />}</button>)}</div></fieldset>
    {place === 'Somewhere else' && <label className="adventure-field">Where are you staying or looking around?<input className="text-field" value={customPlace} onChange={e => setCustomPlace(e.target.value)} disabled={done} required placeholder="For example, a hotel room or a friend’s house" /></label>}
    <label className="adventure-field">2. Type exactly what you see<textarea className="text-field" rows={5} value={observation} onChange={e => setObservation(e.target.value)} disabled={done} required placeholder="Look at the objects, colours and little details around you…" aria-describedby="adventure-privacy" /></label>
    <p id="adventure-privacy" className="panel-hint">No right or wrong answers. Your words stay in this activity and aren’t sent to anyone. Don’t include your address or private details.</p>
    <button className="dark-button" type="submit" disabled={done || !location || !observation.trim()}><Check size={18} />{done ? 'Adventure complete!' : 'Finish my adventure'}</button>
    {done && <p role="status" className="panel-hint">Adventure complete! You noticed a little more of your world. ✨</p>}
    <button className="soft-button" type="button" onClick={() => { setPlace(''); setCustomPlace(''); setObservation(''); setDone(false); }}>Another adventure <ArrowRight size={16} /></button>
  </form>;
}

function TicTacToe() {
  const [board, setBoard] = useState<Mark[]>(Array(9).fill(null));
  const winner = ticTacToeWinner(board);
  const play = (i: number) => {
    if (board[i] || winner) return;
    const next = board.map((cell, j) => j === i ? 'X' as const : cell);
    const reply = ticTacToeWinner(next) ? null : computerMove(next);
    setBoard(reply === null ? next : next.map((cell, j) => j === reply ? 'O' as const : cell));
  };
  return <><p className="panel-hint" role="status">{winner === 'X' ? 'You win! The robot is sulking. 🎉' : winner === 'O' ? 'The robot wins this one. Rematch?' : winner === 'draw' ? 'A draw! Evenly matched.' : 'You are X. Tap a square.'}</p><div className="ttt-grid">{board.map((cell, i) => <button key={i} className="ttt-cell" aria-label={`Square ${i + 1}${cell ? `, ${cell}` : ''}`} disabled={Boolean(cell) || winner !== null} onClick={() => play(i)}>{cell}</button>)}</div><button className="soft-button" onClick={() => setBoard(Array(9).fill(null))}><RotateCcw size={16} /> New game</button></>;
}
const handEmoji: Record<Hand, string> = { rock: '✊', paper: '✋', scissors: '✌️' };
function RockPaperScissors() {
  const [round, setRound] = useState<{ player: Hand; computer: Hand } | null>(null);
  const [score, setScore] = useState({ you: 0, robot: 0 });
  const play = (player: Hand) => {
    const computer = hands[Math.floor(Math.random() * hands.length)] ?? 'rock';
    const result = rpsResult(player, computer);
    setRound({ player, computer });
    setScore(old => ({ you: old.you + (result === 'win' ? 1 : 0), robot: old.robot + (result === 'lose' ? 1 : 0) }));
  };
  const result = round ? rpsResult(round.player, round.computer) : null;
  return <><div className="activity-status"><span>You: {score.you}</span><span>Robot: {score.robot}</span></div><div className="rps-stage" aria-hidden="true"><span>{round ? handEmoji[round.player] : '❔'}</span><i>vs</i><span>{round ? handEmoji[round.computer] : '🤖'}</span></div><p className="panel-hint" role="status">{result === null ? 'Pick your move.' : result === 'win' ? `You win! ${round?.player} beats ${round?.computer}.` : result === 'lose' ? `Robot wins. ${round?.computer} beats ${round?.player}.` : 'Same move! Go again.'}</p><div className="rps-choices">{hands.map(hand => <button key={hand} className="choice" onClick={() => play(hand)}>{handEmoji[hand]} {hand}</button>)}</div></>;
}
function Scramble() {
  const [index, setIndex] = useState(0);
  const [mixed, setMixed] = useState('');
  const [guess, setGuess] = useState('');
  const [status, setStatus] = useState<'playing' | 'wrong' | 'solved'>('playing');
  const word = scrambleWords[index % scrambleWords.length] ?? 'banana';
  useEffect(() => { setMixed(scrambleWord(word)); }, [word]);
  return <><p className="panel-hint">Unscramble the letters to find the word.</p><div className="scramble-word" aria-label={`Scrambled letters: ${mixed.split('').join(' ')}`}>{mixed.toUpperCase()}</div><form className="inline-form" onSubmit={e => { e.preventDefault(); setStatus(isScrambleSolved(word, guess) ? 'solved' : 'wrong'); }}><input className="text-field" aria-label="Your answer" value={guess} onChange={e => { setGuess(e.target.value); if (status === 'wrong') setStatus('playing'); }} disabled={status === 'solved'} autoComplete="off" /><button className="dark-button" disabled={status === 'solved' || guess.trim() === ''}>Check</button></form><p role="status" className="panel-hint">{status === 'solved' ? `Yes! It was “${word}”. ✨` : status === 'wrong' ? 'Not quite. Try again!' : ' '}</p><button className="soft-button" onClick={() => { setIndex(index + 1); setGuess(''); setStatus('playing'); }}>{status === 'solved' ? 'Next word' : 'Skip this one'} <ArrowRight size={16} /></button></>;
}
function GuessNumber() {
  const [secret, setSecret] = useState<number | null>(null);
  const [guess, setGuess] = useState('');
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState<ReturnType<typeof guessHint> | null>(null);
  useEffect(() => { setSecret(Math.floor(Math.random() * 100) + 1); }, []);
  const reset = () => { setSecret(Math.floor(Math.random() * 100) + 1); setGuess(''); setTries(0); setHint(null); };
  return <><p className="panel-hint">I’m thinking of a number from 1 to 100.</p><div className="activity-status"><span>Guesses: {tries}</span></div><form className="inline-form" onSubmit={e => { e.preventDefault(); const value = Number(guess); if (secret === null || !Number.isInteger(value) || value < 1 || value > 100) return; setTries(old => old + 1); setHint(guessHint(secret, value)); }}><input className="text-field" aria-label="Your guess" type="number" min={1} max={100} value={guess} onChange={e => setGuess(e.target.value)} disabled={hint === 'correct'} /><button className="dark-button" disabled={hint === 'correct' || guess === ''}>Guess</button></form><p role="status" className="panel-hint">{hint === 'correct' ? `Got it in ${tries}! 🎯` : hint === 'higher' ? 'Go higher ↑' : hint === 'lower' ? 'Go lower ↓' : ' '}</p><button className="soft-button" onClick={reset}><RotateCcw size={16} /> New number</button></>;
}
function Reaction() {
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'go' | 'early' | 'done'>('idle');
  const [time, setTime] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const started = useRef(0);
  useEffect(() => { if (phase !== 'waiting') return; const timer = setTimeout(() => { started.current = performance.now(); setPhase('go'); }, 1500 + Math.random() * 2500); return () => clearTimeout(timer); }, [phase]);
  const tap = () => {
    if (phase === 'waiting') setPhase('early');
    else if (phase === 'go') { const ms = Math.round(performance.now() - started.current); setTime(ms); setBest(old => old === null ? ms : Math.min(old, ms)); setPhase('done'); }
    else setPhase('waiting');
  };
  return <><div className="activity-status"><span>Best: {best === null ? '—' : `${best} ms`}</span></div><button className={`reaction-pad ${phase}`} onClick={tap}>{phase === 'idle' ? 'Tap to start' : phase === 'waiting' ? 'Wait for green…' : phase === 'go' ? 'TAP!' : phase === 'early' ? 'Too soon! Tap to retry' : `${time} ms — tap to go again`}</button><p className="panel-hint">Tap the box as soon as it turns green.</p></>;
}
