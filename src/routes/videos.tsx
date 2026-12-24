import { useEffect, useRef, useState } from 'react';
import { createFileRoute, Link, useHydrated, type ErrorComponentProps } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Play, Search, ArrowUpRight, Plus, ListMusic, ChevronUp, ChevronDown } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { videos, searchVideos, isYouTubeId } from '@/lib/videos';
import { youtubeQueryOptions, playlistQueryOptions } from '@/lib/video-queries';
import { youtubePlaybackError, type VideoPick } from '@/lib/youtube';
import { createPlaylist, addPlaylistVideo, removePlaylistVideo } from '@/lib/playlists.functions';

export const Route = createFileRoute('/videos')({
  validateSearch: (search: Record<string, unknown>): { v?: string; q?: string; p?: string; offset?: number; view?: string } => ({ ...(typeof search['view'] === 'string' ? { view: search['view'] } : {}), ...(typeof search['v'] === 'string' ? { v: search['v'] } : {}), ...(typeof search['q'] === 'string' ? { q: search['q'] } : {}), ...(typeof search['p'] === 'string' ? { p: search['p'] } : {}), ...(typeof search['offset'] === 'number' ? { offset: search['offset'] } : {}) }),
  loaderDeps: ({ search }) => ({ q: search.view === 'shorts' ? `${(search.q ?? '').trim().slice(0, 100)} shorts`.trim() : search.q ?? '', p: search.p ?? '', offset: Math.max(0, Math.min(1000000, Math.floor(search.offset || 0))) }),
  loader: async ({ context, deps }) => { await Promise.all([context.queryClient.ensureQueryData(youtubeQueryOptions(deps.q)), context.queryClient.ensureQueryData(playlistQueryOptions(deps.p, deps.offset))]); },
  pendingComponent: () => <div className="site-shell"><SiteHeader active="videos" /><main className="page-main"><p role="status">Loading videos and playlists…</p></main></div>,
  errorComponent: ({ error }: ErrorComponentProps) => <div className="site-shell"><SiteHeader active="videos" /><main className="page-main"><p role="alert">{error instanceof Error ? error.message : 'Could not load videos.'}</p><Link to="/videos" search={{}} className="soft-button">Back to Videos</Link></main></div>,
  notFoundComponent: () => <p>Videos not found.</p>,
  head: () => ({ meta: [{ title: 'Videos & Playlists — Bored Club' }, { name: 'description', content: 'Search YouTube videos inside Bored Club and create your own playlists.' }, { property: 'og:title', content: 'Videos & Playlists — Bored Club' }, { property: 'og:description', content: 'Find videos to watch and save them to your own playlists.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }, { name: 'referrer', content: 'strict-origin-when-cross-origin' }] }),
  component: VideosPage,
});

function VideosPage() {
  const hydrated = useHydrated();
  const { v, q = '', p = '', offset = 0, view } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(q);
  const [name, setName] = useState('');
  const [openCode, setOpenCode] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => { setDraft(q); }, [q]);
  const shorts = view === 'shorts';
  const videoQuery = shorts ? `${q.trim().slice(0, 100)} shorts`.trim() : q;
  const { data: live } = useSuspenseQuery(youtubeQueryOptions(videoQuery));
  const { data: playlist } = useSuspenseQuery(playlistQueryOptions(p, Math.max(0, Math.min(1000000, Math.floor(offset || 0)))));
  const results = videoQuery.trim() && !live.error ? live.videos : shorts ? [] : searchVideos(q);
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
    <div className="site-shell youtube-page" data-testid={hydrated ? 'videos-ready' : 'videos-loading'}>
      <SiteHeader active="videos" />
      <main className="page-main">
        <nav className="youtube-sidebar" aria-label="Video library"><Link to="/videos" search={({ view: _view, ...rest }) => rest}><Play size={19} /> Videos</Link><Link to="/videos" search={prev => ({ ...prev, view: 'shorts' })}><Play size={19} /> Shorts</Link><Link to="/videos" search={prev => ({ ...prev, view: 'playlists' })}><ListMusic size={19} /> Playlists</Link><p>Watch here.<br />Keep your favorites.</p></nav>
        <div className="eyebrow page-eyebrow">THE SCREENING ROOM</div>
        <h2 className="page-title">YouTube videos <span>✳</span></h2>
        <p className="page-lead">Search YouTube right here, pick something to watch, and make a playlist of your favorites.</p>
        <div className="video-toolbar">
        <nav className="video-scroll-menu" aria-label="Video sections"><Link className="soft-button" to="/videos" search={({ view: _view, ...rest }) => rest} resetScroll={false}><Play size={16} /> YouTube videos</Link><Link className="soft-button" to="/videos" search={prev => ({ ...prev, view: 'shorts' })} resetScroll={false}><Play size={16} /> YouTube Shorts</Link><Link className="soft-button" to="/videos" search={prev => ({ ...prev, view: 'playlists' })} resetScroll={false}><ListMusic size={16} /> My playlists</Link></nav>
        <form className="inline-form video-form" onSubmit={e => { e.preventDefault(); void navigate({ to: '/videos', search: prev => ({ ...prev, q: draft.trim() }), resetScroll: false }); }}>
          <input className="text-field" aria-label="Search videos" placeholder="Search for music, funny cats, cartoons…" maxLength={120} value={draft} onChange={e => setDraft(e.target.value)} />
          <button className="dark-button" disabled={draft.trim() === ''}><Search size={16} /> Search videos</button>
        </form>
        </div>
        <p className="panel-hint">Search words are sent to YouTube when you press Search. Results use YouTube’s strict safe-search filter, which isn’t a guarantee. Daily search limits apply.</p>
        {live.error && <p className="form-error" role="alert">{live.error}</p>}
        {view === 'playlists' && <section id="my-playlists" className="playlist-panel" aria-label="My playlists">
          <h3><ListMusic size={21} /> My playlists</h3>
          <form className="inline-form video-form" onSubmit={e => { e.preventDefault(); createMutation.mutate({ data: { name } }); }}>
            <input id="create-playlist" className="text-field" aria-label="New playlist name" placeholder="Give your new playlist a name" maxLength={80} value={name} onChange={e => setName(e.target.value)} />
            <button className="dark-button" disabled={!name.trim() || createMutation.isPending}><Plus size={16} /> {createMutation.isPending ? 'Creating…' : 'Create playlist'}</button>
          </form>
          <p className="panel-hint">No account needed. Each playlist has its own link. Bookmark it to return; anyone with that link can view and edit it. These playlists stay in Bored Club, not your YouTube account.</p>
          <form className="inline-form video-form" onSubmit={e => { e.preventDefault(); let code = openCode.trim(); try { code = new URL(code).searchParams.get('p') ?? code; } catch { /* A pasted code is also accepted. */ } if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code)) { setNotice(''); void navigate({ to: '/videos', search: prev => ({ ...prev, p: code, offset: 0 }), resetScroll: false }); } else setNotice('Paste a valid saved playlist link or code.'); }}>
            <input id="open-playlist" className="text-field" aria-label="Saved playlist link or code" value={openCode} onChange={e => setOpenCode(e.target.value)} placeholder="Open another saved playlist" />
            <button className="soft-button" disabled={!openCode.trim()}>Open playlist</button>
          </form>
          {p && !playlist && <p role="alert">That playlist code is not valid. Open a saved link or create a new playlist.</p>}
          {playlist && <div className="saved-playlist">
            <h4>{playlist.name} <span>({playlist.total} videos)</span></h4>
            <button className="soft-button" onClick={() => { const url = new URL(window.location.href); url.search = new URLSearchParams({ p: playlist.code }).toString(); void navigator.clipboard.writeText(url.toString()).then(() => setNotice('Playlist link copied. Keep it somewhere safe.'), () => setNotice('Copy the address from your browser to keep this playlist.')); }}>Copy playlist link</button>
            {!playlist.total && <p className="panel-hint">Choose a video below, then press Save to playlist.</p>}
            <ol className="playlist-items playlist-scroll" aria-label="Playlist videos">{playlist.videos.map(video => <li key={video.id}><Link to="/videos" search={prev => ({ ...prev, v: video.id })} resetScroll={false}>{video.title} <small>· {video.by}</small></Link><button className="soft-button" aria-label={`Remove ${video.title}`} disabled={removeMutation.isPending} onClick={() => removeMutation.mutate({ data: { code: playlist.code, id: video.id } })}>Remove</button></li>)}</ol>
            <div className="playlist-pagination">{offset > 0 && <Link className="soft-button" to="/videos" search={prev => ({ ...prev, offset: Math.max(0, offset - 20) })} resetScroll={false}>Previous videos</Link>}{offset + playlist.videos.length < playlist.total && <Link className="soft-button" to="/videos" search={prev => ({ ...prev, offset: offset + playlist.videos.length })} resetScroll={false}>Next videos</Link>}</div>
          </div>}
          {notice && <p role="status" className="panel-hint">{notice}</p>}
          {mutationError && <p role="alert" className="form-error">{mutationError.message}</p>}
        </section>}
        {shorts && <section id="video-results" className="shorts-section" aria-label="YouTube Shorts"><h3>YouTube Shorts</h3><p className="panel-hint">Swipe up or down, or use the arrows. Videos start muted here when YouTube allows playback; use the player controls for sound. If YouTube asks you to sign in or blocks a video, try the next Short. These are YouTube search results for Shorts; some may be regular videos.</p><button className="soft-button" onClick={() => { void queryClient.invalidateQueries({ queryKey: ['youtube-search', videoQuery.trim()] }); }}>Reload Shorts</button>{results.length > 0 ? <ShortsPlayer key={videoQuery} videos={results} /> : <p role="status" className="panel-hint">YouTube returned no playable results for this search. Try different search words.</p>}</section>}
        {!shorts && playing && (
          <section className="player" aria-label="Now playing">
            <div className="player-frame"><InlineShortVideo key={playing} video={known ? { ...known, tag: 'YouTube' } : { id: playing, title: 'YouTube video', by: '', tag: 'YouTube' }} autoplay={false} /></div>
            <p className="player-caption">{known ? <><strong>{known.title}</strong> · {known.by}</> : 'Your selected video.'} <span>Some videos can only be watched on YouTube itself.</span></p>
            <a className="soft-button" href={`https://www.youtube.com/watch?v=${playing}`} target="_blank" rel="noopener noreferrer">Watch on YouTube <ArrowUpRight size={16} /></a>
            {playlist && known && <button className="dark-button" disabled={addMutation.isPending} onClick={() => addMutation.mutate({ data: { code: playlist.code, id: known.id, title: known.title.slice(0, 200), by: known.by.slice(0, 120) } })}><Plus size={16} /> Save to playlist</button>}
            {!playlist && <p className="panel-hint">Choose My playlists to create or open a playlist and save this video.</p>}
          </section>
        )}
        {!shorts && <>
        <h3 id="video-results" className="video-results-heading">{q.trim() && !live.error ? 'YouTube search results' : 'Starter videos'}</h3>
        {q.trim() && <p className="panel-hint" role="status">{results.length ? `${results.length} ${live.error ? 'starter videos' : 'YouTube results'} for “${q}”.` : 'No videos found. Try different search words.'}</p>}
        <div className="video-grid">
          {results.map(video => (
            <Link key={video.id} to="/videos" search={prev => ({ ...prev, v: video.id })} resetScroll={false} className={`video-card ${playing === video.id ? 'playing' : ''}`} aria-label={`Play ${video.title}`}>
              <span className="video-thumb"><img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" width={480} height={360} loading="lazy" referrerPolicy="no-referrer" /><span className="video-play"><Play size={18} fill="currentColor" /></span><span className="video-tag">{video.tag}</span></span>
              <strong>{video.title}</strong><small>{video.by}</small>
            </Link>
          ))}
        </div>
        </>}
      </main>
      <SiteFooter />
    </div>
  );
}

