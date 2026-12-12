// art.js — inline SVG art: bold simple shapes, high contrast, no external files.

function svg(inner, vb) {
  return `<svg viewBox="${vb || '0 0 100 100'}" aria-hidden="true">${inner}</svg>`;
}

export const ENEMY_ART = {
  acolyte: svg(`<path d="M50 8 L78 34 L84 92 L16 92 L22 34 Z" fill="#2e4a6b"/><circle cx="50" cy="38" r="14" fill="#d9c9a8"/><path d="M50 24 L62 38 L50 52 L38 38 Z" fill="#1b2f47"/><circle cx="44" cy="38" r="2.6" fill="#ffd98a"/><circle cx="56" cy="38" r="2.6" fill="#ffd98a"/><path d="M30 92 Q50 74 70 92 L70 100 L30 100 Z" fill="#3f6d9e" opacity="0.7"/>`),
  hound: svg(`<ellipse cx="50" cy="58" rx="30" ry="20" fill="#5a3423"/><path d="M72 44 L92 54 L74 62 Z" fill="#6e4029"/><circle cx="80" cy="50" r="3" fill="#ffb347"/><path d="M30 40 L38 22 L46 40 Z" fill="#4a2b1c"/><path d="M48 38 L56 20 L64 38 Z" fill="#4a2b1c"/><path d="M28 74 L24 92 L34 92 L36 76 Z" fill="#4a2b1c"/><path d="M64 74 L62 92 L72 92 L72 76 Z" fill="#4a2b1c"/><path d="M22 52 Q8 46 10 34 Q20 40 26 46 Z" fill="#ff8a3c"/><circle cx="42" cy="54" r="4" fill="#ff8a3c" opacity="0.85"/><circle cx="58" cy="62" r="3" fill="#ff8a3c" opacity="0.7"/>`),
  wraith: svg(`<path d="M50 6 Q76 20 74 48 Q72 72 84 90 L64 82 L52 94 L40 82 L22 90 Q32 70 28 46 Q26 18 50 6 Z" fill="#8fa8c8" opacity="0.92"/><circle cx="42" cy="38" r="4" fill="#10233d"/><circle cx="58" cy="38" r="4" fill="#10233d"/><path d="M42 56 Q50 62 58 56" stroke="#10233d" stroke-width="3" fill="none"/><path d="M50 14 L58 26 L50 38 L42 26 Z" fill="#ffd98a"/>`),
  shade: svg(`<path d="M50 10 L80 30 L76 92 L24 92 L20 30 Z" fill="#3a3f6e"/><circle cx="50" cy="34" r="13" fill="#c9cdea"/><ellipse cx="50" cy="44" rx="5" ry="7" fill="#23264a"/><circle cx="45" cy="32" r="2.4" fill="#23264a"/><circle cx="55" cy="32" r="2.4" fill="#23264a"/><path d="M28 92 Q50 78 72 92" stroke="#8fa8ff" stroke-width="3" fill="none"/>`),
  thief: svg(`<path d="M50 10 L76 30 L80 92 L20 92 L24 30 Z" fill="#274d3d"/><circle cx="50" cy="34" r="13" fill="#d9b48a"/><path d="M36 32 Q50 26 64 32 L64 40 Q50 35 36 40 Z" fill="#132c22"/><rect x="66" y="48" width="16" height="22" rx="3" fill="#ffd98a"/><path d="M74 48 L74 42" stroke="#ffd98a" stroke-width="3"/><circle cx="45" cy="36" r="2.2" fill="#132c22"/><circle cx="55" cy="36" r="2.2" fill="#132c22"/>`),
  tollkeeper: svg(`<path d="M50 6 L80 26 L86 92 L14 92 L20 26 Z" fill="#5b4a2f"/><circle cx="50" cy="34" r="14" fill="#e3cf9f"/><path d="M38 22 Q50 12 62 22 L60 30 Q50 24 40 30 Z" fill="#c9a227"/><circle cx="44" cy="34" r="2.4" fill="#2b2110"/><circle cx="56" cy="34" r="2.4" fill="#2b2110"/><path d="M50 50 L66 66 L50 82 L34 66 Z" fill="#c9a227"/><circle cx="50" cy="66" r="4" fill="#5b4a2f"/>`),
  knight: svg(`<path d="M50 8 L78 24 L84 92 L16 92 L22 24 Z" fill="#35506e"/><path d="M38 14 L62 14 L66 40 L50 50 L34 40 Z" fill="#9db8d4"/><path d="M40 30 L60 30" stroke="#1d3249" stroke-width="4"/><path d="M50 54 L62 70 L50 86 L38 70 Z" fill="#6fa8d8"/><path d="M78 44 L92 30 L94 66 L80 72 Z" fill="#7fa6c9"/>`),
  golem: svg(`<rect x="24" y="22" width="52" height="46" rx="10" fill="#e8dcc0"/><circle cx="42" cy="40" r="4" fill="#8a6d2f"/><circle cx="58" cy="40" r="4" fill="#8a6d2f"/><path d="M40 56 Q50 62 60 56" stroke="#8a6d2f" stroke-width="3" fill="none"/><path d="M30 22 Q50 8 70 22 L66 30 Q50 20 34 30 Z" fill="#ff8a3c"/><rect x="30" y="68" width="12" height="24" fill="#d9cba6"/><rect x="58" y="68" width="12" height="24" fill="#d9cba6"/><path d="M24 34 L10 58 L20 62 L28 46 Z" fill="#d9cba6"/><path d="M76 34 L90 58 L80 62 L72 46 Z" fill="#d9cba6"/>`),
  captain: svg(`<path d="M50 8 L80 26 L86 92 L14 92 L20 26 Z" fill="#6e3b2e"/><circle cx="50" cy="34" r="14" fill="#d9a878"/><path d="M34 24 Q50 12 66 24 L64 31 Q50 23 36 31 Z" fill="#8a4a2a"/><circle cx="44" cy="34" r="2.4" fill="#2b1408"/><circle cx="56" cy="34" r="2.4" fill="#2b1408"/><path d="M50 52 L64 68 L50 84 L36 68 Z" fill="#d97b4a"/><path d="M72 52 L90 40 L88 66 Z" fill="#b8c4cc"/>`),
  warden: svg(`<path d="M50 4 L84 22 L90 94 L10 94 L16 22 Z" fill="#4a3566"/><circle cx="50" cy="32" r="15" fill="#d9c9e8"/><path d="M36 20 Q50 8 64 20 L62 28 Q50 20 38 28 Z" fill="#c9a227"/><circle cx="44" cy="32" r="2.6" fill="#ff5a3c"/><circle cx="56" cy="32" r="2.6" fill="#ff5a3c"/><path d="M50 48 L70 68 L50 88 L30 68 Z" fill="#c9a227"/><circle cx="50" cy="68" r="5" fill="#4a3566"/>`),
  champion: svg(`<path d="M50 4 L84 22 L90 94 L10 94 L16 22 Z" fill="#1f4d5e"/><path d="M36 12 L64 12 L68 40 L50 52 L32 40 Z" fill="#a8d4e0"/><path d="M40 28 L60 28" stroke="#0f2c38" stroke-width="4"/><path d="M50 56 L66 72 L50 90 L34 72 Z" fill="#4ac8d9"/><path d="M80 40 L96 24 L96 66 L82 72 Z" fill="#7fd4e3"/>`),
  mother: svg(`<path d="M50 2 L86 20 L92 96 L8 96 L14 20 Z" fill="#3d2b52"/><path d="M50 10 Q70 22 68 44 L64 62 L36 62 L32 44 Q30 22 50 10 Z" fill="#c9a227"/><circle cx="43" cy="38" r="3.4" fill="#2b1a08"/><circle cx="57" cy="38" r="3.4" fill="#2b1a08"/><path d="M40 52 Q50 58 60 52" stroke="#2b1a08" stroke-width="3" fill="none"/><circle cx="50" cy="72" r="7" fill="#ffd98a"/><path d="M22 30 Q14 50 22 70" stroke="#ffd98a" stroke-width="3" fill="none"/><path d="M78 30 Q86 50 78 70" stroke="#ffd98a" stroke-width="3" fill="none"/>`),
};

