import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { GAMES_PER_PAGE, type LibraryGame } from './games';

const columns = 'id, title, description, category, portrait';
// The game library is public: read it with the publishable key, which the table's view-only rule allows.
function publicClient() {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  return createClient<Database>(process.env['SUPABASE_URL']!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
}

export async function fetchGames(q: string, category: string, page: number): Promise<{ games: LibraryGame[]; total: number }> {
  let query = publicClient().from('library_games').select(columns, { count: 'exact' });
  if (q) query = query.ilike('title', `%${q.replace(/[\\%_]/g, match => `\\${match}`)}%`);
  if (category) query = query.eq('category', category);
  const from = (page - 1) * GAMES_PER_PAGE;
  const { data, error, count } = await query.order('rank').order('id').range(from, from + GAMES_PER_PAGE - 1);
  if (error) {
    // Asking for a page past the end is not a failure: it is an empty page.
    if (error.code === 'PGRST103') return { games: [], total: 0 };
    console.error('Game library read failed', error.message);
    throw new Error('Could not load the games. Try again.');
  }
  return { games: data, total: count ?? 0 };
}

export async function fetchGame(id: string): Promise<LibraryGame | null> {
  const { data, error } = await publicClient().from('library_games').select(columns).eq('id', id).maybeSingle();
  if (error) { console.error('Game read failed', error.message); throw new Error('Could not load that game. Try again.'); }
  return data;
}
