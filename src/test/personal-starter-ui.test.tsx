import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PersonalStarter } from '@/components/personal-starter';
import { brawlers } from '@/lib/brawl';
const state = vi.hoisted(() => ({ userId: 'player-one' as string | null, read: vi.fn(), save: vi.fn(), record: vi.fn(), suggest: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({ useHydrated: () => true }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@/lib/arena-queries', () => ({ authUserQueryOptions: () => ({ queryKey: ['auth-user'], queryFn: async () => state.userId }) }));
vi.mock('@/lib/starter.functions', () => ({ getStarterPreferences: state.read, saveStarterFavorites: state.save, recordStarterChoice: state.record, suggestStarter: state.suggest }));
vi.mock('@/components/google-sign-in', () => ({ GoogleSignInButton: () => <button>Continue with Google</button> }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
function show() { const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }); return render(<QueryClientProvider client={client}><PersonalStarter current={0} choiceEvent={null} onPick={() => {}} /></QueryClientProvider>); }
describe('Personal starter controls', () => {
 it('guests do not read private preferences or call AI', async () => {
  state.userId = null; show();
  await screen.findByRole('button', { name: 'Continue with Google' });
  expect(state.read).not.toHaveBeenCalled(); expect(state.suggest).not.toHaveBeenCalled();
 });
 it('saves favorite fighters and only generates after an explicit request', async () => {
  state.userId = 'player-one';
  let favorites: string[] = [];
  state.read.mockImplementation(async () => ({ favorites, choices: [] }));
  state.save.mockImplementation(async ({ data }: { data: { fighters: string[] } }) => { favorites = data.fighters; return { ok: true }; });
  state.suggest.mockResolvedValue({ suggestion: { index: 6, reason: 'A quick game for you.' }, error: null });
  show();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save favorite fighters' })).toBeEnabled());
  fireEvent.change(screen.getByRole('textbox', { name: 'Find a favorite fighter' }), { target: { value: brawlers[0]!.name } });
  fireEvent.click(screen.getByRole('checkbox', { name: brawlers[0]!.name }));
  expect(screen.getByRole('button', { name: 'Suggest something for me' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Save favorite fighters' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Suggest something for me' })).toBeEnabled());
  expect(state.save.mock.calls[0]?.[0]).toEqual({ data: { fighters: [brawlers[0]!.id] } });
  expect(state.suggest).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Suggest something for me' }));
  await screen.findByText('AI pick: A quick game for you.');
 });
});
