/**
 * Living Aesthetic SVG Ornaments for Textboxes, Cards & Sanctuary Composer.
 * Softly swaying leaves, curling vines, sakura twigs, starry constellations,
 * thorny roses, Victorian ferns, coastal palms & neon brackets tailored per mood.
 */

const ORNAMENT_SVGS = {
  monsoon: `
    <svg viewBox="0 0 110 74" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M6 68 C16 40, 38 22, 76 16 C88 14, 98 11, 105 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <path class="orn-leaf orn-l1" d="M22 46 C10 34, 18 16, 36 22 C32 34, 29 41, 22 46 Z" fill="var(--moss)" fill-opacity="0.34" stroke="currentColor" stroke-width="1.5"/>
      <path class="orn-leaf orn-l2" d="M46 28 C44 12, 62 4, 72 16 C64 25, 56 27, 46 28 Z" fill="var(--moss)" fill-opacity="0.28" stroke="currentColor" stroke-width="1.5"/>
      <path class="orn-leaf orn-l3" d="M68 18 C78 24, 90 36, 76 44 C66 36, 65 26, 68 18 Z" fill="var(--moss)" fill-opacity="0.24" stroke="currentColor" stroke-width="1.4"/>
      <path class="orn-drop" d="M36 25 C34 31, 34 36, 36 39 C38 36, 38 31, 36 25 Z" fill="#8be8e5"/>
    </svg>
  `,
  chaiwood: `
    <svg viewBox="0 0 116 76" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M4 70 C18 42, 40 24, 76 18 C92 15, 102 10, 110 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <path class="orn-leaf orn-l1" d="M18 48 C6 36, 12 18, 30 22 C28 36, 25 42, 18 48 Z" fill="var(--moss)" fill-opacity="0.42" stroke="currentColor" stroke-width="1.5"/>
      <path class="orn-leaf orn-l2" d="M42 29 C38 14, 56 6, 68 16 C59 24, 52 28, 42 29 Z" fill="var(--moss)" fill-opacity="0.35" stroke="currentColor" stroke-width="1.5"/>
      <path class="orn-leaf orn-l3" d="M68 20 C76 28, 88 38, 76 46 C66 38, 65 28, 68 20 Z" fill="var(--ochre)" fill-opacity="0.3" stroke="currentColor" stroke-width="1.4"/>
      <circle class="orn-bloom" cx="92" cy="14" r="4.5" fill="var(--ochre)" fill-opacity="0.72"/>
      <circle class="orn-bloom" cx="56" cy="38" r="3" fill="var(--ochre)" fill-opacity="0.55"/>
    </svg>
  `,
  kdrama: `
    <svg viewBox="0 0 116 76" fill="none" aria-hidden="true">
      <path class="orn-stem" d="M5 68 C22 44, 46 30, 86 18 C97 14, 104 10, 110 7" stroke="#7c4764" stroke-width="2.1" stroke-linecap="round"/>
      <g class="orn-leaf orn-l1">
        <circle cx="34" cy="34" r="5" fill="#ffa8c2" fill-opacity="0.85"/>
        <circle cx="42" cy="30" r="4.5" fill="#ffc4d6" fill-opacity="0.9"/>
        <circle cx="39" cy="38" r="4" fill="#ff8fb1" fill-opacity="0.85"/>
        <circle cx="38" cy="34" r="2" fill="#ffe082"/>
      </g>
      <g class="orn-leaf orn-l2">
        <circle cx="72" cy="20" r="5.5" fill="#ffb8ce" fill-opacity="0.88"/>
        <circle cx="80" cy="17" r="4.5" fill="#ffd6e3" fill-opacity="0.9"/>
        <circle cx="76" cy="24" r="4" fill="#ff94b6" fill-opacity="0.85"/>
        <circle cx="76" cy="20" r="2" fill="#ffe082"/>
      </g>
      <ellipse class="orn-drop" cx="58" cy="44" rx="4.5" ry="2.6" transform="rotate(-25 58 44)" fill="#ffb4ca" fill-opacity="0.78"/>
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
