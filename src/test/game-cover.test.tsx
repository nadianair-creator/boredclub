import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GameCover } from '@/components/game-cover';

afterEach(cleanup);
describe('Game pictures recover from failed requests', () => {
  it('retries the cover, then loads the separate game icon without hiding it', () => {
    render(<GameCover id="drop-planets" title="Drop Planets" />);
    const image = () => screen.getByRole('img', { name: 'Drop Planets artwork' });
    fireEvent.error(image());
    expect(image()).toHaveAttribute('src', 'https://img.gamepix.com/games/drop-planets/cover/drop-planets.png?w=640');
    fireEvent.error(image());
    expect(image()).toHaveAttribute('src', 'https://img.gamepix.com/games/drop-planets/icon/drop-planets.png?w=320');
    fireEvent.load(image());
    expect(image()).toBeVisible();
  });
  it('stops after all three sources fail rather than looping forever', () => {
    render(<GameCover id="drop-planets" title="Drop Planets" />);
    for (let attempt = 0; attempt < 3; attempt++) fireEvent.error(screen.getByRole('img'));
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
  it('lets a visitor retry after all picture sources fail without opening the game', () => {
    render(<a href="/games?play=drop-planets"><GameCover id="drop-planets" title="Drop Planets" /></a>);
    for (let attempt = 0; attempt < 3; attempt++) fireEvent.error(screen.getByRole('img'));
    const retry = screen.getByRole('button', { name: 'Retry Drop Planets picture' });
    expect(fireEvent.click(retry)).toBe(false);
    expect(screen.getByRole('img')).toHaveAttribute('src', 'https://img.gamepix.com/games/drop-planets/cover/drop-planets.png?w=320');
    fireEvent.load(screen.getByRole('img'));
    expect(screen.getByRole('img')).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});