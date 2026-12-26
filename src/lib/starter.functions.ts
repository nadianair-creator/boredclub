import { createServerFn } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { choiceInput, favoriteInput, starterHistory, suggestionInput } from './starter';

export const getStarterPreferences = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  setResponseHeader('Cache-Control', 'private, no-store');
  const { data, error } = await context.supabase.from('starter_preferences').select('favorite_fighters,choices').eq('user_id', context.userId).maybeSingle();
  if (error) throw new Error('Could not load your starter preferences.');
  return { favorites: data?.favorite_fighters ?? [], choices: starterHistory(data?.choices) };
});
export const saveStarterFavorites = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => favoriteInput.parse(input)).handler(async ({ context, data }) => {
  const { error } = await context.supabase.from('starter_preferences').upsert({ user_id: context.userId, favorite_fighters: data.fighters }, { onConflict: 'user_id' });
  if (error) throw new Error('Could not save your favorite fighters.');
  return { ok: true };
});
export const recordStarterChoice = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => choiceInput.parse(input)).handler(async ({ context, data }) => {
  const { error } = await context.supabase.rpc('starter_record_choice', { p_choice: data });
  if (error) throw new Error('Could not save your starter choice.');
  return { ok: true };
});
export const suggestStarter = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => suggestionInput.parse(input)).handler(async ({ context, data }) => {
  setResponseHeader('Cache-Control', 'private, no-store');
  const { data: preferences, error } = await context.supabase.from('starter_preferences').select('favorite_fighters,choices').eq('user_id', context.userId).maybeSingle();
  if (error) return { suggestion: null, error: 'Could not load your preferences. Try the usual starter choices.' };
  const { makeStarterSuggestion } = await import('./starter.server');
  return makeStarterSuggestion(preferences?.favorite_fighters ?? [], starterHistory(preferences?.choices), data.current);
});
