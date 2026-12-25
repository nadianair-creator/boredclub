import atlas from '@/assets/roster-atlas.asset.json';

import { brawlers } from '@/lib/brawl';
const ids = brawlers.map(item => item.id);
export const fighterAtlasUrl = atlas.url;
export function fighterCell(id: string) {
  const index = Math.max(0, ids.indexOf(id));
  return { x: (index % 12) * 256, y: Math.floor(index / 12) * 256 };
}

export function BrawlerArt({ id }: { id: string }) {
  const cell = fighterCell(id);
  return <svg className="brawler-art" aria-hidden="true" viewBox={`${cell.x} ${cell.y} 256 256`} width="128" height="128">
    <image href={fighterAtlasUrl} width="3072" height="2560" />
  </svg>;
}