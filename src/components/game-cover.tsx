import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import { gameCoverUrl } from '@/lib/games';

/** Retry a failed cover at another size, then try GamePix's separate icon. */
export function GameCover({ id, title, priority = false }: { id: string; title: string; priority?: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const sources = [gameCoverUrl(id), gameCoverUrl(id).replace('w=320', 'w=640'), `https://img.gamepix.com/games/${id}/icon/${id}.png?w=320`];
  const source = sources[attempt];
  return <span className="game-thumb">
    <Gamepad2 size={26} aria-hidden="true" />
    {!source && <button type="button" className="soft-button" aria-label={`Retry ${title} picture`}
      onClick={event => { event.preventDefault(); event.stopPropagation(); setAttempt(0); }}>Retry picture</button>}
    {source && <img key={source} src={source} alt={`${title} artwork`} width={320} height={180}
      loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'}
      referrerPolicy="no-referrer" onError={() => setAttempt(current => current + 1)} />}
  </span>;
}