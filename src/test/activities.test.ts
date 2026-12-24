import { describe, expect, it } from 'vitest';
import { isCorrectAnswer, isMatchingPair, shuffledCards, ticTacToeWinner, computerMove, rpsResult, isScrambleSolved, scrambleWord, guessHint, type Mark } from '@/lib/activities';
import { parseYouTubeId, searchVideos, youtubeSearchUrl, videos } from '@/lib/videos';
import { isRoomCode, newRoomCode, normalizeRoomCode, messageInput } from '@/lib/chat';
describe('Memory rules', () => {
  it('matches two distinct cards only when their symbols agree', () => {
    expect(isMatchingPair(['🍒', '🍋', '🍒'], 0, 2)).toBe(true);
    expect(isMatchingPair(['🍒', '🍋', '🍒'], 0, 1)).toBe(false);
    expect(isMatchingPair(['🍒'], 0, 0)).toBe(false);
    expect(isMatchingPair([], 0, 1)).toBe(false);
  });
  it('deals six pairs across twelve cards', () => {
    const cards = shuffledCards();
    expect(cards).toHaveLength(12);
    expect(new Set(cards).size).toBe(6);
    for (const symbol of new Set(cards)) expect(cards.filter(card => card === symbol)).toHaveLength(2);
  });
});
describe('Trivia scoring', () => {
  it('awards a point only for the correct answer', () => {
    expect(isCorrectAnswer(0,0)).toBe(true);
    expect(isCorrectAnswer(0,1)).toBe(false);
    expect(isCorrectAnswer(1,1)).toBe(true);
    expect(isCorrectAnswer(2,2)).toBe(true);
    expect(isCorrectAnswer(3,1)).toBe(true);
    expect(isCorrectAnswer(4,0)).toBe(true);
    expect(isCorrectAnswer(20,0)).toBe(false);
  });
});

const X = 'X' as const, O = 'O' as const, _ = null;
describe('Tic-tac-toe rules', () => {
  it('finds a winner, a draw, or a game still going', () => {
    expect(ticTacToeWinner([X,X,X, O,O,_, _,_,_])).toBe('X');
    expect(ticTacToeWinner([O,X,X, X,O,_, _,_,O])).toBe('O');
    expect(ticTacToeWinner([X,O,X, X,O,O, O,X,X])).toBe('draw');
    expect(ticTacToeWinner(Array<Mark>(9).fill(null))).toBeNull();
  });
  it('robot takes a win first, then blocks, then takes the centre', () => {
    expect(computerMove([O,O,_, X,X,_, _,_,_])).toBe(2);
    expect(computerMove([X,X,_, O,_,_, _,_,_])).toBe(2);
    expect(computerMove([X,_,_, _,_,_, _,_,_])).toBe(4);
    expect(computerMove([X,O,X, X,O,O, O,X,X])).toBeNull();
  });
});
describe('Rock, paper, scissors', () => {
  it('rock beats scissors, scissors beats paper, paper beats rock', () => {
    expect(rpsResult('rock','scissors')).toBe('win');
    expect(rpsResult('scissors','paper')).toBe('win');
    expect(rpsResult('paper','rock')).toBe('win');
    expect(rpsResult('rock','paper')).toBe('lose');
    expect(rpsResult('paper','paper')).toBe('draw');
  });
});
describe('Word scramble and number guessing', () => {
  it('accepts the right word in any case and keeps the same letters when scrambling', () => {
    expect(isScrambleSolved('rocket',' Rocket ')).toBe(true);
    expect(isScrambleSolved('rocket','rocked')).toBe(false);
    const mixed = scrambleWord('rocket');
    expect(mixed).not.toBe('rocket');
    expect(mixed.split('').sort().join('')).toBe('cekort');
  });
  it('points the guesser the right way', () => {
    expect(guessHint(50,20)).toBe('higher');
    expect(guessHint(50,80)).toBe('lower');
    expect(guessHint(50,50)).toBe('correct');
  });
});
describe('YouTube links', () => {
  it('finds starter videos by title, creator, and category without pasted links', () => {
    expect(searchVideos('  KEYBOARD cat ')).toEqual([videos[1]]);
    expect(searchVideos('Blender')).toEqual([videos[0]]);
    expect(searchVideos('music')).toHaveLength(3);
    expect(searchVideos('a video not in the starter picks')).toEqual([]);
    expect(searchVideos('  ')).toHaveLength(videos.length);
  });
  it('sends the exact typed search as an encoded YouTube query', () => {
    const url = new URL(youtubeSearchUrl(' cats & dogs? '));
    expect(url.origin).toBe('https://www.youtube.com');
    expect(url.pathname).toBe('/results');
    expect(url.searchParams.get('search_query')).toBe('cats & dogs?');
  });
  it('reads the video from common link shapes and rejects other sites', () => {
    expect(parseYouTubeId('https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=10s')).toBe('aqz-KE-bpKQ');
    expect(parseYouTubeId('https://youtu.be/aqz-KE-bpKQ?si=abc')).toBe('aqz-KE-bpKQ');
    expect(parseYouTubeId('youtube.com/shorts/aqz-KE-bpKQ')).toBe('aqz-KE-bpKQ');
    expect(parseYouTubeId('https://example.com/watch?v=aqz-KE-bpKQ')).toBeNull();
    expect(parseYouTubeId('hello there')).toBeNull();
  });
});
describe('Chat rooms', () => {
  it('makes 8-character room codes and tidies typed ones', () => {
    const code = newRoomCode(new Uint8Array([0,1,2,3,250,251,252,253]));
    expect(isRoomCode(code)).toBe(true);
    expect(normalizeRoomCode('abcd-2345 ')).toBe('ABCD2345');
    expect(isRoomCode('ABCD2345')).toBe(true);
    expect(isRoomCode('ABC')).toBe(false);
    expect(isRoomCode('ABCDO0I1')).toBe(false);
  });
  it('refuses empty or oversized messages and bad rooms', () => {
    expect(messageInput.safeParse({ room: 'ABCD2345', name: 'Nadia', body: ' hi ' }).success).toBe(true);
    expect(messageInput.safeParse({ room: 'ABCD2345', name: 'Nadia', body: '   ' }).success).toBe(false);
    expect(messageInput.safeParse({ room: 'ABCD2345', name: 'Nadia', body: 'x'.repeat(501) }).success).toBe(false);
    expect(messageInput.safeParse({ room: 'nope', name: 'Nadia', body: 'hi' }).success).toBe(false);
  });
});
