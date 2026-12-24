import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { Play } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { videos, parseYouTubeId, isYouTubeId } from '@/lib/videos';

export const Route = createFileRoute('/videos')({
  validateSearch: (search: Record<string, unknown>): { v?: string } => (typeof search['v'] === 'string' ? { v: search['v'] } : {}),
  head: () => ({ meta: [{ title: 'Videos — Bored Club' }, { name: 'description', content: 'Watch a hand-picked video or paste any YouTube link to play it at Bored Club.' }, { property: 'og:title', content: 'Videos — Bored Club' }, { property: 'og:description', content: 'Hand-picked videos, plus play any YouTube link you like.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: VideosPage,
});

function VideosPage() {
  const { v } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [link, setLink] = useState('');
  const [error, setError] = useState(false);
  const playing = v && isYouTubeId(v) ? v : null;
  const known = videos.find(video => video.id === playing);
  return (
    <div className="site-shell">
      <SiteHeader active="videos" />
      <main className="page-main">
        <div className="eyebrow page-eyebrow">THE SCREENING ROOM</div>
        <h2 className="page-title">Something to watch <span>✳</span></h2>
        <p className="page-lead">Pick a video below, or paste any YouTube link to play it right here.</p>
        <form className="inline-form video-form" onSubmit={e => { e.preventDefault(); const id = parseYouTubeId(link); if (!id) { setError(true); return; } setLink(''); void navigate({ to: '/videos', search: { v: id } }); }}>
          <input className="text-field" aria-label="YouTube link" placeholder="Paste a YouTube link…" value={link} onChange={e => { setLink(e.target.value); setError(false); }} />
          <button className="dark-button" disabled={link.trim() === ''}><Play size={16} /> Play</button>
        </form>
        {error && <p role="alert" className="form-error">That doesn’t look like a YouTube link. Try copying it again.</p>}
        {playing && (
          <section className="player" aria-label="Now playing">
            <div className="player-frame"><iframe key={playing} src={`https://www.youtube-nocookie.com/embed/${playing}`} title={known ? known.title : 'YouTube video'} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen /></div>
            <p className="player-caption">{known ? <><strong>{known.title}</strong> · {known.by}</> : 'Playing your link.'} <span>Some videos can only be watched on YouTube itself.</span></p>
          </section>
        )}
        <div className="video-grid">
          {videos.map(video => (
            <Link key={video.id} to="/videos" search={{ v: video.id }} className={`video-card ${playing === video.id ? 'playing' : ''}`} aria-label={`Play ${video.title}`}>
              <span className="video-thumb"><img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" width={480} height={360} loading="lazy" /><span className="video-play"><Play size={18} fill="currentColor" /></span><span className="video-tag">{video.tag}</span></span>
              <strong>{video.title}</strong><small>{video.by}</small>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