export const INTENT_ICONS = {
  attack: svg(`<path d="M20 80 L66 34 L74 26 L82 18 L84 32 L76 40 L30 84 Z" fill="#ff6b4a"/><path d="M18 72 L28 82 L22 88 L12 78 Z" fill="#ffd98a"/>`),
  ward: svg(`<path d="M50 10 L82 22 L82 48 Q82 76 50 92 Q18 76 18 48 L18 22 Z" fill="#6fa8d8"/><path d="M50 22 L70 30 L70 48 Q70 66 50 78 Q30 66 30 48 L30 30 Z" fill="#a8cdf0"/>`),
  buff: svg(`<path d="M50 12 L60 40 L90 40 L66 58 L74 88 L50 70 L26 88 L34 58 L10 40 L40 40 Z" fill="#ffd98a"/>`),
  debuff: svg(`<path d="M50 88 Q26 62 26 40 Q26 18 50 10 Q74 18 74 40 Q74 62 50 88 Z" fill="#b07fd4"/><circle cx="50" cy="44" r="8" fill="#2b1440"/>`),
  mixed: svg(`<path d="M18 82 L60 40 L70 30 L78 22 L80 36 L70 46 L28 86 Z" fill="#ff6b4a"/><path d="M66 66 Q56 50 66 38 Q76 50 66 66 Z" fill="#b07fd4"/>`),
};

