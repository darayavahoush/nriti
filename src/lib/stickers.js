/**
 * Theme-adaptive die-cut illustrated stickers for Nriti's interactive room.
 * The 8 sticker positions & purposes stay identical across every mood theme so
 * users never lose muscle memory, while each sticker's palette and details
 * adapt seamlessly to the active scenery.
 */

const THEME_SKINS = {
  monsoon: {
    shell: '#103c3f',
    shellLight: '#21696b',
    accent: '#f4b860',
    accentSoft: '#7dd3c8',
    cream: '#f7f2e7',
    ink: '#0d2629',
    glass: '#86c6cc',
    liquid: '#c9763b',
    sub: {
      plant: 'Monsoon fern',
      mug: 'Warm chai cup',
      radio: 'Rainy-day radio',
      mirror: 'Brass verandah mirror',
      cushion: 'Indigo floor bolster',
      window: 'Rain & sounds',
      postcard: 'Vintage postcard',
      door: 'Lantern doorway',
    },
  },
  kdrama: {
    shell: '#2d1942',
    shellLight: '#6b3e82',
    accent: '#ff708d',
    accentSoft: '#ffc272',
    cream: '#fff5fa',
    ink: '#211033',
    glass: '#dba8f5',
    liquid: '#72b878',
    sub: {
      plant: 'Cherry blossom pot',
      mug: 'Warm matcha cup',
      radio: 'Pastel cassette deck',
      mirror: 'Glow vanity mirror',
      cushion: 'Plush velvet pillow',
      window: 'Twilight skyline',
      postcard: 'Seoul snapshot',
      door: 'Neon cafe door',
    },
  },
  vicedusk: {
    shell: '#1b1b44',
    shellLight: '#287a82',
    accent: '#ff7b54',
    accentSoft: '#ffd166',
    cream: '#fff6f0',
    ink: '#171538',
    glass: '#ff9d76',
    liquid: '#e84a70',
    sub: {
      plant: 'Coastal palm pot',
      mug: 'Sunset hibiscus cup',
      radio: 'Retro synth deck',
      mirror: 'Scalloped shell mirror',
      cushion: 'Coral terrace pouf',
      window: 'Sunset bay view',
      postcard: 'Coastal stamp card',
      door: 'Sunset archway',
    },
  },
  chaiwood: {
    shell: '#183a2d',
    shellLight: '#36684f',
    accent: '#e07a3f',
    accentSoft: '#f2b863',
    cream: '#fff9ed',
    ink: '#1d2d23',
    glass: '#c8e4cf',
    liquid: '#b8622a',
    sub: {
      plant: 'Brass tulsi pot',
      mug: 'Brass chai cup',
      radio: 'Teakwood transistor',
      mirror: 'Carved teak mirror',
      cushion: 'Cotton diwan pillow',
      window: 'Sunlit glass pane',
      postcard: 'Pressed-leaf card',
      door: 'Garden teak door',
    },
  },
  midnight: {
    shell: '#0d152b',
    shellLight: '#253660',
    accent: '#f2b459',
    accentSoft: '#88c9a1',
    cream: '#f7f1e3',
    ink: '#090e1c',
    glass: '#4c67a1',
    liquid: '#d99848',
    sub: {
      plant: 'Moonlit jasmine pot',
      mug: 'Chamomile honey mug',
      radio: 'Candlelit vinyl player',
      mirror: 'Moonbeam oval mirror',
      cushion: 'Velvet star bolster',
      window: 'Starry crescent sky',
      postcard: 'Star-chart card',
      door: 'Warm sanctuary door',
    },
  },
};

export const STICKER_DEFS = [
  { id: 'plant', slot: 'tl', label: 'Untangle thoughts', action: 'journal' },
  { id: 'window', slot: 'tc', label: 'Sounds & room', action: 'scenery' },
  { id: 'mirror', slot: 'tr', label: 'Mirror & kindness', action: 'mirror' },
  { id: 'mug', slot: 'ml', label: '1-min breathe', action: 'breathe' },
  { id: 'radio', slot: 'mr', label: 'Sleep & voice', action: 'sleep' },
  { id: 'cushion', slot: 'bl', label: 'Relax muscles', action: 'relax' },
  { id: 'postcard', slot: 'bc', label: '2-min check-in', action: 'checkin' },
  { id: 'door', slot: 'br', label: 'Real therapists', action: 'help' },
];

