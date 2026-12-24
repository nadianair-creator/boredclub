export const activities = [
  { id: 'memory', title: 'Memory match', description: 'Little cards. Big brain energy.', category: 'Play', time: '2–5 min', tone: 'lavender', label: 'FAN FAVORITE', art: 'cards' },
  { id: 'doodle', title: 'Doodle studio', description: 'Make something. Anything. A potato?', category: 'Create', time: 'As long as you like', tone: 'peach', label: 'NO RULES HERE', art: 'doodle' },
  { id: 'rather', title: 'Would you rather?', description: 'Two choices. One very tough decision.', category: 'Explore', time: '1–3 min', tone: 'mint', label: 'LET’S GET WEIRD', art: 'choices' },
  { id: 'trivia', title: 'Quick-fire trivia', description: 'A tiny quiz for your curious side.', category: 'Play', time: '2–4 min', tone: 'yellow', label: 'BRAIN SNACK', art: 'trivia' },
  { id: 'breathe', title: 'Take a breather', description: 'Less scrolling. More exhaling.', category: 'Chill', time: '1 min', tone: 'blue', label: 'YOUR LITTLE RESET', art: 'breathe' },
  { id: 'challenge', title: 'Tiny adventures', description: 'Small challenges. Unexpected fun.', category: 'Explore', time: '5–10 min', tone: 'pink', label: 'OFF-SCREEN MAGIC', art: 'challenge' },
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
