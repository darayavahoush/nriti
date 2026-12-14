/**
 * Pure die-cut illustrated stickers for all 9 Nriti mood worlds.
 * Same 8 positions & calming roles across every theme, while each sticker carries
 * custom theme motifs (starry sparkles in Starry Night, raindrops in Monsoon,
 * neon glow in GTA, bats/crimson wax in Goth, fairy sparkles in Fantasy,
 * brass filigree in Victorian, sakura in Seoul Dusk, botanical details in Chai & Sunset).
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
    motif: 'rain',
    sub: {
      plant: 'Rain-kissed fern · Untangle thoughts',
      mug: 'Steaming chai cup · 1-min breathe',
      radio: 'Rainy-day radio · Sleep music & voice',
      mirror: 'Misted brass mirror · Kindness & mirror care',
      cushion: 'Indigo floor bolster · Relax shoulders',
      window: 'Rainy louver window · Sounds & switch room',
      postcard: 'Monsoon postcard · 2-min check-in',
      door: 'Warm lantern door · Real therapists & 14416',
    },
  },
  midnight: {
    shell: '#0c152e',
    shellLight: '#243a72',
    accent: '#f6c25b',
    accentSoft: '#a7e2c1',
    cream: '#fcf5e6',
    ink: '#080e1f',
    glass: '#1f3263',
    liquid: '#d99848',
    motif: 'stars',
    sub: {
      plant: 'Starlit jasmine pot · Untangle thoughts',
      mug: 'Starry chamomile cup · 1-min breathe',
      radio: 'Celestial turntable · Sleep music & voice',
      mirror: 'Constellation mirror · Kindness & mirror care',
      cushion: 'Velvet star bolster · Relax shoulders',
      window: 'Shooting-star sky · Sounds & switch room',
      postcard: 'Astrology star-chart · 2-min check-in',
      door: 'Moonlit sanctuary door · Real therapists & 14416',
    },
  },
  fantasy: {
    shell: '#2c184c',
    shellLight: '#6b3e96',
    accent: '#ffd085',
    accentSoft: '#eaafff',
    cream: '#fff5ff',
    ink: '#1a0c30',
    glass: '#8a5ec2',
    liquid: '#e06fa0',
    motif: 'fairy',
    sub: {
      plant: 'Wisteria blossom pot · Untangle thoughts',
      mug: 'Enchanted potion mug · 1-min breathe',
      radio: 'Music-box harp deck · Sleep music & voice',
      mirror: 'Elven filigree mirror · Kindness & mirror care',
      cushion: 'Velvet throne pillow · Relax shoulders',
      window: 'Fairy-lantern arch · Sounds & switch room',
      postcard: 'Wax-sealed letter · 2-min check-in',
      door: 'Glow conservatory door · Real therapists & 14416',
    },
  },
  goth: {
    shell: '#19101a',
    shellLight: '#3c1828',
    accent: '#c92a42',
    accentSoft: '#c8c4d4',
    cream: '#f2eaec',
    ink: '#09060a',
    glass: '#2b1e30',
    liquid: '#8e1b2d',
    motif: 'goth',
    sub: {
      plant: 'Black-rose urn · Untangle thoughts',
      mug: 'Spiced hibiscus goblet · 1-min breathe',
      radio: 'Antique gramophone · Sleep music & voice',
      mirror: 'Gothic arch mirror · Kindness & mirror care',
      cushion: 'Crimson velvet pouf · Relax shoulders',
      window: 'Moonlit lancet window · Sounds & switch room',
      postcard: 'Crimson tarot card · 2-min check-in',
      door: 'Candelabra archway · Real therapists & 14416',
    },
  },
  victorian: {
    shell: '#1b3123',
    shellLight: '#385c42',
    accent: '#c68a2e',
    accentSoft: '#dfbe78',
    cream: '#fbf3e0',
    ink: '#1f1612',
    glass: '#7e9c84',
    liquid: '#8c3b2f',
    motif: 'brass',
    sub: {
      plant: 'Ornate brass fern · Untangle thoughts',
      mug: 'Porcelain Earl Grey cup · 1-min breathe',
      radio: 'Brass parlour horn · Sleep music & voice',
      mirror: 'Gilded parlour cameo · Kindness & mirror care',
      cushion: 'Damask parlour cushion · Relax shoulders',
      window: 'Leaded conservatory glass · Sounds & switch room',
      postcard: 'Pressed-fern botanical · 2-min check-in',
      door: 'Mahogany study door · Real therapists & 14416',
    },
  },
  gta: {
    shell: '#190b38',
    shellLight: '#561b70',
    accent: '#ff2e9f',
    accentSoft: '#2de2e6',
    cream: '#fff5fe',
    ink: '#100622',
    glass: '#2de2e6',
    liquid: '#ff7b54',
    motif: 'neon',
    sub: {
      plant: 'Neon Vice palm pot · Untangle thoughts',
      mug: 'Chrome neon iced cup · 1-min breathe',
      radio: 'Leonida boombox · Sleep music & voice',
      mirror: 'Retro synth mirror · Kindness & mirror care',
      cushion: 'Sunset pinstripe pouf · Relax shoulders',
      window: 'Vice palm boulevard · Sounds & switch room',
      postcard: 'Ocean Drive postcard · 2-min check-in',
      door: 'Neon Diner doorway · Real therapists & 14416',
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
    motif: 'sakura',
    sub: {
      plant: 'Sakura twig pot · Untangle thoughts',
      mug: 'Warm matcha latte · 1-min breathe',
      radio: 'Pastel cassette player · Sleep music & voice',
      mirror: 'Glow cafe mirror · Kindness & mirror care',
      cushion: 'Plush peach cushion · Relax shoulders',
      window: 'Seoul rooftop dusk · Sounds & switch room',
      postcard: 'Seoul Polaroid · 2-min check-in',
      door: 'Glowing cafe door · Real therapists & 14416',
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
    motif: 'sunset',
    sub: {
      plant: 'Coastal palm pot · Untangle thoughts',
      mug: 'Sunset hibiscus tea · 1-min breathe',
      radio: 'Beachside hi-fi · Sleep music & voice',
      mirror: 'Scalloped shell mirror · Kindness & mirror care',
      cushion: 'Coral terrace pillow · Relax shoulders',
      window: 'Ocean sunset arch · Sounds & switch room',
      postcard: 'Coastline stamp card · 2-min check-in',
      door: 'Breezy balcony door · Real therapists & 14416',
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
    motif: 'leaf',
    sub: {
      plant: 'Brass tulsi pot · Untangle thoughts',
      mug: 'Warm masala chai · 1-min breathe',
      radio: 'Teakwood transistor · Sleep music & voice',
      mirror: 'Carved teak mirror · Kindness & mirror care',
      cushion: 'Block-print bolster · Relax shoulders',
      window: 'Sunlit study pane · Sounds & switch room',
      postcard: 'Botanical diary card · 2-min check-in',
      door: 'Sunlit garden door · Real therapists & 14416',
    },
  },
  rdr: {
    shell: '#2b1912',
    shellLight: '#693924',
    accent: '#e08238',
    accentSoft: '#e8c474',
    cream: '#fbf0dc',
    ink: '#1a0e08',
    glass: '#965c3b',
    liquid: '#8a391b',
    motif: 'brass',
    sub: {
      plant: 'Canyon sagebrush pot · Untangle thoughts',
      mug: 'Campfire coffee tin · 1-min breathe',
      radio: 'Frontier harmonica deck · Sleep music & voice',
      mirror: 'Saddle brass mirror · Kindness & mirror care',
      cushion: 'Woven ranch blanket · Relax shoulders',
      window: 'Timber twilight porch · Sounds & switch room',
      postcard: 'Ledger field note · 2-min check-in',
      door: 'Lantern cabin door · Real therapists & 14416',
    },
  },
  ghibli: {
    shell: '#25523b',
    shellLight: '#589c68',
    accent: '#e89d3c',
    accentSoft: '#7cc7e8',
    cream: '#fffdf2',
    ink: '#1c3827',
    glass: '#b2dfec',
    liquid: '#72b878',
    motif: 'leaf',
    sub: {
      plant: 'Clover wildflower pot · Untangle thoughts',
      mug: 'Sunlit honey tea cup · 1-min breathe',
      radio: 'Woodland music box · Sleep music & voice',
      mirror: 'Daisy cottage mirror · Kindness & mirror care',
      cushion: 'Meadow linen bolster · Relax shoulders',
      window: 'Cloudy valley window · Sounds & switch room',
      postcard: 'Pressed clover note · 2-min check-in',
      door: 'Green hillside cottage · Real therapists & 14416',
    },
  },
  cyberpunk: {
    shell: '#0d1828',
    shellLight: '#1c3e5e',
    accent: '#ffa23a',
    accentSoft: '#2de2e6',
    cream: '#eefaff',
    ink: '#070c16',
    glass: '#2de2e6',
    liquid: '#e04f5f',
    motif: 'neon',
    sub: {
      plant: 'Terrarium bonsai · Untangle thoughts',
      mug: 'Steaming ramen ceramic · 1-min breathe',
      radio: 'Alleyway deck player · Sleep music & voice',
      mirror: 'Amber neon glass · Kindness & mirror care',
      cushion: 'Ramen booth bolster · Relax shoulders',
      window: 'Rainy neon Tokyo glass · Sounds & switch room',
      postcard: 'Night-shift metro pass · 2-min check-in',
      door: 'Shelter ramen doorway · Real therapists & 14416',
    },
  },
};

function themeDecor(motif, s) {
  if (motif === 'stars') {
    return `
      <path d="M16 20l2-5 2 5 5 2-5 2-2 5-2-5-5-2Z" fill="${s.accent}"/>
      <circle cx="71" cy="21" r="2.6" fill="${s.cream}"/>
      <circle cx="66" cy="68" r="2" fill="${s.accentSoft}"/>
      <path d="M72 60l1.4-3.6 1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4Z" fill="${s.accent}"/>
    `;
  }
  if (motif === 'fairy') {
    return `
      <path d="M16 22l1.8-4.5 1.8 4.5 4.5 1.8-4.5 1.8-1.8 4.5-1.8-4.5-4.5-1.8Z" fill="${s.accentSoft}"/>
      <circle cx="72" cy="24" r="3" fill="${s.accent}"/>
      <circle cx="19" cy="64" r="2.2" fill="${s.accent}"/>
    `;
  }
  if (motif === 'goth') {
    return `
      <path d="M12 22c3-4 6-4 8 0 2-4 5-4 8 0-4 2-6 4-8 2-2 2-4 0-8-2Z" fill="${s.ink}" stroke="${s.accentSoft}" stroke-width="1.2"/>
      <circle cx="72" cy="22" r="2.8" fill="${s.accent}"/>
      <path d="M68 62a5 5 0 1 0 5 6 4 4 0 0 1-5-6Z" fill="${s.accentSoft}"/>
    `;
  }
  if (motif === 'neon') {
    return `
      <path d="M14 22l3-6 3 6" stroke="${s.accentSoft}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="72" cy="20" r="3.4" fill="${s.accent}" stroke="${s.cream}" stroke-width="1.4"/>
      <rect x="65" y="64" width="10" height="3" rx="1.5" fill="${s.accentSoft}"/>
    `;
  }
  if (motif === 'rain') {
    return `
      <path d="M17 17c0 3-3 6-3 8a3 3 0 0 0 6 0c0-2-3-5-3-8Z" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="1.2"/>
      <path d="M72 22c0 2.5-2.5 5-2.5 6.8a2.5 2.5 0 0 0 5 0c0-1.8-2.5-4.3-2.5-6.8Z" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="1.2"/>
    `;
  }
  if (motif === 'sakura') {
    return `
      <circle cx="17" cy="22" r="3.4" fill="${s.accent}"/>
      <circle cx="72" cy="26" r="2.8" fill="${s.accentSoft}"/>
      <circle cx="68" cy="65" r="2.4" fill="${s.accent}"/>
    `;
  }
  if (motif === 'brass') {
    return `
      <circle cx="16" cy="20" r="2.6" fill="${s.accent}" stroke="${s.ink}" stroke-width="1.4"/>
      <circle cx="72" cy="20" r="2.6" fill="${s.accent}" stroke="${s.ink}" stroke-width="1.4"/>
    `;
  }
  return `
    <circle cx="17" cy="21" r="2.4" fill="${s.accentSoft}"/>
    <circle cx="71" cy="23" r="2.4" fill="${s.accent}"/>
  `;
}

export function getStickerArt(id, theme = 'monsoon') {
  const s = THEME_SKINS[theme] || THEME_SKINS.monsoon;
  const sub = s.sub[id] || '';
  const spark = themeDecor(s.motif, s);

  const svgs = {
    plant: `<svg viewBox="0 0 88 88" aria-hidden="true">
      ${spark}
      <path d="M27 52h34l-5 21H32z" fill="${s.accent}" stroke="${s.ink}" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="24" y="46" width="40" height="8" rx="3" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="2.5"/>
      <path d="M44 46c-2-14-14-24-23-21 5 10 13 17 23 21Z" fill="${s.shellLight}" stroke="${s.ink}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M44 46c2-16 15-26 24-22-5 11-14 18-24 22Z" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M44 46c-4-18 0-32 4-36 5 11 4 24-4 36Z" fill="${s.shellLight}" stroke="${s.ink}" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="31" cy="25" r="3.4" fill="${s.motif === 'goth' ? s.accent : s.motif === 'stars' ? s.accent : s.cream}"/>
      <circle cx="57" cy="24" r="2.8" fill="${s.accentSoft}"/>
    </svg>`,

    mug: `<svg viewBox="0 0 88 88" aria-hidden="true">
      ${spark}
      <path d="M32 23c-2-5 4-9 1-14M44 21c-2-5 4-9 1-14M55 24c-2-5 4-9 1-14" stroke="${s.cream}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M23 34h36v26c0 9-8 14-18 14s-18-5-18-14V34Z" fill="${s.motif === 'stars' ? s.shellLight : s.motif === 'goth' ? s.shell : s.cream}" stroke="${s.ink}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M59 40h6a7 7 0 0 1 0 14h-6" fill="none" stroke="${s.ink}" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="41" cy="35" rx="16" ry="4.8" fill="${s.liquid}" stroke="${s.ink}" stroke-width="2.2"/>
      ${
        s.motif === 'stars'
          ? `<path d="M41 44l1.8 4.4 4.6.4-3.5 3 1 4.5-3.9-2.4-3.9 2.4 1-4.5-3.5-3 4.6-.4Z" fill="${s.accent}"/>`
          : s.motif === 'goth'
            ? `<path d="M41 45c2-3 5-3 6 0 1 3-3 6-6 9-3-3-7-6-6-9 1-3 4-3 6 0Z" fill="${s.accent}"/>`
            : `<path d="M30 51c6 4 16 4 22 0" fill="none" stroke="${s.accent}" stroke-width="3" stroke-linecap="round"/>`
      }
    </svg>`,

    radio: `<svg viewBox="0 0 88 88" aria-hidden="true">
      ${spark}
      <line x1="26" y1="30" x2="62" y2="14" stroke="${s.ink}" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="62" cy="14" r="3.6" fill="${s.accent}" stroke="${s.ink}" stroke-width="2"/>
      <rect x="14" y="30" width="60" height="42" rx="10" fill="${s.shellLight}" stroke="${s.ink}" stroke-width="2.6"/>
      <rect x="21" y="38" width="28" height="24" rx="6" fill="${s.cream}" stroke="${s.ink}" stroke-width="2.2"/>
      <circle cx="35" cy="50" r="7" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="2"/>
      <circle cx="35" cy="50" r="2.3" fill="${s.ink}"/>
      <circle cx="61" cy="44" r="5" fill="${s.accent}" stroke="${s.ink}" stroke-width="2.2"/>
      <rect x="54" y="54" width="14" height="7" rx="3" fill="${s.cream}" stroke="${s.ink}" stroke-width="2"/>
    </svg>`,

    mirror: `<svg viewBox="0 0 88 88" aria-hidden="true">
      ${spark}
      <path d="M24 72V40a20 20 0 0 1 40 0v32H24Z" fill="${s.accent}" stroke="${s.ink}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M29 67V40a15 15 0 0 1 30 0v27H29Z" fill="${s.glass}" stroke="${s.ink}" stroke-width="2.2"/>
      <path d="M35 36l12-12M36 47l16-16" stroke="${s.cream}" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>
      ${
        s.motif === 'stars'
          ? `<path d="M46 43a7 7 0 1 0 7 8 5.5 5.5 0 0 1-7-8Z" fill="${s.accent}"/>`
          : `<path d="M44 48c2-4 7-4 8 0 1 4-4 8-8 11-4-3-9-7-8-11 1-4 6-4 8 0Z" fill="${s.cream}" opacity="0.94"/>`
      }
    </svg>`,

    cushion: `<svg viewBox="0 0 88 88" aria-hidden="true">
      ${spark}
      <path d="M16 46c0-11 10-18 28-18s28 7 28 18c0 12-10 20-28 20S16 58 16 46Z" fill="${s.accent}" stroke="${s.ink}" stroke-width="2.6"/>
      <path d="M25 46c6 4 14 6 19 6s13-2 19-6" fill="none" stroke="${s.cream}" stroke-width="2.4" stroke-linecap="round" opacity="0.82"/>
      <circle cx="44" cy="46" r="4.8" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="2"/>
      <circle cx="15" cy="48" r="3.6" fill="${s.cream}" stroke="${s.ink}" stroke-width="2"/>
      <circle cx="73" cy="48" r="3.6" fill="${s.cream}" stroke="${s.ink}" stroke-width="2"/>
    </svg>`,

    window: `<svg viewBox="0 0 88 88" aria-hidden="true">
      ${spark}
      <rect x="16" y="16" width="56" height="54" rx="${s.motif === 'goth' ? 24 : 10}" fill="${s.shell}" stroke="${s.ink}" stroke-width="2.6"/>
      <rect x="21" y="21" width="46" height="44" rx="${s.motif === 'goth' ? 20 : 6}" fill="${s.glass}" stroke="${s.ink}" stroke-width="2"/>
      ${
        s.motif === 'rain'
          ? `<path d="M30 30l-4 10M43 27l-4 11M56 32l-4 10M35 46l-4 11M52 47l-4 11" stroke="${s.cream}" stroke-width="2.4" stroke-linecap="round"/>`
          : s.motif === 'neon' || s.motif === 'sunset'
            ? `<circle cx="44" cy="44" r="10" fill="${s.accent}"/><path d="M21 51h46" stroke="${s.cream}" stroke-width="2.2"/>`
            : s.motif === 'stars' || s.motif === 'goth' || s.motif === 'fairy'
              ? `<path d="M47 28a10 10 0 1 0 10 12 8 8 0 0 1-10-12Z" fill="${s.accent}"/><circle cx="32" cy="34" r="2.2" fill="${s.cream}"/><circle cx="38" cy="52" r="2" fill="${s.cream}"/>`
              : `<circle cx="53" cy="33" r="6" fill="${s.accentSoft}"/><path d="M24 55l12-11 9 8 10-7 9 10" fill="none" stroke="${s.cream}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
      }
      <line x1="44" y1="21" x2="44" y2="65" stroke="${s.ink}" stroke-width="2.2"/>
      <line x1="21" y1="43" x2="67" y2="43" stroke="${s.ink}" stroke-width="2.2"/>
      <rect x="12" y="68" width="64" height="7" rx="3" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="2.2"/>
    </svg>`,

    postcard: `<svg viewBox="0 0 88 88" aria-hidden="true">
      ${spark}
      <rect x="13" y="21" width="62" height="46" rx="6" transform="rotate(-4 44 44)" fill="${s.cream}" stroke="${s.ink}" stroke-width="2.6"/>
      <rect x="19" y="27" width="26" height="33" rx="3" transform="rotate(-4 44 44)" fill="${s.shellLight}" stroke="${s.ink}" stroke-width="2"/>
      <circle cx="31" cy="39" r="6" fill="${s.accent}"/>
      <rect x="53" y="27" width="14" height="16" rx="2" transform="rotate(-4 44 44)" fill="${s.accentSoft}" stroke="${s.ink}" stroke-width="1.8"/>
      <path d="M51 49h17M51 56h13" stroke="${s.ink}" stroke-width="2.3" stroke-linecap="round" transform="rotate(-4 44 44)"/>
    </svg>`,

    door: `<svg viewBox="0 0 88 88" aria-hidden="true">
      ${spark}
      <path d="M24 73V34a20 20 0 0 1 40 0v39H24Z" fill="${s.shellLight}" stroke="${s.ink}" stroke-width="2.6"/>
      <path d="M29 73V36a15 15 0 0 1 30 0v37H29Z" fill="${s.accent}" stroke="${s.ink}" stroke-width="2.2"/>
      <circle cx="44" cy="36" r="7" fill="${s.cream}" opacity="0.92"/>
      <circle cx="53" cy="54" r="3" fill="${s.ink}"/>
      <path d="M44 11v5M32 15l3 4M56 15l-3 4" stroke="${s.accentSoft}" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`,
  };

  return {
    svg: svgs[id] || svgs.plant,
    sub,
  };
}
