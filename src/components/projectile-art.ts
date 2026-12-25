import type { Brawler, Bullet } from '@/lib/brawl';

export type ProjectileStyle = 'shell' | 'bullet' | 'rocket' | 'bottle' | 'dynamite' | 'note' | 'arrow' | 'card' | 'coin' | 'dagger' | 'thorn' | 'snow' | 'flame' | 'lightning' | 'star' | 'bubble' | 'paint' | 'slash' | 'wave' | 'fist' | 'hook' | 'crystal' | 'orb';
export type ShotPalette = { gold: string; blue: string; purple: string; fire: string; leaf: string; ice: string; ink: string; light: string };

/** Presentation only: the supplied weapon and appearance decide the art, never hitboxes or damage. */
export function projectileStyle(fighter: Brawler): ProjectileStyle {
  const look = fighter.appearance.toLowerCase();
  if (/shotgun|blunderbuss/.test(look)) return /coin/.test(look) ? 'coin' : 'shell';
  if (/rocket launcher|rolling circus cannon|rocket jetpack/.test(look)) return 'rocket';
  if (/dynamite|wind-up bomb|giant bomb|sticky bombs/.test(look)) return 'dynamite';
  if (/glass bottles|vial|syringe/.test(look)) return 'bottle';
  if (/guitar|microphone|musical notes|headphones|karaoke/.test(look)) return 'note';
  if (/bow|archer/.test(look)) return 'arrow';
  if (/tarot|cash-register/.test(look)) return 'card';
  if (/poison daggers/.test(look)) return 'dagger';
  if (/cactus|plant incubator|mushroom|flower bud|tree trunk/.test(look)) return 'thorn';
  if (/snow|icy slush/.test(look)) return 'snow';
  if (/flaming|cookie-oven|fire-extinguisher/.test(look)) return 'flame';
  if (/shock rifle|lightning|electric-charged|high-voltage/.test(look)) return 'lightning';
  if (/starfish|cosmic|star-nebula|orbiting|star-crest|jester/.test(look)) return 'star';
  if (/gumball|balloon|spitball|pool float|yarn|tuxedo cat/.test(look)) return 'bubble';
  if (/paintball|spray hose|hairspray/.test(look)) return 'paint';
  if (/katana|energy blades|baseball bat|pickaxe|shovel|yo-yo|morning stars|wrench|broom/.test(look)) return 'slash';
  if (/leaf blower|wind|anemometer|film-reel|projectionist/.test(look)) return 'wave';
  if (/gauntlet|boxing|luchador|hammer|scarf|kung-fu|capoeira|ninja/.test(look)) return 'fist';
  if (/fishing-hook|rescue buoy/.test(look)) return 'hook';
  if (/gem-armored|ruby/.test(look)) return 'crystal';
  if (/revolver|sniper|railgun|precision rifle|minigun|blaster|laser pistol/.test(look)) return 'bullet';
  if (/spaceship|pufferfish tank|steam-locomotive|driller/.test(look)) return 'rocket';
  if (/bear-head/.test(look)) return 'wave';
  return 'orb';
}

