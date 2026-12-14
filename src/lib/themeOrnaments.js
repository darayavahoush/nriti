/**
 * Living Aesthetic SVG Ornaments for Textboxes, Cards & Sanctuary Composer.
 * Softly swaying leaves, curling vines, sakura twigs, starry constellations,
 * thorny roses, Victorian ferns, coastal palms & neon brackets tailored per mood.
 */

const ORNAMENT_SVGS = {
  monsoon: `
    <svg viewBox="0 0 132 88" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M4 82 C16 46, 44 22, 92 16 C108 14, 118 9, 127 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
      <path class="orn-stem" d="M28 48 C46 46, 62 56, 82 48" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-opacity="0.72"/>
      <path class="orn-leaf orn-l1" d="M22 52 C6 36, 16 14, 39 22 C35 37, 30 45, 22 52 Z" fill="var(--moss)" fill-opacity="0.48" stroke="currentColor" stroke-width="1.5"/>
      <path class="orn-leaf orn-l2" d="M52 29 C48 10, 72 2, 84 16 C75 26, 64 29, 52 29 Z" fill="var(--moss)" fill-opacity="0.4" stroke="currentColor" stroke-width="1.5"/>
      <path class="orn-leaf orn-l3" d="M76 20 C89 27, 102 42, 85 52 C74 42, 72 30, 76 20 Z" fill="var(--moss)" fill-opacity="0.34" stroke="currentColor" stroke-width="1.4"/>
      <path class="orn-drop" d="M40 27 C37 35, 37 41, 40 44 C43 41, 43 35, 40 27 Z" fill="#63dcd8"/>
      <circle class="orn-drop" cx="108" cy="14" r="3" fill="#8ef0ec"/>
    </svg>
  `,
  chaiwood: `
    <svg viewBox="0 0 136 90" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M5 84 C20 46, 48 24, 94 16 C112 13, 122 8, 130 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
      <path class="orn-leaf orn-l1" d="M20 54 C5 38, 13 15, 35 21 C32 37, 28 46, 20 54 Z" fill="var(--moss)" fill-opacity="0.54" stroke="currentColor" stroke-width="1.5"/>
      <path class="orn-leaf orn-l2" d="M49 30 C44 12, 66 3, 80 15 C69 25, 61 29, 49 30 Z" fill="var(--moss)" fill-opacity="0.46" stroke="currentColor" stroke-width="1.5"/>
      <path class="orn-leaf orn-l3" d="M78 21 C88 30, 102 43, 87 53 C75 43, 74 31, 78 21 Z" fill="var(--ochre)" fill-opacity="0.42" stroke="currentColor" stroke-width="1.4"/>
      <circle class="orn-bloom" cx="109" cy="14" r="5.5" fill="var(--ochre)" fill-opacity="0.88"/>
      <circle class="orn-bloom" cx="62" cy="43" r="3.8" fill="var(--ochre)" fill-opacity="0.72"/>
    </svg>
  `,
  kdrama: `
    <svg viewBox="0 0 136 90" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M5 82 C26 50, 56 32, 102 18 C115 14, 124 9, 130 6" stroke="#7c4764" stroke-width="2.6" stroke-linecap="round"/>
      <path class="orn-stem" d="M44 42 C60 44, 74 52, 89 48" stroke="#7c4764" stroke-width="1.6" stroke-linecap="round" stroke-opacity="0.72"/>
      <g class="orn-leaf orn-l1">
        <circle cx="38" cy="39" r="7" fill="#ff9ebb" fill-opacity="0.92"/>
        <circle cx="49" cy="34" r="6.5" fill="#ffc2d6" fill-opacity="0.94"/>
        <circle cx="44" cy="45" r="5.8" fill="#ff85ad" fill-opacity="0.92"/>
        <circle cx="34" cy="46" r="5" fill="#ffb8ce" fill-opacity="0.9"/>
        <circle cx="42" cy="40" r="2.8" fill="#ffe082"/>
      </g>
      <g class="orn-leaf orn-l2">
        <circle cx="84" cy="21" r="7.5" fill="#ffb0ca" fill-opacity="0.94"/>
        <circle cx="95" cy="17" r="6.2" fill="#ffd8e6" fill-opacity="0.95"/>
        <circle cx="90" cy="27" r="5.8" fill="#ff8db3" fill-opacity="0.92"/>
        <circle cx="89" cy="21" r="2.8" fill="#ffe082"/>
      </g>
      <ellipse class="orn-drop" cx="67" cy="54" rx="5.8" ry="3.4" transform="rotate(-24 67 54)" fill="#ff9cbd" fill-opacity="0.9"/>
      <ellipse class="orn-bloom" cx="114" cy="30" rx="4.5" ry="2.6" transform="rotate(18 114 30)" fill="#ffb8ce" fill-opacity="0.85"/>
    </svg>
  `,
  midnight: `
    <svg viewBox="0 0 112 72" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M8 62 L28 32 L58 26 L94 12" stroke="var(--ochre)" stroke-width="1.2" stroke-dasharray="3 3" stroke-opacity="0.72"/>
      <path class="orn-leaf orn-l1" d="M26 14 A10 10 0 1 0 38 26 A7.5 7.5 0 1 1 26 14 Z" fill="var(--ochre)" fill-opacity="0.85"/>
      <path class="orn-bloom" d="M58 18 L60 24 L66 26 L60 28 L58 34 L56 28 L50 26 L56 24 Z" fill="var(--ochre)"/>
      <path class="orn-leaf orn-l2" d="M94 6 L95.5 10.5 L100 12 L95.5 13.5 L94 18 L92.5 13.5 L88 12 L92.5 10.5 Z" fill="#fdf3d6"/>
      <circle cx="28" cy="32" r="2.2" fill="var(--ochre)"/>
      <circle cx="10" cy="60" r="1.8" fill="#fdf3d6" fill-opacity="0.7"/>
    </svg>
  `,
  fantasy: `
    <svg viewBox="0 0 118 78" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M6 70 C20 34, 48 18, 96 14" stroke="var(--ochre)" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M18 48 C34 40, 44 26, 62 28" stroke="var(--moss)" stroke-width="1.3" stroke-linecap="round" stroke-opacity="0.7"/>
      <g class="orn-leaf orn-l1">
        <ellipse cx="44" cy="28" rx="4" ry="8" fill="var(--moss)" fill-opacity="0.48"/>
        <ellipse cx="44" cy="38" rx="3" ry="6" fill="var(--ochre)" fill-opacity="0.52"/>
      </g>
      <g class="orn-leaf orn-l2">
        <ellipse cx="76" cy="22" rx="4" ry="8" fill="var(--moss)" fill-opacity="0.45"/>
        <ellipse cx="76" cy="32" rx="2.8" ry="5.5" fill="var(--ochre)" fill-opacity="0.6"/>
      </g>
      <circle class="orn-bloom" cx="95" cy="14" r="4" fill="var(--ochre)"/>
      <circle class="orn-drop" cx="28" cy="24" r="2.5" fill="#ffe6a3"/>
    </svg>
  `,
  goth: `
    <svg viewBox="0 0 112 74" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M6 68 C16 40, 36 22, 86 14" stroke="var(--moss)" stroke-width="1.8" stroke-linecap="round" stroke-opacity="0.75"/>
      <path d="M22 44 L15 39 L24 41 M44 27 L41 19 L49 25" stroke="var(--moss)" stroke-width="1.4" stroke-linecap="round"/>
      <g class="orn-leaf orn-l1">
        <circle cx="64" cy="18" r="8" fill="var(--madder)" fill-opacity="0.78" stroke="#f2cbd2" stroke-width="1"/>
        <path d="M60 18 C62 14, 67 14, 68 18 C67 21, 61 21, 60 18 Z" stroke="#23080e" stroke-width="1.2"/>
      </g>
      <path class="orn-leaf orn-l2" d="M28 42 C18 36, 20 24, 34 28 C33 36, 31 40, 28 42 Z" fill="var(--moss)" fill-opacity="0.28" stroke="var(--moss)" stroke-width="1.2"/>
      <circle class="orn-bloom" cx="92" cy="14" r="3" fill="var(--madder)"/>
    </svg>
  `,
  victorian: `
    <svg viewBox="0 0 114 74" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M6 66 L6 16 Q6 10 12 10 L92 10" stroke="var(--ochre)" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M14 54 L14 18 L52 18" stroke="var(--ochre)" stroke-width="1" stroke-opacity="0.65"/>
      <path class="orn-leaf orn-l1" d="M20 26 C26 12, 42 12, 42 22 C42 29, 32 32, 28 24" stroke="var(--moss)" stroke-width="1.6" fill="var(--moss)" fill-opacity="0.22" stroke-linecap="round"/>
      <path class="orn-leaf orn-l2" d="M56 16 C64 4, 78 6, 76 16 C75 23, 66 24, 64 17" stroke="var(--ochre)" stroke-width="1.4" fill="var(--ochre)" fill-opacity="0.2" stroke-linecap="round"/>
      <circle class="orn-bloom" cx="12" cy="12" r="3.2" fill="var(--ochre)"/>
    </svg>
  `,
  gta: `
    <svg viewBox="0 0 116 74" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M6 54 L6 12 L18 6 L94 6" stroke="var(--ochre)" stroke-width="2.2" stroke-linecap="square"/>
      <path d="M14 40 L14 16 L60 16" stroke="var(--moss)" stroke-width="1.6" stroke-linecap="square"/>
      <path class="orn-leaf orn-l1" d="M72 28 Q84 12 104 16 Q90 22 86 28 Q98 26 108 34 Q90 32 82 34 Z" fill="var(--moss)" fill-opacity="0.55"/>
      <circle class="orn-bloom" cx="18" cy="16" r="3" fill="var(--ochre)"/>
    </svg>
  `,
  vicedusk: `
    <svg viewBox="0 0 116 74" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M6 62 C26 32, 54 18, 98 16" stroke="var(--ochre)" stroke-width="1.8" stroke-linecap="round"/>
      <path class="orn-leaf orn-l1" d="M36 28 Q54 12 72 20 Q56 26 48 34 Q64 30 78 38 Q56 38 42 40 Z" fill="var(--moss)" fill-opacity="0.42" stroke="var(--moss)" stroke-width="1.2"/>
      <path class="orn-bloom" d="M84 16 A10 10 0 0 1 104 16 Z" fill="var(--ochre)" fill-opacity="0.72"/>
      <path d="M18 52 Q30 46 42 52 T66 52" stroke="var(--moss)" stroke-width="1.3" stroke-linecap="round" stroke-opacity="0.55"/>
    </svg>
  `,
  rdr: `
    <svg viewBox="0 0 128 84" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M6 74 C22 44, 48 22, 108 14" stroke="var(--ochre)" stroke-width="2.2" stroke-linecap="round"/>
      <path class="orn-leaf orn-l1" d="M26 46 Q18 28 32 22 Q38 34 34 44 M54 28 Q48 12 64 10 Q66 22 60 28" stroke="var(--moss)" stroke-width="2" fill="var(--moss)" fill-opacity="0.32" stroke-linecap="round"/>
      <rect class="orn-bloom" x="92" y="8" width="12" height="16" rx="3" stroke="var(--ochre)" stroke-width="1.8" fill="var(--ochre)" fill-opacity="0.45"/>
      <circle cx="98" cy="16" r="2.5" fill="#fff2c2"/>
    </svg>
  `,
  ghibli: `
    <svg viewBox="0 0 132 86" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M6 80 C24 44, 52 24, 114 14" stroke="#3f824e" stroke-width="2.2" stroke-linecap="round"/>
      <g class="orn-leaf orn-l1">
        <circle cx="34" cy="40" r="6" fill="#67b874" fill-opacity="0.68"/>
        <circle cx="44" cy="37" r="6" fill="#7ec98a" fill-opacity="0.72"/>
        <circle cx="39" cy="47" r="5.5" fill="#59a866" fill-opacity="0.68"/>
      </g>
      <g class="orn-leaf orn-l2">
        <circle cx="84" cy="20" r="5" fill="#fffaf0"/>
        <circle cx="92" cy="17" r="5" fill="#fffaf0"/>
        <circle cx="88" cy="24" r="5" fill="#fffaf0"/>
        <circle cx="88" cy="20" r="2.8" fill="#f5b841"/>
      </g>
      <circle class="orn-drop" cx="110" cy="16" r="3.5" fill="#fff6cc"/>
    </svg>
  `,
  cyberpunk: `
    <svg viewBox="0 0 124 78" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M6 60 L6 14 L20 6 L108 6" stroke="var(--moss)" stroke-width="2.2" stroke-linecap="square"/>
      <path d="M15 44 L15 16 L66 16" stroke="var(--ochre)" stroke-width="1.6" stroke-linecap="square"/>
      <rect class="orn-bloom" x="78" y="12" width="22" height="10" rx="2" stroke="var(--ochre)" stroke-width="1.6" fill="var(--ochre)" fill-opacity="0.32"/>
      <circle class="orn-drop" cx="20" cy="16" r="3" fill="var(--moss)"/>
    </svg>
  `,
};

/**
 * Returns compact HTML (no inter-tag whitespace/newlines so white-space:pre-wrap
 * containers stay compact) for two mirrored living SVG corner ornaments.
 */
export function buildOrnamentMarkup(theme = 'monsoon') {
  const svg = (ORNAMENT_SVGS[theme] || ORNAMENT_SVGS.monsoon).replace(/>\s+</g, '><').trim();
  return `<span class="theme-ornament orn-tl" aria-hidden="true">${svg}</span><span class="theme-ornament orn-br" aria-hidden="true">${svg}</span>`;
}

/**
 * Injects living mood ornaments inside any card/textbox element safely once.
 */
export function decorateWithOrnaments(el, theme = 'monsoon') {
  if (!el || el.querySelector(':scope > .theme-ornament')) return;
  el.classList.add('has-ornaments');
  el.insertAdjacentHTML('beforeend', buildOrnamentMarkup(theme));
}
