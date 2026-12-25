import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BattleArena, type Transport } from '@/components/battle-arena';
import { arenaEvents, arenaMaps } from '@/lib/brawl';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
let frame: FrameRequestCallback | undefined;
let clock = 0;
const send = vi.fn();
const transport: Transport = { send, subscribe: () => () => {}, close: () => {} };
const capture = vi.fn();

beforeEach(() => {
  clock = 0; send.mockClear(); capture.mockClear();
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frame = callback; return 1; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const context = new Proxy({}, { get: () => vi.fn(), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as CanvasRenderingContext2D);
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', { configurable: true, value: capture });
  render(<BattleArena me={{ brawler: 'bolt', power: 1, name: 'You' }} rival={{ brawler: 'frost', power: 1, name: 'Rival' }} side="a" transport={transport} live={false} map={arenaMaps[0]!} event={arenaEvents[0]!} onEnd={() => {}} />);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const tick = (now: number) => { clock = now; const callback = frame; if (!callback) throw new Error('Battle did not start'); act(() => callback(now)); };

it('keeps moving while a held finger leaves the button, and stops when released', () => {
  const move = screen.getByRole('button', { name: 'Move right' });
  fireEvent.pointerDown(move, { pointerId: 1 });
  expect(capture).toHaveBeenCalled();
  fireEvent.pointerLeave(move);
  tick(120);
  const moving = send.mock.calls.find(([message]) => message.t === 's')?.[0];
  expect(moving.x).toBeGreaterThan(110);
  send.mockClear(); fireEvent.pointerUp(move); tick(240);
  expect(send.mock.calls.find(([message]) => message.t === 's')?.[0].x).toBe(moving.x);
});

it('keeps attacking after dragging off the button, but stops when touch capture is lost', () => {
  const attack = screen.getByRole('button', { name: 'Attack' });
  fireEvent.pointerDown(attack, { pointerId: 1 }); fireEvent.pointerLeave(attack); tick(120);
  expect(send.mock.calls.some(([message]) => message.t === 'b')).toBe(true);
  send.mockClear(); fireEvent.lostPointerCapture(attack); tick(900);
  expect(send.mock.calls.some(([message]) => message.t === 'b')).toBe(false);
});

it('limits gadgets to three uses with five seconds between activations', () => {
  fireEvent.click(screen.getByRole('button', { name: 'Gadget · 3' })); tick(240);
  expect(screen.getByRole('button', { name: 'Gadget · 2' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Gadget · 2' })); tick(900);
  expect(screen.getByRole('button', { name: 'Gadget · 2' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Gadget · 2' })); tick(5300);
  expect(screen.getByRole('button', { name: 'Gadget · 1' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Gadget · 1' })); tick(10500);
  expect(screen.getByRole('button', { name: 'Gadget · 0' })).toBeDisabled();
});
