import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Gamepad2, Heart, MessageCircle, PlayCircle } from 'lucide-react';
import logo from '../assets/bored-club-logo.jpeg.asset.json';

type Page = 'home' | 'favorites' | 'games' | 'videos' | 'chat';
export function SiteHeader({ active, favoriteCount = 0, children }: { active: Page; favoriteCount?: number; children?: ReactNode }) {
  const cls = (page: Page) => (active === page ? 'nav-link active' : 'nav-link');
  return (
    <header className="header">
      <Link to="/" className="brand" aria-label="Bored Club home"><img className="site-logo" src={logo.url} alt="Bored Club" width={346} height={240} fetchPriority="high" /></Link>
      <nav aria-label="Main navigation">
        <Link to="/" search={{}} resetScroll={false} className={cls('home')}>Playground</Link>
        <Link to="/" search={{ view: 'favorites' }} resetScroll={false} className={cls('favorites')}><Heart size={16} /> Favorites{favoriteCount > 0 && <span className="favorite-count">{favoriteCount}</span>}</Link>
        <Link to="/games" className={cls('games')}><Gamepad2 size={16} /> Games</Link>
        <Link to="/videos" className={cls('videos')}><PlayCircle size={16} /> Videos</Link>
        <Link to="/chat" className={cls('chat')}><MessageCircle size={16} /> Chat</Link>
      </nav>
      {children}
    </header>
  );
}
export function SiteFooter() {
  return <footer><span className="footer-brand"><img className="footer-logo" src={logo.url} alt="Bored Club" width={346} height={240} loading="lazy" /></span><span>A little less scrolling. A little more living.</span><span>Made for the fun of it <span>✳</span></span></footer>;
}
