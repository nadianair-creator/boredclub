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
  vi.stubGlobal('PointerEvent', class extends MouseEvent { readonly pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 0; } });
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

it('moves with a dragged joystick, captures the finger, and stops when released', () => {
  const move = screen.getByRole('button', { name: 'Movement joystick' });
  vi.spyOn(move, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 124, bottom: 124, width: 124, height: 124, toJSON: () => ({}) });
  fireEvent.pointerDown(move, { pointerId: 1, clientX: 62, clientY: 62 });
  expect(capture).toHaveBeenCalled();
  fireEvent.pointerMove(move, { pointerId: 1, clientX: 220, clientY: 62 });
  tick(120);
  const moving = send.mock.calls.find(([message]) => message.t === 's')?.[0];
  expect(moving.x).toBeGreaterThan(110);
  send.mockClear(); fireEvent.pointerUp(move, { pointerId: 1 }); tick(240);
  expect(send.mock.calls.find(([message]) => message.t === 's')?.[0].x).toBe(moving.x);
});

it('moves diagonally with the joystick and resets on touch cancellation', () => {
  const move = screen.getByRole('button', { name: 'Movement joystick' });
  vi.spyOn(move, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 124, bottom: 124, width: 124, height: 124, toJSON: () => ({}) });
  fireEvent.pointerDown(move, { pointerId: 1, clientX: 100, clientY: 100 }); tick(120);
  const moving = send.mock.calls.find(([message]) => message.t === 's')?.[0];
  expect(moving.x).toBeGreaterThan(110); expect(moving.y).toBeGreaterThan(250);
  fireEvent.pointerCancel(move, { pointerId: 1 }); send.mockClear(); tick(240);
  expect(send.mock.calls.find(([message]) => message.t === 's')?.[0]).toMatchObject({ x: moving.x, y: moving.y });
});

it.each([['ArrowRight', 'x', 1], ['ArrowLeft', 'x', -1], ['ArrowDown', 'y', 1], ['ArrowUp', 'y', -1]] as const)('moves with %s and stops on key release', (key, axis, sign) => {
  tick(120); const start = send.mock.calls.find(([message]) => message.t === 's')?.[0]; send.mockClear();
  const down = new KeyboardEvent('keydown', { key, cancelable: true }); act(() => window.dispatchEvent(down)); tick(240);
  expect(down.defaultPrevented).toBe(true);
  const moving = send.mock.calls.find(([message]) => message.t === 's')?.[0]; expect((moving[axis] - start[axis]) * sign).toBeGreaterThan(0);
  fireEvent.keyUp(window, { key }); send.mockClear(); tick(360);
  expect(send.mock.calls.find(([message]) => message.t === 's')?.[0][axis]).toBe(moving[axis]);
});

it('clears held keyboard movement when the window loses focus', () => {
  fireEvent.keyDown(window, { key: 'ArrowRight' }); tick(120);
  const moving = send.mock.calls.find(([message]) => message.t === 's')?.[0];
  fireEvent.blur(window); send.mockClear(); tick(240);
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

it('does not activate a gadget in a live loadout with no purchased gadget', () => {
  cleanup();
  render(<BattleArena me={{ brawler: 'bolt', power: 1, name: 'You', perk: -1, gadget: -1 }} rival={{ brawler: 'frost', power: 1, name: 'Rival', perk: -1, gadget: -1 }} side="a" transport={transport} live={true} map={arenaMaps[0]!} event={arenaEvents[0]!} onEnd={() => {}} />);
  expect(screen.getByRole('button', { name: 'Gadget · 0' })).toBeDisabled();
  fireEvent.keyDown(window, { key: 'g' }); tick(240);
  expect(send.mock.calls.some(([message]) => message.t === 'b')).toBe(false);
});