function ShortsPlayer({ videos }: { videos: VideoPick[] }) {
  const feed = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [playbackStatus, setPlaybackStatus] = useState('Connecting to YouTube…');
  const [retry, setRetry] = useState(0);
  const [playEnabled, setPlayEnabled] = useState(false);
  useEffect(() => { setPlayEnabled(!window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);
  const move = (direction: number) => {
    const element = feed.current;
    if (element) element.scrollTo({ top: Math.max(0, Math.min(videos.length - 1, active + direction)) * element.clientHeight, behavior: 'auto' });
  };
  return <div className="shorts-layout"><div ref={feed} className="shorts-feed" tabIndex={0} aria-label="Scroll through Shorts" onScroll={e => { const element = e.currentTarget; setActive(Math.max(0, Math.min(videos.length - 1, Math.round(element.scrollTop / element.clientHeight)))); }} onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); move(e.key === 'ArrowDown' ? 1 : -1); } }}>
    {videos.map((video, index) => <article className="shorts-slide" key={video.id} aria-label={`Short ${index + 1}: ${video.title}`}><div className="shorts-screen">{active === index && playEnabled ? <InlineShortVideo key={`${index}:${retry}`} video={video} compact onStatus={setPlaybackStatus} /> : <div className="shorts-preview"><img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt={video.title} width={480} height={360} loading="lazy" referrerPolicy="no-referrer" /><p className="panel-hint">{active === index ? 'Playback paused. Press Play Short to watch here.' : 'Scroll here to load this video'}</p></div>}</div></article>)}
  </div><div className="shorts-controls"><div className="shorts-caption"><strong>{videos[active]?.title}</strong><small>{videos[active]?.by}</small></div><p role="status" aria-label="Playback status" className="shorts-playback-status">{playEnabled ? playbackStatus : 'Playback paused. Press Play Short to watch here.'}</p><button className="soft-button" onClick={() => setRetry(value => value + 1)}>Retry player</button><button className="soft-button" onClick={() => setPlayEnabled(enabled => !enabled)}>{playEnabled ? 'Pause Short' : 'Play Short'}</button><button className="soft-button" aria-label="Previous Short" disabled={active === 0} onClick={() => move(-1)}><ChevronUp /></button><span role="status" aria-label="Short position">{active + 1} / {videos.length}</span><button className="soft-button" aria-label="Next Short" disabled={active === videos.length - 1} onClick={() => move(1)}><ChevronDown /></button><span className="panel-hint">Swipe on the edge<br />to change videos</span></div></div>;
}

