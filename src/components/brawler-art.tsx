import atlas from '@/assets/fighter-atlas.asset.json';

const ids = ['bolt', 'ember', 'brick', 'frost', 'pixel', 'gloop', 'sprocket', 'vine', 'ghost', 'cinder', 'mossy', 'zap', 'nova', 'titan', 'comet', 'rumble'];
export const fighterAtlasUrl = atlas.url;
export function fighterCell(id: string) {
  const index = Math.max(0, ids.indexOf(id));
  return { x: (index % 4) * 256, y: Math.floor(index / 4) * 256 };
}

export function BrawlerArt({ id }: { id: string }) {
  const cell = fighterCell(id);
  return <svg className="brawler-art" aria-hidden="true" viewBox={`${cell.x} ${cell.y} 256 256`} width="128" height="128">
    <image href={fighterAtlasUrl} width="1024" height="1024" />
  </svg>;
}