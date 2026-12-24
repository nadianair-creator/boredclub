import { createFileRoute, Link } from '@tanstack/react-router';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { useEffect, useState } from 'react';
import { ArrowRight, Sparkles, Heart, Shuffle, Gamepad2, Palette, Compass, Leaf, LayoutGrid, Clock3, ArrowUpRight, Smile, Zap } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { activities, type Activity } from '@/lib/activities';
import { ActivityPanel } from '@/components/activities';

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { category?: string; view?: string } => ({ ...(typeof search['category'] === 'string' ? { category: search['category'] } : {}), ...(typeof search['view'] === 'string' ? { view: search['view'] } : {}) }),
  head: () => ({ meta: [{ title: 'Bored Club — Less bored. More you.' }, { name: 'description', content: 'Your little corner of the internet for quick games, creative escapes, and unexpected adventures. Find your kind of fun at Bored Club.' }, { property: 'og:title', content: 'Bored Club — Less bored. More you.' }, { property: 'og:description', content: 'Quick games, creative escapes, and unexpected adventures. Come find your kind of fun.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: Index,
});
const categories = [{ name: 'All activities', icon: LayoutGrid }, { name: 'Play', icon: Gamepad2 }, { name: 'Create', icon: Palette }, { name: 'Explore', icon: Compass }, { name: 'Chill', icon: Leaf }];
const drawnArt = ['cards', 'doodle', 'choices', 'trivia', 'breathe', 'challenge'];
function ActivityArt({ kind }: { kind: string }) {
  if (!drawnArt.includes(kind)) return <div className="activity-art art-emoji" aria-hidden="true"><span className="emoji-art">{kind}</span><i className="art-spark">✧</i></div>;
  return <div className={`activity-art art-${kind}`} aria-hidden="true">{kind === 'cards' ? <><span className="mini-card one">✦</span><span className="mini-card two">✿</span><i className="art-spark">✧</i></> : kind === 'doodle' ? <><span className="doodle-squiggle">〰</span><span className="pencil">✎</span><i className="art-spark">✧</i></> : kind === 'choices' ? <><span className="choice-bubble">this.</span><span className="choice-bubble other">that?</span></> : kind === 'trivia' ? <><span className="question-mark">?</span><i className="art-spark">✦</i><span className="tiny-dot" /></> : kind === 'breathe' ? <><div className="calm-flower"><span /><span /><span /><span /><span /><span /><i /></div><i className="art-spark">✧</i></> : <><span className="adventure-star">✷</span><span className="trail">·····</span><i className="art-spark">✧</i></>}</div>;
}
function Index() {
  const [active, setActive] = useState<Activity | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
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
      <section className="hero"><div className="hero-copy"><div className="eyebrow"><span /> BOREDOM ENDS HERE</div><h1>Less bored.<br />More <span className="you-word">you.<svg viewBox="0 0 230 20" aria-hidden="true"><path d="M5 12 Q105 -1 218 8 M18 18 Q110 8 220 14" /></svg></span></h1><p>Your little corner of the internet for big fun.<br className="desktop-break" /> Play a game, make a thing, or try something new.</p><button className="dark-button hero-button" onClick={surprise}><Sparkles size={19} /> Find me something fun <ArrowRight size={19} /></button><div className="hero-note"><span className="little-faces"><i>☺</i><i>☺</i><i>☺</i></span><span>No sign-ups. No pressure. Just good vibes.</span></div></div>
      <div className="hero-art" aria-label="A happy lime-green character with playful stars" role="img"><span className="hero-orbit" /><span className="purple-star">✦</span><span className="mini-star">✧</span><div className="sun-mascot"><div className="mascot-eyes"><i /><i /></div><div className="mascot-smile" /><span className="mascot-cheek" /></div><div className="peach-orb"><span /><span /><i /></div><span className="hero-spark">✳</span><span className="dashed-swoop"/><span className="fun-sticker">a little fun<br />goes a long way <Heart size={13} /></span><span className="floating-note">go on, take a break ↗</span></div>
      </section>
      <div className="good-vibes-strip"><span><Zap size={16} /> Small adventures. Big mood boosts.</span><span className="strip-star">✦</span><span>Made for your “what now?” moments.</span><span className="strip-star">✦</span><span><Smile size={17} /> Absolutely zero productivity required.</span></div>
      <section className="playground" id="playground"><div className="section-heading"><div><div className="eyebrow">THE PLAYGROUND</div><h2>{savedView ? 'Your kind of favorites.' : 'What’s your kind of fun?'} <span>✳</span></h2><p>{savedView ? 'Your saved picks for this visit. A little fun, on standby.' : 'Follow your mood. There’s no wrong way to spend a little time.'}</p></div><span className="activity-count">{savedView ? favorites.length : activities.length} little escapes <ArrowDown /></span></div>
      <div className="filters" aria-label="Activity categories">{categories.map(({ name, icon: Icon }) => <button key={name} aria-pressed={category === name} className={`filter-button ${category === name ? 'selected' : ''}`} onClick={() => chooseCategory(name)}><Icon size={17} />{name}</button>)}</div>
      <div className="activity-grid">{filtered.map(activity => <article key={activity.id} className={`activity-card ${activity.tone}`}><div className="card-visual"><span className="card-label">{activity.label}</span><button className={`save-button ${favorites.includes(activity.id) ? 'saved' : ''}`} aria-label={`${favorites.includes(activity.id) ? 'Remove' : 'Save'} ${activity.title}`} aria-pressed={favorites.includes(activity.id)} onClick={() => setFavorites(old => old.includes(activity.id) ? old.filter(x => x !== activity.id) : [...old, activity.id])}><Heart size={18} fill={favorites.includes(activity.id) ? 'currentColor' : 'none'} /></button><button className="art-button" tabIndex={-1} aria-label={`Open ${activity.title}`} onClick={() => setActive(activity)}><ActivityArt kind={activity.art} /></button><span className="category-label">{activity.category}</span></div><button className="card-details" onClick={() => setActive(activity)} aria-label={`Play ${activity.title}`}><h3>{activity.title}</h3><p>{activity.description}</p><span className="card-bottom"><span><Clock3 size={13} />{activity.time}</span><span className="card-arrow"><ArrowUpRight size={18} /></span></span></button></article>)}</div>
      {filtered.length === 0 && <div className="empty-state"><Heart size={30} /><h3>A little empty. A lot of possibilities.</h3><p>{savedView ? 'Tap a heart on an activity to save it for this visit.' : 'No activities in this category yet.'}</p><button className="dark-button" onClick={() => { void navigate({ to: '/', search: {}, resetScroll: false }); }}>Explore all activities <ArrowRight size={16} /></button></div>}
      </section>
      <section className="more-fun three" aria-label="More to do"><Link to="/games" className="more-card lavender-card"><span aria-hidden="true">🎮</span><div><h3>Game library</h3><p>Hundreds more games to play right here.</p></div><ArrowUpRight size={20} /></Link><Link to="/videos" className="more-card peach"><span aria-hidden="true">🎬</span><div><h3>Watch something</h3><p>Search our picks or find more on YouTube.</p></div><ArrowUpRight size={20} /></Link><Link to="/chat" className="more-card mint"><span aria-hidden="true">💬</span><div><h3>Chat with friends</h3><p>Start a room and share the code.</p></div><ArrowUpRight size={20} /></Link></section>
      <section className="surprise-banner"><div className="banner-dice" aria-hidden="true">⚄</div><div><span className="eyebrow">LET THE UNIVERSE DECIDE</span><h2>Can’t pick? That’s kind of the point.</h2><p>We’ll find you a little something. You just show up.</p></div><button className="dark-button" onClick={surprise}><Shuffle size={18} /> Surprise me <ArrowUpRight size={18} /></button><span className="banner-spark" aria-hidden="true">✧</span></section>
      <div className="closing-note">You don’t have to do something useful. <span>Just something you enjoy.</span> <Heart size={16} /></div>
    </main>
    <SiteFooter />
    <Dialog open={active !== null} onOpenChange={open => { if (!open) setActive(null); }}><DialogContent className="activity-dialog">{active && <><div className={`dialog-category ${active.tone}`}>{active.category} · {active.time}</div><DialogTitle className="dialog-title">{active.title}</DialogTitle><DialogDescription>{active.description}</DialogDescription><ActivityPanel key={active.id} activity={active} /></>}</DialogContent></Dialog>
  </div>;
}
function ArrowDown() { return <span aria-hidden="true">↙</span>; }
