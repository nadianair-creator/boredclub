import { z } from 'zod';
import { brawlers } from './brawl';

type TinyGame = 'spark' | 'order' | 'pairs';
type Challenge = { kind: string; question: string; choices: string[]; message: string; answer?: number; game?: TinyGame; videoId?: string; videoTitle?: string };
export const challenges: Challenge[] = [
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


export const favoriteInput = z.object({ fighters: z.array(z.string().refine(id => brawlers.some(f => f.id === id))).max(3).transform(ids => [...new Set(ids)]) });
export const choiceInput = z.object({ index: z.number().int().min(0).max(challenges.length - 1), choice: z.number().int().min(0).max(5).nullable() }).refine(value => value.choice === null || Boolean(challenges[value.index]?.choices[value.choice]), 'Unknown choice');
export type StarterChoice = z.infer<typeof choiceInput>;
export const suggestionInput = z.object({ current: z.number().int().min(0).max(challenges.length - 1) });
export const suggestionSchema = z.object({ index: z.number().int().min(0).max(challenges.length - 1), reason: z.string().min(1).max(240) });
export function starterHistory(value: unknown): StarterChoice[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-30).flatMap(item => { const parsed = choiceInput.safeParse(item); return parsed.success ? [parsed.data] : []; });
}
export function suggestionCandidates(current: number) { return challenges.flatMap((challenge, index) => index === current ? [] : [{ index, kind: challenge.kind, question: challenge.question }]); }
export function validateSuggestion(value: unknown, current: number) { const result = suggestionSchema.parse(value); if (result.index === current) throw new Error('Repeated pick'); return result; }
