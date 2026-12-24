import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ActivityPanel } from '@/components/activities';
import { activities } from '@/lib/activities';
afterEach(cleanup);
function openDoodle() {
  const activity = activities.find(item => item.id === 'doodle');
  if (!activity) throw new Error('Doodle Studio is missing');
  render(<ActivityPanel activity={activity} />);
}
describe('Doodle custom colors', () => {
  it('paints with an arbitrary chosen color and keeps the eraser working', () => {
    openDoodle();
    fireEvent.change(screen.getByLabelText('Choose any color'), { target: { value: '#12abef' } });
    fireEvent.click(screen.getByRole('button', { name: 'Pixel 1' }));
    expect(screen.getByRole('button', { name: 'Pixel 1' })).toHaveStyle({ backgroundColor: '#12abef' });
    fireEvent.click(screen.getByRole('button', { name: 'Eraser' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pixel 1' }));
    expect(screen.getByRole('button', { name: 'Pixel 1' }).style.backgroundColor).toBe('');
  });
  it('accepts exact hex colors without treating an incomplete value as paint', () => {
    openDoodle();
    const input = screen.getByLabelText('Hex color');
    fireEvent.change(input, { target: { value: '#ff0000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Pixel 2' }));
    expect(screen.getByRole('button', { name: 'Pixel 2' })).toHaveStyle({ backgroundColor: '#ff0000' });
    fireEvent.change(input, { target: { value: '#zz' } });
    fireEvent.click(screen.getByRole('button', { name: 'Pixel 3' }));
    expect(screen.getByRole('button', { name: 'Pixel 3' })).toHaveStyle({ backgroundColor: '#ff0000' });
    fireEvent.click(screen.getByRole('button', { name: 'Clear canvas' }));
    expect(screen.getByRole('button', { name: 'Pixel 2' }).style.backgroundColor).toBe('');
  });
});
