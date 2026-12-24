import { createFileRoute, Link } from '@tanstack/react-router';
import { Play, Search, ArrowUpRight } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { videos, searchVideos, youtubeSearchUrl, isYouTubeId } from '@/lib/videos';

export const Route = createFileRoute('/videos')({
  validateSearch: (search: Record<string, unknown>): { v?: string; q?: string } => ({ ...(typeof search['v'] === 'string' ? { v: search['v'] } : {}), ...(typeof search['q'] === 'string' ? { q: search['q'] } : {}) }),
  head: () => ({ meta: [{ title: 'Videos — Bored Club' }, { name: 'description', content: 'Search the Bored Club video picks or find something new on YouTube. No pasted links needed.' }, { property: 'og:title', content: 'Videos — Bored Club' }, { property: 'og:description', content: 'Search starter videos or explore more on YouTube.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: VideosPage,
});

function VideosPage() {
  const { v, q = '' } = Route.useSearch();
  const navigate = Route.useNavigate();
  const results = searchVideos(q);
  const playing = v && isYouTubeId(v) ? v : null;
  const known = videos.find(video => video.id === playing);
  return (
    <div className="site-shell">
      <SiteHeader active="videos" />
      <main className="page-main">
        <div className="eyebrow page-eyebrow">THE SCREENING ROOM</div>
        <h2 className="page-title">Something to watch <span>✳</span></h2>
        <p className="page-lead">Type what you want to watch. Search our starter picks here, or search all of YouTube in a new tab.</p>
        <form className="inline-form video-form" onSubmit={e => { e.preventDefault(); if (q.trim()) window.open(youtubeSearchUrl(q), '_blank', 'noopener,noreferrer'); }}>
          <input className="text-field" aria-label="Search videos" placeholder="Search for music, funny cats, cartoons…" value={q} onChange={e => { const value = e.target.value; void navigate({ to: '/videos', search: prev => ({ ...(prev.v ? { v: prev.v } : {}), ...(value ? { q: value } : {}) }), replace: true, resetScroll: false }); }} />
          <button className="dark-button" disabled={q.trim() === ''}><Search size={16} /> Search YouTube <ArrowUpRight size={16} /></button>
        </form>
        <p className="panel-hint">Search YouTube opens YouTube’s full results. The videos below are Bored Club’s starter picks, not live YouTube search results.</p>
        {playing && (
          <section className="player" aria-label="Now playing">
            <div className="player-frame"><iframe key={playing} src={`https://www.youtube-nocookie.com/embed/${playing}`} title={known ? known.title : 'YouTube video'} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen /></div>
            <p className="player-caption">{known ? <><strong>{known.title}</strong> · {known.by}</> : 'Your selected video.'} <span>Some videos can only be watched on YouTube itself.</span></p>
            <a className="soft-button" href={`https://www.youtube.com/watch?v=${playing}`} target="_blank" rel="noopener noreferrer">Watch on YouTube <ArrowUpRight size={16} /></a>
          </section>
        )}
        <h3 className="video-results-heading">{q.trim() ? 'Matching starter videos' : 'Starter videos'}</h3>
        {q.trim() && <p className="panel-hint" role="status">{results.length ? `${results.length} starter ${results.length === 1 ? 'video matches' : 'videos match'} your search.` : 'No starter videos match. Use Search YouTube above to find what you want.'}</p>}
        <div className="video-grid">
          {results.map(video => (
            <Link key={video.id} to="/videos" search={{ ...(q ? { q } : {}), v: video.id }} resetScroll={false} className={`video-card ${playing === video.id ? 'playing' : ''}`} aria-label={`Play ${video.title}`}>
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
