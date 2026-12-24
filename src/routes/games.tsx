import { useEffect, useRef, useState } from 'react';
import { createFileRoute, Link, useHydrated, type ErrorComponentProps } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Search, Maximize2, X, Gamepad2 } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { gameCategories, gameCoverUrl, gamePlayUrl, totalGamePages, GAMES_PER_PAGE } from '@/lib/games';
import { gamesQueryOptions, gameQueryOptions } from '@/lib/game-queries';

const clampPage = (page: number | undefined) => Math.max(1, Math.min(500, Math.floor(page || 1)));
const knownCategory = (c: string | undefined) => gameCategories.find(name => name === c) ?? '';

export const Route = createFileRoute('/games')({
  validateSearch: (search: Record<string, unknown>): { q?: string; c?: string; page?: number; play?: string } => ({ ...(typeof search['q'] === 'string' && search['q'] ? { q: search['q'] } : {}), ...(typeof search['c'] === 'string' && search['c'] ? { c: search['c'] } : {}), ...(typeof search['page'] === 'number' ? { page: search['page'] } : {}), ...(typeof search['play'] === 'string' && search['play'] ? { play: search['play'] } : {}) }),
  loaderDeps: ({ search }) => ({ q: (search.q ?? '').trim().slice(0, 60), c: knownCategory(search.c), page: clampPage(search.page), play: search.play ?? '' }),
  loader: async ({ context, deps }) => { await Promise.all([context.queryClient.ensureQueryData(gamesQueryOptions(deps.q, deps.c, deps.page)), context.queryClient.ensureQueryData(gameQueryOptions(deps.play))]); },
  pendingComponent: () => <div className="site-shell"><SiteHeader active="games" /><main className="page-main"><p role="status">Loading games…</p></main></div>,
  errorComponent: ({ error }: ErrorComponentProps) => <div className="site-shell"><SiteHeader active="games" /><main className="page-main"><p role="alert">{error instanceof Error ? error.message : 'Could not load the games.'}</p><Link to="/games" search={{}} className="soft-button">Back to Games</Link></main></div>,
  notFoundComponent: () => <p>Games not found.</p>,
  head: () => ({ meta: [{ title: 'Game Library — Bored Club' }, { name: 'description', content: 'Hundreds of free games to play right inside Bored Club: puzzles, racing, sports, arcade and more.' }, { property: 'og:title', content: 'Game Library — Bored Club' }, { property: 'og:description', content: 'Pick from hundreds of free games and play them without leaving Bored Club.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: GamesPage,
});

function GamesPage() {
  const hydrated = useHydrated();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const q = (search.q ?? '').trim().slice(0, 60);
  const category = knownCategory(search.c);
  const page = clampPage(search.page);
  const play = search.play ?? '';
  const [draft, setDraft] = useState(q);
  useEffect(() => { setDraft(q); }, [q]);
  const { data: list } = useSuspenseQuery(gamesQueryOptions(q, category, page));
  const { data: playing } = useSuspenseQuery(gameQueryOptions(play));
  const frame = useRef<HTMLDivElement>(null);
  const pages = totalGamePages(list.total);
  const first = (page - 1) * GAMES_PER_PAGE + 1;
  return (
    <div className="site-shell" data-testid={hydrated ? 'games-ready' : 'games-loading'}>
      <SiteHeader active="games" />
      <main className="page-main">
        <div className="eyebrow page-eyebrow">THE ARCADE</div>
        <h2 className="page-title">Game library <span>✳</span></h2>
        <p className="page-lead">Hundreds of games, each one listed only once. Pick one and play it right here.</p>
        <section className="official-games" aria-label="Requested games">
          <div className="official-games-heading"><h3>Your requested games</h3><p className="panel-hint">Official links, not copies. These open outside Bored Club; they aren’t part of the 600 embedded games.</p></div>
          <a href="https://supercell.com/brawlstars/en/" target="_blank" rel="noopener noreferrer" className="official-game"><Gamepad2 size={26} aria-hidden="true" /><div><strong>Brawl Stars</strong><p>Get the official mobile game from Supercell.</p><span>Visit official Brawl Stars site ↗</span></div></a>
          <a href="https://voodoo.io/games/paper-io" target="_blank" rel="noopener noreferrer" className="official-game"><Gamepad2 size={26} aria-hidden="true" /><div><strong>Paper.io</strong><p>Find the original game on Voodoo’s official page.</p><span>Visit official Paper.io site ↗</span></div></a>
        </section>
        {play && !playing && <p role="alert" className="form-error">That game isn’t in the library. Pick another one below.</p>}
        {playing && (
          <section className="game-player" aria-label="Now playing">
            <div className="game-player-top"><h3>{playing.title} <small>· {playing.category}</small></h3><div className="chat-actions"><button className="soft-button" onClick={() => { void frame.current?.requestFullscreen?.(); }}><Maximize2 size={15} /> Full screen</button><Link className="soft-button" to="/games" search={({ play: _play, ...rest }) => rest} resetScroll={false}><X size={15} /> Close game</Link></div></div>
            <div ref={frame} className={`game-frame ${playing.portrait ? 'portrait' : ''}`}><iframe key={playing.id} src={gamePlayUrl(playing.id)} title={playing.title} allow="autoplay; fullscreen; gamepad; accelerometer; gyroscope" allowFullScreen /></div>
            {playing.description && <p className="player-caption">{playing.description}</p>}
            <p className="panel-hint">Games come from GamePix and may show ads from them before or during play.</p>
          </section>
        )}
        <form className="inline-form video-form" onSubmit={e => { e.preventDefault(); void navigate({ to: '/games', search: ({ q: _q, page: _page, ...rest }) => ({ ...rest, ...(draft.trim() ? { q: draft.trim() } : {}) }), resetScroll: false }); }}>
          <input className="text-field" aria-label="Search games" placeholder="Search for a game by name…" maxLength={60} value={draft} onChange={e => setDraft(e.target.value)} />
          <button className="dark-button"><Search size={16} /> Search games</button>
        </form>
        <nav className="game-filters" aria-label="Game categories">
          <Link to="/games" search={({ c: _c, page: _page, ...rest }) => rest} resetScroll={false} className={`game-chip ${category === '' ? 'active' : ''}`}>All games</Link>
          {gameCategories.map(name => <Link key={name} to="/games" search={({ page: _page, ...rest }) => ({ ...rest, c: name })} resetScroll={false} className={`game-chip ${category === name ? 'active' : ''}`}>{name}</Link>)}
        </nav>
        <p className="panel-hint" role="status">{list.total === 0 ? 'No games found. Try a different name or category.' : `Showing ${first}–${first + list.games.length - 1} of ${list.total} games${q ? ` for “${q}”` : ''}${category ? ` in ${category}` : ''}.`}</p>
        <div className="game-grid">
          {list.games.map(game => (
            <Link key={game.id} to="/games" search={prev => ({ ...prev, play: game.id })} className={`game-card ${play === game.id ? 'playing' : ''}`} aria-label={`Play ${game.title}`}>
              <span className="game-thumb"><Gamepad2 size={26} aria-hidden="true" /><img src={gameCoverUrl(game.id)} alt="" width={320} height={180} loading="lazy" referrerPolicy="no-referrer" onError={e => { e.currentTarget.style.display = 'none'; }} /></span>
              <strong>{game.title}</strong><small>{game.category}</small>
            </Link>
          ))}
        </div>
        {pages > 1 && <div className="game-pages">
          {page > 1 ? <Link className="soft-button" to="/games" search={({ page: _page, ...rest }) => ({ ...rest, ...(page > 2 ? { page: page - 1 } : {}) })}>Previous page</Link> : <span />}
          <span>Page {Math.min(page, pages)} of {pages}</span>
          {page < pages ? <Link className="soft-button" to="/games" search={prev => ({ ...prev, page: page + 1 })}>Next page</Link> : <span />}
        </div>}
      </main>
      <SiteFooter />
    </div>
  );
}