type YouTubePlayer = { destroy: () => void; mute: () => void; playVideo: () => void };
type YouTubeApi = { Player: new (element: HTMLIFrameElement, options: { events: { onReady: (event: { target: YouTubePlayer }) => void; onStateChange: (event: { data: number }) => void; onError: (event: { data: number }) => void; onAutoplayBlocked: () => void } }) => YouTubePlayer };
type PlayerWindow = Window & { YT?: YouTubeApi; onYouTubeIframeAPIReady?: () => void };
let playerApiPromise: Promise<YouTubeApi> | undefined;
function loadPlayerApi(): Promise<YouTubeApi> {
  const host = window as PlayerWindow;
  if (host.YT?.Player) return Promise.resolve(host.YT);
  if (!playerApiPromise) playerApiPromise = new Promise((resolve, reject) => {
    const previous = host.onYouTubeIframeAPIReady;
    host.onYouTubeIframeAPIReady = () => { previous?.(); if (host.YT) resolve(host.YT); };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => { playerApiPromise = undefined; reject(new Error('Player unavailable')); };
    document.head.append(script);
  });
  return playerApiPromise;
}
function InlineShortVideo({ video, autoplay = true, compact = false, onStatus }: { video: VideoPick; autoplay?: boolean; compact?: boolean; onStatus?: (status: string) => void }) {
  const frame = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('Connecting to YouTube…');
  const [attempt, setAttempt] = useState(0);
  const [origin, setOrigin] = useState('');
  useEffect(() => { onStatus?.(status); }, [status, onStatus]);
  useEffect(() => { setOrigin(window.location.origin); }, []);
  useEffect(() => {
    if (!origin) return;
    let disposed = false;
    let player: YouTubePlayer | undefined;
    const timer = window.setTimeout(() => { if (!disposed && autoplay) setStatus('Playback has not started. If YouTube shows a sign-in message, this video cannot play here. Retry or try the next Short.'); }, 15000);
    setStatus('Connecting to YouTube…');
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=${autoplay ? 1 : 0}&mute=${autoplay ? 1 : 0}&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(origin)}`;
    iframe.title = video.title;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    frame.current?.replaceChildren(iframe);
    void loadPlayerApi().then(api => {
      if (disposed || !frame.current) return;
      player = new api.Player(iframe, { events: {
        onReady: event => { if (!disposed) { if (autoplay) { event.target.mute(); event.target.playVideo(); } else { window.clearTimeout(timer); setStatus('Press play inside the video to watch here.'); } } },
        onStateChange: event => { if (!disposed && event.data === 1) { window.clearTimeout(timer); setStatus(autoplay ? 'Playing here · muted' : 'Playing here'); } },
        onError: event => { if (!disposed) { window.clearTimeout(timer); setStatus(autoplay ? youtubePlaybackError(event.data) : youtubePlaybackError(event.data).replaceAll('Short', 'video')); } },
        onAutoplayBlocked: () => { if (!disposed) { window.clearTimeout(timer); setStatus('Your browser paused autoplay. Press play inside the video to watch here.'); } },
      } });
    }).catch(() => { if (!disposed) { window.clearTimeout(timer); setStatus('The YouTube player could not load. Retry the player.'); } });
    return () => { disposed = true; window.clearTimeout(timer); player?.destroy(); };
  }, [origin, attempt, video.id, video.title, autoplay]);
  return <div className="inline-short-player"><div ref={frame} className="inline-short-frame" />{!compact && <><p role="status" className="panel-hint">{status}</p><button className="soft-button" onClick={() => setAttempt(value => value + 1)}>Retry player</button></>}</div>;
}