export const NODE_ICONS = {
  battle: svg(`<path d="M22 78 L64 36 L72 28 L80 20 L82 34 L74 42 L32 82 Z" fill="#ff6b4a"/><path d="M78 78 L36 36 L28 28 L20 20 L18 34 L26 42 L68 82 Z" fill="#ffd98a"/>`),
  elite: svg(`<path d="M50 8 L62 36 L92 36 L68 54 L76 86 L50 68 L24 86 L32 54 L8 36 L38 36 Z" fill="#ff5a3c"/><circle cx="50" cy="50" r="8" fill="#ffd98a"/>`),
  rest: svg(`<path d="M50 14 Q66 36 60 54 Q72 44 70 64 Q68 84 50 88 Q32 84 30 64 Q28 44 40 54 Q34 36 50 14 Z" fill="#ffb347"/><path d="M50 52 Q58 62 54 72 Q50 80 44 72 Q42 60 50 52 Z" fill="#ffe3a8"/>`),
  shop: svg(`<circle cx="50" cy="50" r="34" fill="#c9a227"/><circle cx="50" cy="50" r="26" fill="#ffd98a"/><path d="M42 36 L58 36 L54 50 L58 64 L42 64 L46 50 Z" fill="#8a6d1f"/>`),
  event: svg(`<path d="M38 30 Q38 14 52 14 Q66 14 66 28 Q66 38 56 42 Q50 45 50 54" stroke="#8fd4ff" stroke-width="9" fill="none"/><circle cx="50" cy="74" r="7" fill="#8fd4ff"/>`),
  treasure: svg(`<rect x="16" y="40" width="68" height="44" rx="6" fill="#8a5a2a"/><path d="M16 46 Q50 22 84 46 L84 40 Q50 14 16 40 Z" fill="#c98a3c"/><rect x="44" y="48" width="12" height="16" fill="#ffd98a"/><circle cx="50" cy="56" r="3" fill="#8a5a2a"/>`),
  boss: svg(`<path d="M50 10 Q72 24 70 46 L76 66 L24 66 L30 46 Q28 24 50 10 Z" fill="#c9a227"/><circle cx="50" cy="76" r="8" fill="#ffd98a"/><path d="M38 30 Q50 22 62 30" stroke="#8a6d1f" stroke-width="4" fill="none"/>`),
};

export const CARD_ICONS = {
  attack: svg(`<path d="M22 78 L64 36 L72 28 L80 20 L82 34 L74 42 L32 82 Z" fill="#ff6b4a"/><path d="M18 72 L28 82 L22 88 L12 78 Z" fill="#ffd98a"/>`),
  skill: svg(`<path d="M50 10 L82 22 L82 48 Q82 76 50 92 Q18 76 18 48 L18 22 Z" fill="#6fa8d8"/><path d="M50 22 L70 30 L70 48 Q70 66 50 78 Q30 66 30 48 L30 30 Z" fill="#a8cdf0"/>`),
  power: svg(`<path d="M50 8 L60 38 L92 38 L66 56 L76 88 L50 68 L24 88 L34 56 L8 38 L40 38 Z" fill="#ffd98a"/><circle cx="50" cy="50" r="7" fill="#ff8a3c"/>`),
};

