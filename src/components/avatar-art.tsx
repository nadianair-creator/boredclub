import { findAvatar, type Avatar } from '@/lib/avatars';

/** A cartoon profile picture drawn from the chosen key. Unknown or missing keys fall back to a neutral face. */
export function AvatarArt({ id, photo, size = 40, className }: { id: string | null | undefined; photo?: string | null; size?: number; className?: string }) {
  const avatar = findAvatar(id);
  if (photo) return <img src={photo} width={size} height={size} className={className} alt="Uploaded profile picture" loading="lazy" decoding="async" />;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} role="img" aria-label={avatar ? `${avatar.name} profile picture` : 'Profile picture'} focusable="false">
      <rect width="64" height="64" rx="16" fill={avatar?.bg ?? '#2a2140'} />
      {avatar ? <Face avatar={avatar} /> : <Fallback dark="#efe9ff" />}
    </svg>
  );
}

const Eye = ({ x, y, r = 4.5, dark }: { x: number; y: number; r?: number; dark: string }) => (
  <>
    <circle cx={x} cy={y} r={r} fill="#ffffff" />
    <circle cx={x + 1} cy={y + 1} r={r * 0.45} fill={dark} />
  </>
);

const Fallback = ({ dark }: { dark: string }) => (
  <>
    <circle cx="32" cy="34" r="16" fill="none" stroke={dark} strokeWidth="2.5" strokeDasharray="5 5" />
    <circle cx="26" cy="31" r="2.5" fill={dark} />
    <circle cx="38" cy="31" r="2.5" fill={dark} />
    <path d="M26 40 q6 5 12 0" fill="none" stroke={dark} strokeWidth="2.5" strokeLinecap="round" />
  </>
);