export function drawProjectile(ctx: CanvasRenderingContext2D, shot: Bullet, style: ProjectileStyle, team: string, palette: ShotPalette, now: number) {
  const enhanced = shot.power > 1.5;
  const size = enhanced ? 1.45 : shot.lob ? 1.15 : 1;
  const tint = style === 'flame' || style === 'dynamite' ? palette.fire : style === 'thorn' || style === 'paint' ? palette.leaf : style === 'snow' || style === 'bubble' ? palette.ice : style === 'note' || style === 'card' || style === 'orb' ? palette.purple : style === 'bullet' || style === 'shell' || style === 'coin' || style === 'lightning' || style === 'star' ? palette.gold : palette.blue;
  ctx.save();
  ctx.translate(shot.x, shot.y);
  ctx.rotate(Math.atan2(shot.dy, shot.dx));
  ctx.scale(size, size);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Every shot carries a short directional trail and a team-coloured rim.
  ctx.globalAlpha = 0.3; ctx.strokeStyle = tint; ctx.lineWidth = enhanced ? 9 : 5;
  ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(-7, 0); ctx.stroke();
  ctx.globalAlpha = 1; ctx.fillStyle = tint; ctx.strokeStyle = palette.ink; ctx.lineWidth = 2;
  const finish = () => { ctx.fill(); ctx.stroke(); };
  const polygon = (points: [number, number][]) => { ctx.beginPath(); points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); finish(); };
  const rect = (x: number, y: number, w: number, h: number, radius = 2) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); finish(); };
  switch (style) {
    case 'shell':
      rect(-10, -5, 21, 10, 4); ctx.fillStyle = palette.fire; rect(-11, -5, 6, 10, 1); break;
    case 'bullet':
      polygon([[-13,-4],[5,-4],[13,0],[5,4],[-13,4]]); ctx.strokeStyle = palette.light; ctx.beginPath(); ctx.moveTo(-7,-1); ctx.lineTo(5,-1); ctx.stroke(); break;
    case 'rocket':
      ctx.fillStyle = palette.fire; polygon([[-12,-5],[-25,0],[-12,5]]); ctx.fillStyle = tint;
      polygon([[-12,-7],[5,-7],[17,0],[5,7],[-12,7]]); ctx.fillStyle = team; polygon([[-9,-7],[-15,-13],[-3,-7]]); polygon([[-9,7],[-15,13],[-3,7]]);
      ctx.fillStyle = palette.light; rect(-2,-4,7,8,3); break;
    case 'bottle':
      ctx.rotate(now * 2); polygon([[-9,-6],[2,-6],[5,-3],[11,-3],[11,3],[5,3],[2,6],[-9,6]]); ctx.fillStyle = palette.light; rect(-5,-3,5,6,1); ctx.fillStyle = palette.gold; rect(9,-4,4,8,1); break;
    case 'dynamite':
      ctx.rotate(now * 3); rect(-10,-7,18,14,3); ctx.fillStyle = palette.gold; rect(-2,-8,4,16,1);
      ctx.strokeStyle = palette.light; ctx.beginPath(); ctx.moveTo(8,0); ctx.quadraticCurveTo(16,-9,18,-4); ctx.stroke(); ctx.fillStyle = palette.gold; polygon([[18,-10],[20,-5],[25,-4],[20,-2],[18,3],[16,-2],[12,-4],[16,-5]]); break;
    case 'note':
      ctx.rotate(-Math.atan2(shot.dy, shot.dx)); ctx.beginPath(); ctx.ellipse(-5,5,6,4,-0.4,0,Math.PI*2); finish();
      ctx.strokeStyle = tint; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0,4); ctx.lineTo(0,-13); ctx.lineTo(10,-10); ctx.lineTo(10,1); ctx.stroke(); ctx.beginPath(); ctx.ellipse(5,3,5,4,-0.4,0,Math.PI*2); finish(); break;
    case 'arrow':
      ctx.strokeStyle = palette.gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-17,0); ctx.lineTo(13,0); ctx.stroke(); ctx.fillStyle = palette.light;
      polygon([[5,-7],[18,0],[5,7]]); ctx.fillStyle = tint; polygon([[-17,-7],[-10,0],[-17,7],[-21,7],[-16,0],[-21,-7]]); break;
    case 'card':
      ctx.rotate(now*2); ctx.fillStyle = palette.light; rect(-10,-7,20,14,2); ctx.fillStyle = tint; polygon([[0,-5],[4,0],[0,5],[-4,0]]); break;
    case 'coin':
      ctx.beginPath(); ctx.ellipse(0,0,8,11,0,0,Math.PI*2); finish(); ctx.strokeStyle = palette.light; ctx.beginPath(); ctx.ellipse(0,0,4,7,0,0,Math.PI*2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0,-4); ctx.lineTo(0,4); ctx.stroke(); break;
    case 'dagger':
      ctx.fillStyle = palette.light; polygon([[-4,-5],[18,0],[-4,5]]); ctx.fillStyle = palette.leaf; rect(-8,-8,4,16,1); ctx.fillStyle = palette.purple; rect(-16,-3,8,6,1); break;
    case 'thorn':
      polygon([[-12,-7],[18,0],[-12,7],[-6,0]]); ctx.strokeStyle = palette.light; ctx.beginPath(); ctx.moveTo(-4,0); ctx.lineTo(9,0); ctx.stroke(); break;
    case 'snow':
      ctx.rotate(now); ctx.strokeStyle = tint; ctx.lineWidth = 3;
      for (let i=0;i<6;i++) { ctx.rotate(Math.PI/3); ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(12,0); ctx.moveTo(7,0); ctx.lineTo(9,-4); ctx.moveTo(7,0); ctx.lineTo(9,4); ctx.stroke(); } break;
    case 'flame':
      polygon([[16,0],[4,-8],[-6,-10],[-3,-4],[-18,-5],[-10,0],[-18,6],[-3,4],[-6,10],[4,8]]); ctx.fillStyle = palette.gold; polygon([[11,0],[-5,-4],[-1,0],[-5,4]]); break;
    case 'lightning':
      polygon([[-19,-3],[-4,-3],[-9,-9],[19,0],[4,0],[9,8]]); break;
    case 'star':
      ctx.rotate(now*2); ctx.beginPath(); for(let i=0;i<10;i++) { const angle=i*Math.PI/5; const r=i%2 ? 5 : 13; const x=Math.cos(angle)*r; const y=Math.sin(angle)*r; if(i) ctx.lineTo(x,y); else ctx.moveTo(x,y); } ctx.closePath(); finish(); break;
    case 'bubble':
      ctx.globalAlpha=0.7; ctx.beginPath(); ctx.ellipse(0,0,12,10,0,0,Math.PI*2); finish(); ctx.globalAlpha=1; ctx.strokeStyle=palette.light; ctx.beginPath(); ctx.arc(-2,-1,6,Math.PI,Math.PI*1.5); ctx.stroke(); break;
    case 'paint':
      ctx.beginPath(); for(let i=0;i<12;i++) { const a=i*Math.PI/6; const r=i%2 ? 6 : 13; if(i) ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r); else ctx.moveTo(r,0); } ctx.closePath(); finish(); ctx.fillStyle=palette.light; ctx.beginPath(); ctx.ellipse(-3,-3,3,2,0,0,Math.PI*2); ctx.fill(); break;
    case 'slash':
      ctx.fillStyle=palette.light; ctx.beginPath(); ctx.moveTo(-14,-14); ctx.quadraticCurveTo(24,0,-14,14); ctx.quadraticCurveTo(6,0,-14,-14); finish(); break;
    case 'wave':
      ctx.strokeStyle=tint; for(let i=0;i<3;i++) { ctx.globalAlpha=1-i*0.2; ctx.lineWidth=4-i; ctx.beginPath(); ctx.ellipse(-i*9,0,10,14,-0.1,-1.1,1.1); ctx.stroke(); } break;
    case 'fist':
      polygon([[-12,-6],[-5,-6],[-5,-10],[8,-10],[14,-5],[14,5],[7,10],[-4,10],[-7,5],[-12,5]]); ctx.strokeStyle=palette.light; ctx.beginPath(); ctx.moveTo(1,-7); ctx.lineTo(1,-2); ctx.moveTo(6,-7); ctx.lineTo(6,-2); ctx.stroke(); break;
    case 'hook':
      ctx.strokeStyle=palette.light; ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(-16,0); ctx.lineTo(7,0); ctx.quadraticCurveTo(18,0,13,10); ctx.quadraticCurveTo(7,16,4,8); ctx.stroke(); ctx.fillStyle=tint; polygon([[3,8],[9,8],[4,3]]); break;
    case 'crystal':
      polygon([[-14,0],[-4,-9],[8,-7],[17,0],[8,7],[-4,9]]); ctx.strokeStyle=palette.light; ctx.beginPath(); ctx.moveTo(-4,-9); ctx.lineTo(2,0); ctx.lineTo(-4,9); ctx.moveTo(2,0); ctx.lineTo(17,0); ctx.stroke(); break;
    case 'orb':
      ctx.rotate(now*2); polygon([[15,0],[4,-5],[0,-13],[-4,-5],[-15,0],[-4,5],[0,13],[4,5]]); ctx.fillStyle=palette.light; polygon([[5,0],[0,-4],[-5,0],[0,4]]); break;
  }
  if (enhanced) { ctx.globalAlpha=0.75; ctx.strokeStyle=team; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-20,-11); ctx.lineTo(-11,-7); ctx.moveTo(-20,11); ctx.lineTo(-11,7); ctx.stroke(); }
  ctx.restore();
}