export const LANTERN_ICON = svg(`<rect x="36" y="18" width="28" height="44" rx="6" fill="#ffd98a"/><rect x="42" y="26" width="16" height="28" rx="4" fill="#ffb347"/><path d="M50 34 Q56 44 50 52 Q44 44 50 34 Z" fill="#fff3c9"/><path d="M42 18 Q50 8 58 18" stroke="#ffd98a" stroke-width="4" fill="none"/><rect x="40" y="62" width="20" height="5" fill="#c9a227"/>`);
export const LANTERN_DIM = svg(`<rect x="36" y="18" width="28" height="44" rx="6" fill="#4a5568"/><rect x="42" y="26" width="16" height="28" rx="4" fill="#2e3748"/><path d="M42 18 Q50 8 58 18" stroke="#4a5568" stroke-width="4" fill="none"/><rect x="40" y="62" width="20" height="5" fill="#3a4356"/>`);
export const BEARER_ART = svg(`<path d="M50 10 L76 30 L80 94 L20 94 L24 30 Z" fill="#7a4a22"/><circle cx="50" cy="34" r="13" fill="#f0d0a0"/><path d="M36 28 Q50 18 64 28 L62 36 Q50 28 38 36 Z" fill="#3d2810"/><circle cx="45" cy="35" r="2.2" fill="#2b1a08"/><circle cx="55" cy="35" r="2.2" fill="#2b1a08"/><rect x="68" y="44" width="18" height="26" rx="3" fill="#ffd98a"/><path d="M77 52 Q82 60 77 66 Q72 60 77 52 Z" fill="#ffb347"/>`);

export function relicIcon(icon) {
  const shapes = {
    wick: `<rect x="42" y="20" width="16" height="44" rx="4" fill="#ffd98a"/><path d="M50 30 Q56 40 50 48 Q44 40 50 30 Z" fill="#ff8a3c"/>`,
    salt: `<path d="M50 14 L78 44 L50 88 L22 44 Z" fill="#e8f4ff"/><path d="M50 14 L62 44 L50 88 L38 44 Z" fill="#b8d9f5"/>`,
    clapper: `<circle cx="50" cy="58" r="20" fill="#c9a227"/><rect x="46" y="14" width="8" height="28" fill="#8a6d1f"/>`,
    heart: `<path d="M50 84 Q20 58 20 36 Q20 18 36 18 Q46 18 50 28 Q54 18 64 18 Q80 18 80 36 Q80 58 50 84 Z" fill="#ff8a7a"/>`,
    rope: `<path d="M50 12 Q66 30 50 48 Q34 66 50 86" stroke="#d9b36a" stroke-width="8" fill="none"/>`,
    pocket: `<path d="M26 30 L74 30 L68 82 L32 82 Z" fill="#6e4029"/><circle cx="50" cy="52" r="10" fill="#ff8a3c"/>`,
    coin: `<circle cx="50" cy="50" r="32" fill="#c9a227"/><circle cx="50" cy="50" r="23" fill="#ffd98a"/>`,
    oil: `<path d="M50 12 Q74 42 74 60 Q74 82 50 82 Q26 82 26 60 Q26 42 50 12 Z" fill="#ffb347"/>`,
    token: `<circle cx="50" cy="50" r="30" fill="#b07fd4"/><path d="M50 30 L58 44 L72 44 L60 54 L64 70 L50 60 L36 70 L40 54 L28 44 L42 44 Z" fill="#ffe3a8"/>`,
    splinter: `<path d="M50 10 L62 50 L50 90 L38 50 Z" fill="#ffd98a"/><path d="M50 24 L56 50 L50 76 L44 50 Z" fill="#fff3c9"/>`,
    lens: `<circle cx="50" cy="50" r="28" fill="#8fd4ff" opacity="0.85"/><circle cx="42" cy="42" r="8" fill="#e8f8ff"/>`,
    key: `<circle cx="38" cy="38" r="16" fill="none" stroke="#ffd98a" stroke-width="8"/><path d="M50 50 L82 82 M68 68 L80 62 M76 76 L88 70" stroke="#ffd98a" stroke-width="8"/>`,
  };
  return svg(shapes[icon] || shapes.coin);
}

export function statusIcon(kind) {
  if (kind === 'scorch') return `<span class="pip pip-scorch" title="Scorch: burns at enemy turn start">S</span>`;
  if (kind === 'dim') return `<span class="pip pip-dim" title="Dim: deals 25% less damage">D</span>`;
  if (kind === 'exposed') return `<span class="pip pip-exposed" title="Exposed: takes 50% more damage">X</span>`;
  if (kind === 'ward') return `<span class="pip pip-ward" title="Ward: absorbs damage">W</span>`;
  if (kind === 'strength') return `<span class="pip pip-strength" title="Strength: extra attack damage">+</span>`;
  return '';
}
