export const activities = [
  { id: 'memory', title: 'Memory match', description: 'Little cards. Big brain energy.', category: 'Play', time: '2–5 min', tone: 'lavender', label: 'FAN FAVORITE', art: 'cards' },
  { id: 'doodle', title: 'Doodle studio', description: 'Make something. Anything. A potato?', category: 'Create', time: 'As long as you like', tone: 'peach', label: 'NO RULES HERE', art: 'doodle' },
  { id: 'rather', title: 'Would you rather?', description: 'Two choices. One very tough decision.', category: 'Explore', time: '1–3 min', tone: 'mint', label: 'LET’S GET WEIRD', art: 'choices' },
  { id: 'trivia', title: 'Quick-fire trivia', description: 'A tiny quiz for your curious side.', category: 'Play', time: '2–4 min', tone: 'yellow', label: 'BRAIN SNACK', art: 'trivia' },
  { id: 'breathe', title: 'Take a breather', description: 'Less scrolling. More exhaling.', category: 'Chill', time: '1 min', tone: 'blue', label: 'YOUR LITTLE RESET', art: 'breathe' },
  { id: 'challenge', title: 'Tiny adventures', description: 'Pick a place. Describe what you see.', category: 'Explore', time: '5–10 min', tone: 'pink', label: 'OFF-SCREEN MAGIC', art: 'challenge' },
  { id: 'tictactoe', title: 'Tic-tac-toe', description: 'You versus a slightly smug robot.', category: 'Play', time: '1–2 min', tone: 'blue', label: 'CLASSIC', art: '⭕' },
  { id: 'rps', title: 'Rock, paper, scissors', description: 'Best of forever. No take-backs.', category: 'Play', time: '1 min', tone: 'peach', label: 'QUICK ONE', art: '✌️' },
  { id: 'scramble', title: 'Word scramble', description: 'Untangle the letters. Feel clever.', category: 'Play', time: '2–4 min', tone: 'mint', label: 'WORD NERDS', art: '🔤' },
  { id: 'guess', title: 'Guess the number', description: 'I’m thinking of a number. Are you?', category: 'Play', time: '1–3 min', tone: 'pink', label: 'MIND READER', art: '🔢' },
  { id: 'reaction', title: 'Lightning reflexes', description: 'Tap the moment it turns green.', category: 'Play', time: '30 sec', tone: 'yellow', label: 'HOW FAST?', art: '⚡' },
] as const;
export type Activity = (typeof activities)[number];
export const questions = [
  { question: 'Which animal has three hearts?', answers: ['Octopus', 'Dolphin', 'Penguin'], correct: 0 },
  { question: 'What is the largest planet in our solar system?', answers: ['Saturn', 'Jupiter', 'Neptune'], correct: 1 },
  { question: 'Which fruit has its seeds on the outside?', answers: ['Kiwi', 'Banana', 'Strawberry'], correct: 2 },
  { question: 'How many sides does a hexagon have?', answers: ['Five', 'Six', 'Eight'], correct: 1 },
  { question: 'What do bees collect from flowers to make honey?', answers: ['Nectar', 'Dew', 'Seeds'], correct: 0 },
];
export function isCorrectAnswer(question: number, answer: number) { return questions[question]?.correct === answer; }
export function isMatchingPair(cards: string[], first: number, second: number) { return first !== second && cards[first] !== undefined && cards[first] === cards[second]; }
export function shuffledCards() { return ['🍒', '🍋', '🍇', '🥝', '🍊', '🍓'].flatMap(x => [x, x]).map(value => ({ value, order: Math.random() })).sort((a,b) => a.order-b.order).map(x => x.value); }

export type Mark = 'X' | 'O' | null;
const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]] as const;
/** Returns the winning mark, 'draw' when the board is full, or null while the game is still going. */
export function ticTacToeWinner(board: Mark[]): 'X' | 'O' | 'draw' | null {
  for (const [a, b, c] of lines) { const mark = board[a]; if (mark && mark === board[b] && mark === board[c]) return mark; }
  return board.length === 9 && board.every(cell => cell !== null && cell !== undefined) ? 'draw' : null;
}
function finishingMove(board: Mark[], mark: 'X' | 'O') {
  for (const line of lines) { const empty = line.filter(i => !board[i]); const mine = line.filter(i => board[i] === mark); const spot = empty[0]; if (mine.length === 2 && empty.length === 1 && spot !== undefined) return spot; }
  return null;
}
/** The robot plays O: win if it can, otherwise block, otherwise centre, corners, then anything. */
export function computerMove(board: Mark[]): number | null {
  return finishingMove(board, 'O') ?? finishingMove(board, 'X') ?? [4, 0, 2, 6, 8, 1, 3, 5, 7].find(i => !board[i]) ?? null;
}
export const hands = ['rock', 'paper', 'scissors'] as const;
export type Hand = (typeof hands)[number];
const beats: Record<Hand, Hand> = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
export function rpsResult(player: Hand, computer: Hand): 'win' | 'lose' | 'draw' { return player === computer ? 'draw' : beats[player] === computer ? 'win' : 'lose'; }
export const scrambleWords = ['banana', 'rocket', 'puzzle', 'giraffe', 'pancake', 'thunder', 'wizard', 'popcorn', 'dolphin', 'cactus'];
export function scrambleWord(word: string) {
  for (let attempt = 0; attempt < 20; attempt++) { const mixed = word.split('').map(letter => ({ letter, order: Math.random() })).sort((a, b) => a.order - b.order).map(x => x.letter).join(''); if (mixed !== word) return mixed; }
  return word.split('').reverse().join('');
}
export function isScrambleSolved(word: string, guess: string) { return guess.trim().toLowerCase() === word.toLowerCase(); }
export function guessHint(secret: number, guess: number): 'higher' | 'lower' | 'correct' { return guess === secret ? 'correct' : guess < secret ? 'higher' : 'lower'; }