function Face({ avatar }: { avatar: Avatar }) {
  const { fur, dark, accent } = avatar;
  switch (avatar.id) {
    case 'fox':
      return <>
        <path d="M19 23 L14 6 L31 16 Z" fill={fur} />
        <path d="M45 23 L50 6 L33 16 Z" fill={fur} />
        <circle cx="32" cy="37" r="18" fill={fur} />
        <path d="M32 47 L23 39 L41 39 Z" fill={accent} />
        <Eye x={25} y={34} dark={dark} />
        <Eye x={39} y={34} dark={dark} />
        <circle cx="32" cy="43" r="2.6" fill={dark} />
      </>;
    case 'cat':
      return <>
        <path d="M19 21 L16 8 L29 16 Z" fill={fur} />
        <path d="M45 21 L48 8 L35 16 Z" fill={fur} />
        <circle cx="32" cy="37" r="17" fill={fur} />
        <Eye x={25} y={34} dark={dark} />
        <Eye x={39} y={34} dark={dark} />
        <path d="M32 40 l-3 3 h6 Z" fill={dark} />
        <path d="M14 38 h8 M14 43 h8 M50 38 h-8 M50 43 h-8" stroke={dark} strokeWidth="1.6" strokeLinecap="round" />
      </>;
    case 'bear':
      return <>
        <circle cx="18" cy="21" r="7" fill={fur} />
        <circle cx="46" cy="21" r="7" fill={fur} />
        <circle cx="32" cy="37" r="18" fill={fur} />
        <ellipse cx="32" cy="43" rx="9" ry="7" fill={accent} />
        <Eye x={25} y={33} dark={dark} />
        <Eye x={39} y={33} dark={dark} />
        <circle cx="32" cy="41" r="2.8" fill={dark} />
      </>;
    case 'robot':
      return <>
        <line x1="32" y1="19" x2="32" y2="11" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="32" cy="9" r="3.2" fill={accent} />
        <rect x="15" y="19" width="34" height="31" rx="8" fill={fur} />
        <rect x="21" y="28" width="9" height="7" rx="2.5" fill={dark} />
        <rect x="34" y="28" width="9" height="7" rx="2.5" fill={dark} />
        <rect x="25" y="41" width="14" height="3.5" rx="1.75" fill={dark} />
        <rect x="11" y="28" width="4" height="12" rx="2" fill={accent} />
        <rect x="49" y="28" width="4" height="12" rx="2" fill={accent} />
      </>;
    case 'ghost':
      return <>
        <path d="M15 51 V31 a17 17 0 0 1 34 0 v20 l-5.7 -6 -5.6 6 -5.7 -6 -5.6 6 -5.7 -6 Z" fill={fur} />
        <ellipse cx="25" cy="32" rx="3.4" ry="5" fill={dark} />
        <ellipse cx="39" cy="32" rx="3.4" ry="5" fill={dark} />
        <ellipse cx="32" cy="43" rx="4" ry="3" fill={dark} />
      </>;
    case 'frog':
      return <>
        <circle cx="22" cy="19" r="8" fill={fur} />
        <circle cx="42" cy="19" r="8" fill={fur} />
        <ellipse cx="32" cy="39" rx="19" ry="15" fill={fur} />
        <circle cx="22" cy="19" r="4.2" fill="#ffffff" />
        <circle cx="22.8" cy="20" r="2" fill={dark} />
        <circle cx="42" cy="19" r="4.2" fill="#ffffff" />
        <circle cx="42.8" cy="20" r="2" fill={dark} />
        <path d="M20 41 q12 9 24 0" fill="none" stroke={dark} strokeWidth="2.6" strokeLinecap="round" />
      </>;
    case 'octo':
      return <>
        <path d="M14 40 a18 18 0 0 1 36 0 v6 l-4.5 6 -4.5 -6 -4.5 6 -4.5 -6 -4.5 6 -4.5 -6 -4.5 6 -4.5 -6 Z" fill={fur} />
        <Eye x={25} y={33} r={5} dark={dark} />
        <Eye x={39} y={33} r={5} dark={dark} />
        <path d="M27 42 q5 4 10 0" fill="none" stroke={dark} strokeWidth="2.4" strokeLinecap="round" />
      </>;
    case 'owl':
      return <>
        <path d="M15 24 l7 -10 4 10 Z" fill={fur} />
        <path d="M49 24 l-7 -10 -4 10 Z" fill={fur} />
        <circle cx="32" cy="37" r="18" fill={fur} />
        <circle cx="24" cy="34" r="8.5" fill="#ffffff" />
        <circle cx="40" cy="34" r="8.5" fill="#ffffff" />
        <circle cx="24" cy="34" r="3.6" fill={dark} />
        <circle cx="40" cy="34" r="3.6" fill={dark} />
        <path d="M32 39 l-4 6 h8 Z" fill={accent} />
      </>;
    case 'dino':
      return <>
        <path d="M20 22 l4 -9 4 9 Z" fill={accent} />
        <path d="M30 18 l4 -9 4 9 Z" fill={accent} />
        <path d="M40 22 l4 -9 4 9 Z" fill={accent} />
        <ellipse cx="30" cy="37" rx="18" ry="16" fill={fur} />
        <ellipse cx="42" cy="43" rx="11" ry="8" fill={fur} />
        <Eye x={25} y={33} r={5} dark={dark} />
        <circle cx="47" cy="40" r="1.8" fill={dark} />
        <path d="M36 48 q6 3 12 -1" fill="none" stroke={dark} strokeWidth="2.2" strokeLinecap="round" />
      </>;
    case 'alien':
      return <>
        <line x1="25" y1="16" x2="21" y2="7" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        <line x1="39" y1="16" x2="43" y2="7" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        <circle cx="21" cy="6" r="2.6" fill={accent} />
        <circle cx="43" cy="6" r="2.6" fill={accent} />
        <ellipse cx="32" cy="36" rx="16" ry="20" fill={fur} />
        <ellipse cx="25" cy="35" rx="5" ry="8.5" fill={dark} transform="rotate(-14 25 35)" />
        <ellipse cx="39" cy="35" rx="5" ry="8.5" fill={dark} transform="rotate(14 39 35)" />
        <path d="M28 48 q4 3 8 0" fill="none" stroke={dark} strokeWidth="2.2" strokeLinecap="round" />
      </>;
    case 'panda':
      return <>
        <circle cx="18" cy="21" r="7" fill={dark} />
        <circle cx="46" cy="21" r="7" fill={dark} />
        <circle cx="32" cy="37" r="18" fill={fur} />
        <ellipse cx="25" cy="34" rx="6" ry="7.5" fill={dark} transform="rotate(-16 25 34)" />
        <ellipse cx="39" cy="34" rx="6" ry="7.5" fill={dark} transform="rotate(16 39 34)" />
        <circle cx="25" cy="34" r="2.6" fill="#ffffff" />
        <circle cx="39" cy="34" r="2.6" fill="#ffffff" />
        <circle cx="32" cy="44" r="3" fill={dark} />
      </>;
    case 'tiger':
      return <>
        <circle cx="18" cy="21" r="6.5" fill={fur} />
        <circle cx="46" cy="21" r="6.5" fill={fur} />
        <circle cx="32" cy="37" r="18" fill={fur} />
        <path d="M15 28 h7 M15 35 h7 M49 28 h-7 M49 35 h-7" stroke={dark} strokeWidth="2.6" strokeLinecap="round" />
        <ellipse cx="32" cy="44" rx="9" ry="7" fill={accent} />
        <Eye x={25} y={33} dark={dark} />
        <Eye x={39} y={33} dark={dark} />
        <path d="M32 41 l-3 3 h6 Z" fill={dark} />
      </>;
    default:
      return <Fallback dark={dark} />;
  }
}
