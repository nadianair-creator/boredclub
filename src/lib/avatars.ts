/** The profile pictures a player can choose from in the Arena. Pure data, safe in the browser and on the server. */
export type Avatar = { id: string; name: string; bg: string; fur: string; dark: string; accent: string };

export const AVATARS: Avatar[] = [
  { id: 'fox', name: 'Fox', bg: '#3a2352', fur: '#ff8a3d', dark: '#2a1a3a', accent: '#fff1e0' },
  { id: 'cat', name: 'Cat', bg: '#23305c', fur: '#8fb7ff', dark: '#1b2440', accent: '#ffe0ef' },
  { id: 'bear', name: 'Bear', bg: '#3d2a1e', fur: '#c98a52', dark: '#241610', accent: '#f6e2c8' },
  { id: 'robot', name: 'Robot', bg: '#12303a', fur: '#9fb6c6', dark: '#0c1f26', accent: '#4de1c1' },
  { id: 'ghost', name: 'Ghost', bg: '#2a1f45', fur: '#e8e6ff', dark: '#1a1330', accent: '#a48bff' },
  { id: 'frog', name: 'Frog', bg: '#1d3a28', fur: '#6fd07a', dark: '#122418', accent: '#fff0a8' },
  { id: 'octo', name: 'Octopus', bg: '#123048', fur: '#ff6fa5', dark: '#0b1e2e', accent: '#ffd6e6' },
  { id: 'owl', name: 'Owl', bg: '#33261a', fur: '#d9a86c', dark: '#1f160e', accent: '#fff3d6' },
  { id: 'dino', name: 'Dino', bg: '#1c3a34', fur: '#5fd0b0', dark: '#102420', accent: '#ffe07a' },
  { id: 'alien', name: 'Alien', bg: '#241a3d', fur: '#a8f06a', dark: '#160f26', accent: '#ff7ae0' },
  { id: 'panda', name: 'Panda', bg: '#2b2b3a', fur: '#f4f4f8', dark: '#171722', accent: '#3a3a4a' },
  { id: 'tiger', name: 'Tiger', bg: '#3a2020', fur: '#ffa53d', dark: '#241212', accent: '#fff4e6' },
];

export const PROFILE_PHOTO_BUCKET = 'profile-pictures';
export const PROFILE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;

const BY_ID = new Map(AVATARS.map(avatar => [avatar.id, avatar]));

/** The picture with this key, or null when the key is unknown or nothing was chosen yet. */
export function findAvatar(id: string | null | undefined): Avatar | null {
  return id ? BY_ID.get(id) ?? null : null;
}

/** Every key the Arena will accept as a profile picture. */
export const avatarIds = AVATARS.map(avatar => avatar.id);
