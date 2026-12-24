import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ActivityPanel } from '@/components/activities';
import { activities } from '@/lib/activities';

afterEach(cleanup);
function openAdventure() {
  const activity = activities.find(item => item.id === 'challenge');
  if (!activity) throw new Error('Tiny Adventures is missing');
  render(<ActivityPanel activity={activity} />);
}
describe('Tiny Adventures', () => {
  it('requires a place and a nonempty observation before completing', () => {
    openAdventure();
    const finish = screen.getByRole('button', { name: 'Finish my adventure' });
    const words = screen.getByLabelText('2. Type exactly what you see');
    expect(finish).toBeDisabled();
    fireEvent.change(words, { target: { value: 'A red chair and a blue rug.' } });
    expect(finish).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Living room' }));
    fireEvent.change(words, { target: { value: '   ' } });
    expect(finish).toBeDisabled();
    fireEvent.change(words, { target: { value: 'A red chair\nand a blue rug.' } });
    fireEvent.click(finish);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(words).toHaveValue('A red chair\nand a blue rug.');
    expect(words).toBeDisabled();
  });
  it('allows a custom place and starts another adventure with empty fields', () => {
    openAdventure();
    fireEvent.click(screen.getByRole('button', { name: 'Somewhere else' }));
    const location = screen.getByLabelText('Where are you staying or looking around?');
    const words = screen.getByLabelText('2. Type exactly what you see');
    const finish = screen.getByRole('button', { name: 'Finish my adventure' });
    fireEvent.change(words, { target: { value: 'A big window.' } });
    fireEvent.change(location, { target: { value: '   ' } });
    expect(finish).toBeDisabled();
    fireEvent.change(location, { target: { value: 'Hotel room' } });
    expect(finish).toBeEnabled();
    fireEvent.click(finish);
    expect(location).toHaveValue('Hotel room');
    fireEvent.click(screen.getByRole('button', { name: 'Another adventure' }));
    expect(words).toHaveValue('');
    expect(words).toBeEnabled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Somewhere else' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Finish my adventure' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Somewhere else' }));
    expect(screen.getByLabelText('Where are you staying or looking around?')).toHaveValue('');
  });
});