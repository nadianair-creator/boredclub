import { useEffect, useState } from 'react';
import { createFileRoute, Link, useHydrated, type ErrorComponentProps } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Play, Search, ArrowUpRight, Plus, ListMusic } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { videos, searchVideos, isYouTubeId } from '@/lib/videos';
import { youtubeQueryOptions, playlistQueryOptions } from '@/lib/video-queries';
import { createPlaylist, addPlaylistVideo, removePlaylistVideo } from '@/lib/playlists.functions';

export const Route = createFileRoute('/videos')({
  validateSearch: (search: Record<string, unknown>): { v?: string; q?: string; p?: string; offset?: number } => ({ ...(typeof search['v'] === 'string' ? { v: search['v'] } : {}), ...(typeof search['q'] === 'string' ? { q: search['q'] } : {}), ...(typeof search['p'] === 'string' ? { p: search['p'] } : {}), ...(typeof search['offset'] === 'number' ? { offset: search['offset'] } : {}) }),
  loaderDeps: ({ search }) => ({ q: search.q ?? '', p: search.p ?? '', offset: Math.max(0, Math.min(1000000, Math.floor(search.offset || 0))) }),
  loader: async ({ context, deps }) => { await Promise.all([context.queryClient.ensureQueryData(youtubeQueryOptions(deps.q)), context.queryClient.ensureQueryData(playlistQueryOptions(deps.p, deps.offset))]); },
  pendingComponent: () => <div className="site-shell"><SiteHeader active="videos" /><main className="page-main"><p role="status">Loading videos and playlists…</p></main></div>,
  errorComponent: ({ error }: ErrorComponentProps) => <div className="site-shell"><SiteHeader active="videos" /><main className="page-main"><p role="alert">{error instanceof Error ? error.message : 'Could not load videos.'}</p><Link to="/videos" search={{}} className="soft-button">Back to Videos</Link></main></div>,
  notFoundComponent: () => <p>Videos not found.</p>,
  head: () => ({ meta: [{ title: 'Videos & Playlists — Bored Club' }, { name: 'description', content: 'Search YouTube videos inside Bored Club and create your own playlists.' }, { property: 'og:title', content: 'Videos & Playlists — Bored Club' }, { property: 'og:description', content: 'Find videos to watch and save them to your own playlists.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }, { name: 'referrer', content: 'no-referrer' }] }),
  component: VideosPage,
});

function VideosPage() {
  const hydrated = useHydrated();
  const { v, q = '', p = '', offset = 0 } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(q);
  const [name, setName] = useState('');
  const [openCode, setOpenCode] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => { setDraft(q); }, [q]);
  const { data: live } = useSuspenseQuery(youtubeQueryOptions(q));
  const { data: playlist } = useSuspenseQuery(playlistQueryOptions(p, Math.max(0, Math.min(1000000, Math.floor(offset || 0)))));
  const results = q.trim() && !live.error ? live.videos : searchVideos(q);
  const playing = v && isYouTubeId(v) ? v : null;
  const known = [...results, ...videos, ...(playlist?.videos ?? [])].find(video => video.id === playing);
  const create = useServerFn(createPlaylist);
  const add = useServerFn(addPlaylistVideo);
  const remove = useServerFn(removePlaylistVideo);
  const createMutation = useMutation({ mutationFn: create, onSuccess: data => { setName(''); setNotice('Playlist created. Bookmark this page to keep it.'); void navigate({ to: '/videos', search: prev => ({ ...prev, p: data.code, offset: 0 }), resetScroll: false }); } });
  const addMutation = useMutation({ mutationFn: add, onSuccess: () => { setNotice('Video saved to your playlist.'); void queryClient.invalidateQueries({ queryKey: ['playlist'] }); } });
  const removeMutation = useMutation({ mutationFn: remove, onSuccess: () => { setNotice('Video removed.'); void queryClient.invalidateQueries({ queryKey: ['playlist'] }); } });
  const mutationError = createMutation.error ?? addMutation.error ?? removeMutation.error;
  return (
    <div className="site-shell" data-testid={hydrated ? 'videos-ready' : 'videos-loading'}>
      <SiteHeader active="videos" />
      <main className="page-main">
        <div className="eyebrow page-eyebrow">THE SCREENING ROOM</div>
        <h2 className="page-title">Something to watch <span>✳</span></h2>
        <p className="page-lead">Search YouTube right here, pick something to watch, and make a playlist of your favorites.</p>
        <form className="inline-form video-form" onSubmit={e => { e.preventDefault(); void navigate({ to: '/videos', search: prev => ({ ...prev, q: draft.trim() }), resetScroll: false }); }}>
          <input className="text-field" aria-label="Search videos" placeholder="Search for music, funny cats, cartoons…" maxLength={120} value={draft} onChange={e => setDraft(e.target.value)} />
          <button className="dark-button" disabled={draft.trim() === ''}><Search size={16} /> Search videos</button>
        </form>
        <p className="panel-hint">Search words are sent to YouTube when you press Search. Results use YouTube’s strict safe-search filter, which isn’t a guarantee. Daily search limits apply.</p>
        {live.error && <p className="form-error" role="alert">{live.error}</p>}
        <section className="playlist-panel" aria-label="My playlists">
          <h3><ListMusic size={21} /> My playlists</h3>
          <form className="inline-form video-form" onSubmit={e => { e.preventDefault(); createMutation.mutate({ data: { name } }); }}>
            <input className="text-field" aria-label="New playlist name" placeholder="Give your new playlist a name" maxLength={80} value={name} onChange={e => setName(e.target.value)} />
            <button className="dark-button" disabled={!name.trim() || createMutation.isPending}><Plus size={16} /> {createMutation.isPending ? 'Creating…' : 'Create playlist'}</button>
          </form>
          <p className="panel-hint">No account needed. Each playlist has its own link. Bookmark it to return; anyone with that link can view and edit it. These playlists stay in Bored Club, not your YouTube account.</p>
          <form className="inline-form video-form" onSubmit={e => { e.preventDefault(); let code = openCode.trim(); try { code = new URL(code).searchParams.get('p') ?? code; } catch { /* A pasted code is also accepted. */ } if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code)) { setNotice(''); void navigate({ to: '/videos', search: prev => ({ ...prev, p: code, offset: 0 }), resetScroll: false }); } else setNotice('Paste a valid saved playlist link or code.'); }}>
            <input className="text-field" aria-label="Saved playlist link or code" value={openCode} onChange={e => setOpenCode(e.target.value)} placeholder="Open another saved playlist" />
            <button className="soft-button" disabled={!openCode.trim()}>Open playlist</button>
          </form>
          {p && !playlist && <p role="alert">That playlist code is not valid. Open a saved link or create a new playlist.</p>}
          {playlist && <div className="saved-playlist">
            <h4>{playlist.name} <span>({playlist.total} videos)</span></h4>
            <button className="soft-button" onClick={() => { const url = new URL(window.location.href); url.search = new URLSearchParams({ p: playlist.code }).toString(); void navigator.clipboard.writeText(url.toString()).then(() => setNotice('Playlist link copied. Keep it somewhere safe.'), () => setNotice('Copy the address from your browser to keep this playlist.')); }}>Copy playlist link</button>
            {!playlist.total && <p className="panel-hint">Choose a video below, then press Save to playlist.</p>}
            <ol className="playlist-items">{playlist.videos.map(video => <li key={video.id}><Link to="/videos" search={prev => ({ ...prev, v: video.id })} resetScroll={false}>{video.title} <small>· {video.by}</small></Link><button className="soft-button" aria-label={`Remove ${video.title}`} disabled={removeMutation.isPending} onClick={() => removeMutation.mutate({ data: { code: playlist.code, id: video.id } })}>Remove</button></li>)}</ol>
            <div className="playlist-pagination">{offset > 0 && <Link className="soft-button" to="/videos" search={prev => ({ ...prev, offset: Math.max(0, offset - 20) })} resetScroll={false}>Previous videos</Link>}{offset + playlist.videos.length < playlist.total && <Link className="soft-button" to="/videos" search={prev => ({ ...prev, offset: offset + playlist.videos.length })} resetScroll={false}>Next videos</Link>}</div>
          </div>}
          {notice && <p role="status" className="panel-hint">{notice}</p>}
          {mutationError && <p role="alert" className="form-error">{mutationError.message}</p>}
        </section>
        {playing && (
          <section className="player" aria-label="Now playing">
            <div className="player-frame"><iframe key={playing} src={`https://www.youtube-nocookie.com/embed/${playing}`} title={known ? known.title : 'YouTube video'} referrerPolicy="origin" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen /></div>
            <p className="player-caption">{known ? <><strong>{known.title}</strong> · {known.by}</> : 'Your selected video.'} <span>Some videos can only be watched on YouTube itself.</span></p>
            <a className="soft-button" href={`https://www.youtube.com/watch?v=${playing}`} target="_blank" rel="noopener noreferrer">Watch on YouTube <ArrowUpRight size={16} /></a>
            {playlist && known && <button className="dark-button" disabled={addMutation.isPending} onClick={() => addMutation.mutate({ data: { code: playlist.code, id: known.id, title: known.title.slice(0, 200), by: known.by.slice(0, 120) } })}><Plus size={16} /> Save to playlist</button>}
            {!playlist && <p className="panel-hint">Create or open a playlist above to save this video.</p>}
          </section>
        )}
        <h3 className="video-results-heading">{q.trim() && !live.error ? 'YouTube search results' : 'Starter videos'}</h3>
        {q.trim() && <p className="panel-hint" role="status">{results.length ? `${results.length} ${live.error ? 'starter videos' : 'YouTube results'} for “${q}”.` : 'No videos found. Try different search words.'}</p>}
        <div className="video-grid">
          {results.map(video => (
            <Link key={video.id} to="/videos" search={prev => ({ ...prev, v: video.id })} resetScroll={false} className={`video-card ${playing === video.id ? 'playing' : ''}`} aria-label={`Play ${video.title}`}>
              <span className="video-thumb"><img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" width={480} height={360} loading="lazy" referrerPolicy="no-referrer" /><span className="video-play"><Play size={18} fill="currentColor" /></span><span className="video-tag">{video.tag}</span></span>
              <strong>{video.title}</strong><small>{video.by}</small>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
