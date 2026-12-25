import { createFileRoute, Link } from '@tanstack/react-router';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { useEffect, useState } from 'react';
import { useCoinEarning } from '@/hooks/use-player';
import { ArrowRight, Sparkles, Heart, Shuffle, Gamepad2, Palette, Compass, Leaf, LayoutGrid, Clock3, ArrowUpRight, Zap, Brain, Pencil, GitBranch, Wind, Swords, CircleHelp, Timer, MessageCircle, PlayCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { activities, type Activity } from '@/lib/activities';
import { ActivityPanel } from '@/components/activities';

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { category?: string; view?: string } => ({ ...(typeof search['category'] === 'string' ? { category: search['category'] } : {}), ...(typeof search['view'] === 'string' ? { view: search['view'] } : {}) }),
  head: () => ({ meta: [{ title: 'Bored Club — Game on.' }, { name: 'description', content: 'Play games, find videos, create playlists, and chat with your crew at Bored Club.' }, { property: 'og:title', content: 'Bored Club — Game on.' }, { property: 'og:description', content: 'Your next game. Your next video. Your crew. Jump into Bored Club.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: Index,
});
const categories = [{ name: 'All activities', icon: LayoutGrid }, { name: 'Play', icon: Gamepad2 }, { name: 'Create', icon: Palette }, { name: 'Explore', icon: Compass }, { name: 'Chill', icon: Leaf }];
function ActivityArt({ kind }: { kind: string }) {
  const Icon = kind === 'cards' ? Brain : kind === 'doodle' ? Pencil : kind === 'choices' ? GitBranch : kind === 'trivia' ? CircleHelp : kind === 'breathe' ? Wind : kind === 'challenge' ? Compass : kind === '⚡' ? Timer : Swords;
  return <div className="activity-art" aria-hidden="true"><span className="art-reticle" /><Icon /></div>;
}
function Index() {
  const [active, setActive] = useState<Activity | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useCoinEarning(active !== null, 'game');
  useEffect(() => { try { const saved: unknown = JSON.parse(window.sessionStorage.getItem('boredclub-favorites') ?? '[]'); if (Array.isArray(saved)) setFavorites(saved.filter((x): x is string => typeof x === 'string')); } catch { /* start with no favorites */ } setReady(true); }, []);
  useEffect(() => { if (ready) window.sessionStorage.setItem('boredclub-favorites', JSON.stringify(favorites)); }, [favorites, ready]);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const category = search.category ?? 'All activities';
  const savedView = search.view === 'favorites';
  const filtered = activities.filter(a => (category === 'All activities' || a.category === category) && (!savedView || favorites.includes(a.id)));
  const surprise = () => setActive(activities[Math.floor(Math.random() * activities.length)] ?? activities[0]);
  const chooseCategory = (name: string) => { void navigate({ to: '/', search: { ...(name === 'All activities' ? {} : { category: name }), ...(savedView ? { view: 'favorites' } : {}) }, resetScroll: false }); };
  return <div className="site-shell" data-testid={ready ? 'app-ready' : 'app-loading'}>
    <SiteHeader active={savedView ? 'favorites' : 'home'} favoriteCount={favorites.length}><button className="header-surprise" onClick={surprise}><Shuffle size={17} /> Surprise me <ArrowUpRight size={17} /></button></SiteHeader>
    <main>
      <section className="hero"><div className="hero-copy"><div className="eyebrow"><span /> YOUR NEXT SESSION STARTS HERE</div><h1>Less bored.<br /><span className="you-word">game on.</span></h1><p>Your next game. Your next video. Your crew.<br className="desktop-break" /> One place to play, watch, and hang out.</p><button className="dark-button hero-button" onClick={surprise}><Sparkles size={19} /> Find me something fun <ArrowRight size={19} /></button><div className="hero-note"><span className="status-dot" /><span>No sign-ups. Just jump in.</span></div></div>
      <div className="gaming-hero" role="img" aria-label="Neon gaming controller on a dark console"><div className="console-top"><span>BOREDCLUB / PLAY SYSTEM</span><span>● READY TO PLAY</span></div><svg className="controller-art" viewBox="0 0 400 230" aria-hidden="true"><path className="controller-body" d="M95 50 Q74 48 63 80 L35 171 Q24 214 58 215 Q80 215 115 166 H285 Q320 215 342 215 Q376 214 365 171 L337 80 Q326 48 305 50 Z" /><path className="controller-detail" d="M93 79 H111 V97 H129 V115 H111 V133 H93 V115 H75 V97 H93 Z" /><circle className="controller-detail" cx="151" cy="148" r="24" /><circle className="controller-detail" cx="249" cy="148" r="24" /><circle className="controller-accent" cx="302" cy="83" r="9" /><circle className="controller-secondary" cx="322" cy="104" r="9" /><circle className="controller-secondary" cx="282" cy="104" r="9" /><circle className="controller-accent" cx="302" cy="125" r="9" /><rect className="controller-detail" x="164" y="65" width="72" height="47" rx="6" /><rect className="controller-accent" x="181" y="119" width="38" height="3" rx="1" /></svg><div className="console-bottom"><div><small>NO DOWNLOAD. NO WAIT.</small><strong>Pick. Play. Repeat.</strong></div><span>PLAYER / 01</span></div></div>
      </section>
      <div className="good-vibes-strip"><span><Zap size={16} /> Quick games. Endless replay.</span><span className="strip-star">✦</span><span>Find your next favorite.</span><span className="strip-star">✦</span><span><Gamepad2 size={17} /> Play solo. Hang with friends.</span></div>
      <section className="playground" id="playground"><div className="section-heading"><div><div className="eyebrow">HEALTHY BUT FUN GAMES</div><h2>{savedView ? 'Your kind of favorites.' : 'Choose your next session.'} <span>✳</span></h2><p>{savedView ? 'Your saved picks for this visit. A little fun, on standby.' : 'Games, creative modes, and a reset when you need one.'}</p></div><span className="activity-count">{savedView ? favorites.length : activities.length} activities <ArrowDown /></span></div>
      <div className="filters" aria-label="Activity categories">{categories.map(({ name, icon: Icon }) => <button key={name} aria-pressed={category === name} className={`filter-button ${category === name ? 'selected' : ''}`} onClick={() => chooseCategory(name)}><Icon size={17} />{name}</button>)}</div>
      <div className="activity-grid">{filtered.map(activity => <article key={activity.id} className={`activity-card ${activity.tone}`}><div className="card-visual"><span className="card-label">{activity.label}</span><button className={`save-button ${favorites.includes(activity.id) ? 'saved' : ''}`} aria-label={`${favorites.includes(activity.id) ? 'Remove' : 'Save'} ${activity.title}`} aria-pressed={favorites.includes(activity.id)} onClick={() => setFavorites(old => old.includes(activity.id) ? old.filter(x => x !== activity.id) : [...old, activity.id])}><Heart size={18} fill={favorites.includes(activity.id) ? 'currentColor' : 'none'} /></button><button className="art-button" tabIndex={-1} aria-label={`Open ${activity.title}`} onClick={() => setActive(activity)}><ActivityArt kind={activity.art} /></button><span className="category-label">{activity.category}</span></div><button className="card-details" onClick={() => setActive(activity)} aria-label={`Play ${activity.title}`}><h3>{activity.title}</h3><p>{activity.description}</p><span className="card-bottom"><span><Clock3 size={13} />{activity.time}</span><span className="card-arrow"><ArrowUpRight size={18} /></span></span></button></article>)}</div>
      {filtered.length === 0 && <div className="empty-state"><Heart size={30} /><h3>A little empty. A lot of possibilities.</h3><p>{savedView ? 'Tap a heart on an activity to save it for this visit.' : 'No activities in this category yet.'}</p><button className="dark-button" onClick={() => { void navigate({ to: '/', search: {}, resetScroll: false }); }}>Explore all activities <ArrowRight size={16} /></button></div>}
      </section>
      <section className="more-fun three" aria-label="More to do"><Link to="/games" className="more-card lavender-card"><span aria-hidden="true"><Gamepad2 /></span><div><h3>Game library</h3><p>Hundreds more games to play right here.</p></div><ArrowUpRight size={20} /></Link><Link to="/videos" className="more-card peach"><span aria-hidden="true"><PlayCircle /></span><div><h3>Watch something</h3><p>Search our picks or find more on YouTube.</p></div><ArrowUpRight size={20} /></Link><Link to="/chat" className="more-card mint"><span aria-hidden="true"><MessageCircle /></span><div><h3>Chat with friends</h3><p>Start a room and share the code.</p></div><ArrowUpRight size={20} /></Link></section>
      <section className="surprise-banner"><div className="banner-dice" aria-hidden="true">⚄</div><div><span className="eyebrow">RANDOM SELECT</span><h2>Can’t pick? That’s kind of the point.</h2><p>Skip the menu. Jump into a random activity.</p></div><button className="dark-button" onClick={surprise}><Shuffle size={18} /> Surprise me <ArrowUpRight size={18} /></button><span className="banner-spark" aria-hidden="true">✧</span></section>
      <div className="closing-note">You don’t have to do something useful. <span>Just something you enjoy.</span> <Heart size={16} /></div>
    </main>
    <SiteFooter />
    <Dialog open={active !== null} onOpenChange={open => { if (!open) setActive(null); }}><DialogContent className="activity-dialog">{active && <><div className={`dialog-category ${active.tone}`}>{active.category} · {active.time}</div><DialogTitle className="dialog-title">{active.title}</DialogTitle><DialogDescription>{active.description}</DialogDescription><ActivityPanel key={active.id} activity={active} /></>}</DialogContent></Dialog>
  </div>;
}
function ArrowDown() { return <span aria-hidden="true">↙</span>; }
