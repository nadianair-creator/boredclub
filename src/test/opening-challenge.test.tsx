import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OpeningChallenge, OpeningChallengeGate } from '@/components/opening-challenge';

vi.mock('@/components/personal-starter', () => ({ PersonalStarter: () => null }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); window.sessionStorage.removeItem('boredclub-opening-pick'); });
describe('Opening challenge', () => {
  it('always offers games and videos even when the opening pick is a question', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<OpeningChallenge onEnter={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /^Games$/ }));
    expect(screen.getByRole('button', { name: 'Catch blue spark' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Catch blue spark' }));
    fireEvent.click(screen.getByRole('button', { name: /^Videos$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Watch here' }));
    expect(screen.getByTitle('Opening video: Me at the zoo')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Games$/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Next number: 1');
    expect(screen.queryByTitle('Opening video: Me at the zoo')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Questions$/ }));
    expect(screen.getByRole('button', { name: 'Saturn' })).toBeInTheDocument();
  });
  it('does not repeat the last challenge on a fresh opening', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const first = render(<OpeningChallenge onEnter={() => {}} />);
    const previous = screen.getByRole('heading', { level: 2 }).textContent;
    first.unmount();
    render(<OpeningChallenge onEnter={() => {}} />);
    expect(screen.getByRole('heading', { level: 2 }).textContent).not.toBe(previous);
    expect(window.sessionStorage.getItem('boredclub-opening-pick')).toBe('1');
  });
  it('shows a challenge before the website, and allows skipping it', () => {
    render(<OpeningChallengeGate><p>Main website</p></OpeningChallengeGate>);
    expect(screen.queryByText('Main website')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Skip and explore' }));
    expect(screen.getByText('Main website')).toBeInTheDocument();
  });
  it('accepts a fun-question choice before entering', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const enter = vi.fn();
    render(<OpeningChallenge onEnter={enter} />);
    fireEvent.click(screen.getByRole('button', { name: 'Never lose a match' }));
    expect(enter).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Enter Bored Club' }));
    expect(enter).toHaveBeenCalledOnce();
  });
  it('a quiz only completes with the correct answer', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<OpeningChallenge onEnter={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Another challenge' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mars' }));
    expect(screen.queryByRole('button', { name: 'Enter Bored Club' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Saturn' }));
    expect(screen.getByRole('button', { name: 'Enter Bored Club' })).toBeInTheDocument();
  });
  it('changes challenges and starts fresh on a new opening', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { unmount } = render(<OpeningChallengeGate><p>Main website</p></OpeningChallengeGate>);
    fireEvent.click(screen.getByRole('button', { name: 'Another challenge' }));
    expect(screen.getByRole('heading', { name: 'Which planet has the most famous rings?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Skip and explore' }));
    unmount();
    render(<OpeningChallengeGate><p>Main website</p></OpeningChallengeGate>);
    expect(screen.queryByText('Main website')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Opening challenge' })).toBeInTheDocument();
  });
  it('completes the tiny game only after five catches', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<OpeningChallenge onEnter={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /^Games$/ }));
    for (let hit = 0; hit < 4; hit++) fireEvent.click(screen.getByRole('button', { name: 'Catch blue spark' }));
    expect(screen.queryByRole('button', { name: 'Enter Bored Club' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Catch blue spark' }));
    expect(screen.getByRole('button', { name: 'Enter Bored Club' })).toBeInTheDocument();
  });
  it('loads a video only when requested and allows entering without watching', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const enter = vi.fn();
    render(<OpeningChallenge onEnter={enter} />);
    fireEvent.click(screen.getByRole('button', { name: /^Videos$/ }));
    expect(screen.queryByTitle('Opening video: Me at the zoo')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Watch here' }));
    expect(screen.getByTitle('Opening video: Me at the zoo')).toHaveAttribute('src', 'https://www.youtube.com/embed/jNQXAC9IVRw?playsinline=1&rel=0');
    fireEvent.click(screen.getByRole('button', { name: 'I’m ready to explore' }));
    expect(enter).toHaveBeenCalledOnce();
  });
  it('cycles through all 24 questions before repeating and never repeats the current question', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<OpeningChallenge onEnter={() => {}} />);
    const titles = new Set([screen.getByRole('heading', { level: 2 }).textContent]);
    for (let pick = 1; pick < 24; pick++) {
      fireEvent.click(screen.getByRole('button', { name: /^Questions$/ }));
      const title = screen.getByRole('heading', { level: 2 }).textContent;
      expect(titles.has(title)).toBe(false);
      titles.add(title);
      expect(screen.queryByRole('button', { name: 'Watch here' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Catch blue spark' })).not.toBeInTheDocument();
    }
    const previous = screen.getByRole('heading', { level: 2 }).textContent;
    fireEvent.click(screen.getByRole('button', { name: /^Questions$/ }));
    expect(screen.getByRole('heading', { level: 2 }).textContent).not.toBe(previous);
  });
  it('Another challenge visits every activity before repeating', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<OpeningChallenge onEnter={() => {}} />);
    const titles = new Set([screen.getByRole('heading', { level: 2 }).textContent]);
    for (let pick = 1; pick < 32; pick++) {
      fireEvent.click(screen.getByRole('button', { name: 'Another challenge' }));
      const title = screen.getByRole('heading', { level: 2 }).textContent;
      expect(titles.has(title)).toBe(false);
      titles.add(title);
    }
    const previous = screen.getByRole('heading', { level: 2 }).textContent;
    fireEvent.click(screen.getByRole('button', { name: 'Another challenge' }));
    expect(screen.getByRole('heading', { level: 2 }).textContent).not.toBe(previous);
  });
  it('offers three different games and resets each new game', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<OpeningChallenge onEnter={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /^Games$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Catch blue spark' }));
    fireEvent.click(screen.getByRole('button', { name: /^Games$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Number 3' }));
    expect(screen.getByRole('status')).toHaveTextContent('Try 1 next!');
    for (let number = 1; number <= 4; number++) fireEvent.click(screen.getByRole('button', { name: `Number ${number}` }));
    expect(screen.queryByRole('button', { name: 'Enter Bored Club' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Number 5' }));
    expect(screen.getByRole('button', { name: 'Enter Bored Club' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Games$/ }));
    expect(screen.getByRole('status')).toHaveTextContent('0 / 3 pairs found');
    fireEvent.click(screen.getByRole('button', { name: 'Card 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Card 2' }));
    expect(screen.getByRole('status')).toHaveTextContent('No match');
    for (const tile of [1, 6, 2, 4, 3]) fireEvent.click(screen.getByRole('button', { name: `Card ${tile}` }));
    expect(screen.queryByRole('button', { name: 'Enter Bored Club' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Card 5' }));
    expect(screen.getByRole('button', { name: 'Enter Bored Club' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Games$/ }));
    expect(screen.getByRole('status')).toHaveTextContent('0 / 5 sparks caught');
  });
  it('cycles five video picks without repeating and only embeds the requested pick', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<OpeningChallenge onEnter={() => {}} />);
    const picks = [
      ['Me at the zoo', 'jNQXAC9IVRw'], ['Keyboard Cat', 'J---aiyznGQ'],
      ['Big Buck Bunny', 'aqz-KE-bpKQ'], ['Costa Rica in 4K', 'LXb3EKWsInQ'],
      ['Bohemian Rhapsody, Muppet style', 'tgbNymZ7vqY'],
    ];
    for (const [title, id] of picks) {
      fireEvent.click(screen.getByRole('button', { name: /^Videos$/ }));
      expect(document.querySelector('iframe')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Watch here' }));
      expect(screen.getByTitle(`Opening video: ${title}`)).toHaveAttribute('src', `https://www.youtube.com/embed/${id}?playsinline=1&rel=0`);
      expect(document.querySelectorAll('iframe')).toHaveLength(1);
    }
    fireEvent.click(screen.getByRole('button', { name: /^Videos$/ }));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('A tiny trip to the zoo.');
  });
});