export function getStickerArt(id, theme = 'monsoon') {
  const s = THEME_SKINS[theme] || THEME_SKINS.monsoon;
  const sub = s.sub[id] || '';

  const svgs = {
    plant: `<svg viewBox="0 0 88 88" aria-hidden="true">
      <ellipse cx="44" cy="76" rx="22" ry="5" fill="${s.ink}" opacity="0.22"/>
      <path d="M27 52h34l-5 21H32z" fill="${s.accent}" stroke="${s.ink}" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="24" y="46" width="40" height="8" rx="3" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="2.5"/>
      <path d="M44 46c-2-14-14-24-23-21 5 10 13 17 23 21Z" fill="${s.shellLight}" stroke="${s.ink}" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M44 46c2-16 15-26 24-22-5 11-14 18-24 22Z" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M44 46c-4-18 0-32 4-36 5 11 4 24-4 36Z" fill="${s.shellLight}" stroke="${s.ink}" stroke-width="2.3" stroke-linejoin="round"/>
      <circle cx="29" cy="22" r="3" fill="${theme === 'kdrama' ? s.accent : s.cream}"/>
      <circle cx="58" cy="21" r="2.6" fill="${theme === 'kdrama' ? s.accent : s.accentSoft}"/>
    </svg>`,

    mug: `<svg viewBox="0 0 88 88" aria-hidden="true">
      <ellipse cx="42" cy="75" rx="23" ry="5" fill="${s.ink}" opacity="0.22"/>
      <path d="M31 24c-2-5 4-9 1-14M44 22c-2-5 4-9 1-14M56 25c-2-5 4-9 1-14" stroke="${s.cream}" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.88"/>
      <path d="M23 34h36v26c0 9-8 14-18 14s-18-5-18-14V34Z" fill="${s.cream}" stroke="${s.ink}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M59 40h6a7 7 0 0 1 0 14h-6" fill="none" stroke="${s.ink}" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="41" cy="35" rx="16" ry="4.8" fill="${s.liquid}" stroke="${s.ink}" stroke-width="2.2"/>
      <path d="M30 50c6 4 16 4 22 0" fill="none" stroke="${s.accent}" stroke-width="3" stroke-linecap="round"/>
    </svg>`,

    radio: `<svg viewBox="0 0 88 88" aria-hidden="true">
      <line x1="26" y1="30" x2="62" y2="14" stroke="${s.ink}" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="62" cy="14" r="3.5" fill="${s.accent}" stroke="${s.ink}" stroke-width="2"/>
      <rect x="14" y="30" width="60" height="42" rx="10" fill="${s.shellLight}" stroke="${s.ink}" stroke-width="2.6"/>
      <rect x="21" y="38" width="28" height="24" rx="6" fill="${s.cream}" stroke="${s.ink}" stroke-width="2.2"/>
      <circle cx="35" cy="50" r="7" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="2"/>
      <circle cx="35" cy="50" r="2.2" fill="${s.ink}"/>
      <circle cx="61" cy="44" r="5" fill="${s.accent}" stroke="${s.ink}" stroke-width="2.2"/>
      <rect x="54" y="54" width="14" height="7" rx="3" fill="${s.cream}" stroke="${s.ink}" stroke-width="2"/>
    </svg>`,

    mirror: `<svg viewBox="0 0 88 88" aria-hidden="true">
      <ellipse cx="44" cy="77" rx="18" ry="4.5" fill="${s.ink}" opacity="0.22"/>
      <path d="M24 72V40a20 20 0 0 1 40 0v32H24Z" fill="${s.accent}" stroke="${s.ink}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M29 67V40a15 15 0 0 1 30 0v27H29Z" fill="${s.glass}" stroke="${s.ink}" stroke-width="2.2"/>
      <path d="M35 36l12-12M36 47l16-16" stroke="${s.cream}" stroke-width="2.6" stroke-linecap="round" opacity="0.78"/>
      <path d="M44 48c2-4 7-4 8 0 1 4-4 8-8 11-4-3-9-7-8-11 1-4 6-4 8 0Z" fill="${s.cream}" opacity="0.92"/>
    </svg>`,

    cushion: `<svg viewBox="0 0 88 88" aria-hidden="true">
      <ellipse cx="44" cy="72" rx="28" ry="6" fill="${s.ink}" opacity="0.22"/>
      <path d="M16 46c0-11 10-18 28-18s28 7 28 18c0 12-10 20-28 20S16 58 16 46Z" fill="${s.accent}" stroke="${s.ink}" stroke-width="2.6"/>
      <path d="M25 46c6 4 14 6 19 6s13-2 19-6" fill="none" stroke="${s.cream}" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>
      <circle cx="44" cy="46" r="4.5" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="2"/>
      <circle cx="15" cy="48" r="3.5" fill="${s.cream}" stroke="${s.ink}" stroke-width="2"/>
      <circle cx="73" cy="48" r="3.5" fill="${s.cream}" stroke="${s.ink}" stroke-width="2"/>
    </svg>`,

    window: `<svg viewBox="0 0 88 88" aria-hidden="true">
      <rect x="16" y="16" width="56" height="54" rx="10" fill="${s.shell}" stroke="${s.ink}" stroke-width="2.6"/>
      <rect x="21" y="21" width="46" height="44" rx="6" fill="${s.glass}" stroke="${s.ink}" stroke-width="2"/>
      ${
        theme === 'monsoon'
          ? `<path d="M30 30l-4 10M43 27l-4 11M56 32l-4 10M35 46l-4 11M52 47l-4 11" stroke="${s.cream}" stroke-width="2.3" stroke-linecap="round"/>`
          : theme === 'vicedusk'
            ? `<circle cx="44" cy="44" r="10" fill="${s.accent}"/><path d="M21 51h46" stroke="${s.cream}" stroke-width="2.2"/>`
            : theme === 'midnight'
              ? `<path d="M47 28a10 10 0 1 0 10 12 8 8 0 0 1-10-12Z" fill="${s.accent}"/><circle cx="32" cy="34" r="2" fill="${s.cream}"/><circle cx="38" cy="52" r="1.8" fill="${s.cream}"/>`
              : `<circle cx="53" cy="33" r="6" fill="${s.accentSoft}"/><path d="M24 55l12-11 9 8 10-7 9 10" fill="none" stroke="${s.cream}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
      }
      <line x1="44" y1="21" x2="44" y2="65" stroke="${s.ink}" stroke-width="2.2"/>
      <line x1="21" y1="43" x2="67" y2="43" stroke="${s.ink}" stroke-width="2.2"/>
      <rect x="12" y="68" width="64" height="7" rx="3" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="2.2"/>
    </svg>`,

    postcard: `<svg viewBox="0 0 88 88" aria-hidden="true">
      <rect x="13" y="21" width="62" height="46" rx="6" transform="rotate(-4 44 44)" fill="${s.cream}" stroke="${s.ink}" stroke-width="2.6"/>
      <rect x="19" y="27" width="26" height="33" rx="3" transform="rotate(-4 44 44)" fill="${s.shellLight}" stroke="${s.ink}" stroke-width="2"/>
      <circle cx="31" cy="39" r="6" fill="${s.accent}"/>
      <rect x="53" y="27" width="14" height="16" rx="2" transform="rotate(-4 44 44)" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="1.8"/>
      <path d="M51 49h17M51 56h13" stroke="${s.ink}" stroke-width="2.3" stroke-linecap="round" transform="rotate(-4 44 44)"/>
    </svg>`,

    door: `<svg viewBox="0 0 88 88" aria-hidden="true">
      <ellipse cx="44" cy="76" rx="24" ry="5" fill="${s.ink}" opacity="0.22"/>
      <path d="M24 73V34a20 20 0 0 1 40 0v39H24Z" fill="${s.shellLight}" stroke="${s.ink}" stroke-width="2.6"/>
      <path d="M29 73V36a15 15 0 0 1 30 0v37H29Z" fill="${s.accent}" stroke="${s.ink}" stroke-width="2.2"/>
      <circle cx="44" cy="36" r="7" fill="${s.cream}" opacity="0.9"/>
      <circle cx="53" cy="54" r="3" fill="${s.ink}"/>
      <path d="M44 12v5M32 16l3 4M56 16l-3 4" stroke="${s.accentSoft}" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`,
  };

  return {
    svg: svgs[id] || svgs.plant,
    sub,
  };
}
