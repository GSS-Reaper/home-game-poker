// Flat, friendly SVG portraits generated from each character's look spec, so a face always
// matches the name (sex, age, hair, skin, glasses, beard, hat, shirt colour).
const SKIN = ['#f6d7c3', '#eac2a1', '#d9a47f', '#b97f58', '#8d5a3b', '#5e3b27'];
const SKIN_SHADE = ['#e9c3ab', '#dcae89', '#c68f6a', '#a36c48', '#784a30', '#4c2f1f'];

let UID = 0;
export function portrait(look = {}, size = 64, opts = {}) {
  const u = 'p' + (UID++);
  const s = Math.max(0, Math.min(5, look.skin ?? 1));
  const skin = SKIN[s], shade = SKIN_SHADE[s];
  const hc = look.hairColor ?? '#3b2a1e';
  const old = (look.age ?? 40) > 60;
  const f = look.sex === 'f';
  const hair = look.hair ?? 'short';
  const shirt = look.shirt ?? '#4a6fa5';
  const parts = [];
  // background disc
  parts.push(`<defs><radialGradient id="${u}b" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#5a4636"/><stop offset="1" stop-color="${opts.bg ?? '#1a1410'}"/></radialGradient>
    <radialGradient id="${u}s" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${skin}"/><stop offset=".75" stop-color="${skin}"/><stop offset="1" stop-color="${shade}"/></radialGradient>
    <linearGradient id="${u}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shirt}"/><stop offset="1" stop-color="#000" stop-opacity=".9"/></linearGradient></defs>`);
  parts.push(`<circle cx="50" cy="50" r="50" fill="url(#${u}b)"/>`);
  // hair behind head
  if (hair === 'long') parts.push(`<path d="M24 46 Q22 20 50 16 Q78 20 76 46 L80 86 Q50 96 20 86 Z" fill="${hc}"/>`);
  if (hair === 'braids') parts.push(`<path d="M26 44 Q24 18 50 16 Q76 18 74 44 L78 90 L68 90 L66 60 L34 60 L32 90 L22 90 Z" fill="${hc}"/>`);
  if (hair === 'curly' && f) parts.push(`<g fill="${hc}">${[[30, 34], [40, 24], [52, 21], [64, 25], [72, 35], [26, 48], [76, 49], [28, 60], [74, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11"/>`).join('')}</g>`);
  if (hair === 'bob') parts.push(`<path d="M25 50 Q22 20 50 17 Q78 20 75 50 L76 66 Q66 70 62 62 L38 62 Q34 70 24 66 Z" fill="${hc}"/>`);
  // shoulders / shirt
  parts.push(`<path d="M14 100 Q16 76 38 72 L62 72 Q84 76 86 100 Z" fill="url(#${u}c)"/>`);
  parts.push(`<path d="M42 72 L50 82 L58 72 Z" fill="${shade}"/>`);
  // neck + head
  parts.push(`<rect x="43" y="58" width="14" height="16" rx="5" fill="${shade}"/>`);
  parts.push(`<ellipse cx="50" cy="44" rx="${f ? 19 : 20}" ry="${f ? 22 : 23}" fill="url(#${u}s)"/>`);
  parts.push(`<path d="M36 64 Q50 70 64 64 Q58 68 50 68 Q42 68 36 64 Z" fill="${shade}" opacity=".5"/>`);
  // ears
  parts.push(`<ellipse cx="${f ? 31 : 30}" cy="46" rx="3.5" ry="5" fill="${shade}"/><ellipse cx="${f ? 69 : 70}" cy="46" rx="3.5" ry="5" fill="${shade}"/>`);
  // hair on top
  if (hair === 'short' || hair === 'buzz') parts.push(`<path d="M30 40 Q30 19 50 19 Q70 19 70 40 Q66 28 50 28 Q34 28 30 40 Z" fill="${hc}" ${hair === 'buzz' ? 'opacity=".7"' : ''}/>`);
  if (hair === 'side') parts.push(`<path d="M30 42 Q28 18 52 19 Q72 21 70 40 Q62 26 44 30 Q36 32 30 42 Z" fill="${hc}"/>`);
  if (hair === 'slick') parts.push(`<path d="M30 38 Q32 17 52 18 Q71 20 70 38 Q60 24 30 38 Z" fill="${hc}"/>`);
  if (hair === 'bald') parts.push(`<path d="M30 46 Q29 36 33 34 L33 46 Z M70 46 Q71 36 67 34 L67 46 Z" fill="${hc}"/>`);
  if (hair === 'curly' && !f) parts.push(`<g fill="${hc}">${[[34, 30], [42, 24], [52, 22], [62, 25], [68, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8"/>`).join('')}</g>`);
  if (hair === 'long' || hair === 'braids' || hair === 'bob' || (hair === 'curly' && f)) parts.push(`<path d="M31 40 Q34 22 50 22 Q66 22 69 40 Q60 30 50 31 Q40 30 31 40 Z" fill="${hc}"/>`);
  if (hair === 'bun') parts.push(`<circle cx="50" cy="16" r="9" fill="${hc}"/><path d="M30 42 Q30 20 50 21 Q70 20 70 42 Q64 28 50 29 Q36 28 30 42 Z" fill="${hc}"/>`);
  // eyes & brows
  const ey = 45;
  parts.push(`<ellipse cx="42" cy="${ey}" rx="2.2" ry="2.6" fill="#2a1d18"/><ellipse cx="58" cy="${ey}" rx="2.2" ry="2.6" fill="#2a1d18"/>`);
  parts.push(`<path d="M37 ${ey - 6} Q42 ${ey - 9} 46 ${ey - 6}" stroke="${old ? '#9a948c' : hc}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M54 ${ey - 6} Q58 ${ey - 9} 63 ${ey - 6}" stroke="${old ? '#9a948c' : hc}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  if (old) parts.push(`<path d="M37 ${ey + 5} q3 2 6 0 M57 ${ey + 5} q3 2 6 0" stroke="${shade}" stroke-width="1.2" fill="none"/>`);
  // nose & mouth
  parts.push(`<path d="M50 47 Q48 53 51 54" stroke="${shade}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`);
  const mood = opts.mood ?? 0; // -1 grim … +1 grin
  parts.push(`<path d="M43 ${59 - mood} Q50 ${60 + 3 * mood} 57 ${59 - mood}" stroke="#8a4a3c" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  if (f) parts.push(`<ellipse cx="38" cy="53" rx="3.5" ry="2" fill="#e88" opacity=".25"/><ellipse cx="62" cy="53" rx="3.5" ry="2" fill="#e88" opacity=".25"/>`);
  // beard
  if (look.beard) parts.push(`<path d="M31 50 Q32 70 50 71 Q68 70 69 50 Q66 60 58 61 Q50 57 42 61 Q34 60 31 50 Z" fill="${hc}" opacity=".95"/><path d="M44 59 Q50 57 56 59" stroke="#8a4a3c" stroke-width="2" fill="none"/>`);
  // glasses
  if (look.glasses) parts.push(`<g stroke="#2a2a2a" stroke-width="1.6" fill="#ffffff22"><rect x="35" y="40" width="13" height="10" rx="3"/><rect x="52" y="40" width="13" height="10" rx="3"/><path d="M48 44 L52 44" /></g>`);
  // hats
  if (look.hat === 'cap') parts.push(`<path d="M29 36 Q30 17 50 17 Q70 17 71 36 Z" fill="${shirt}" stroke="#0002"/><path d="M50 34 Q70 33 80 38 L70 39 Z" fill="${shirt}"/>`);
  if (look.hat === 'fedora') parts.push(`<ellipse cx="50" cy="31" rx="30" ry="5" fill="#2b2622"/><path d="M34 31 Q35 12 50 13 Q65 12 66 31 Z" fill="#2b2622"/><rect x="34" y="25" width="32" height="4" fill="#8a1f2b"/>`);
  if (look.hat === 'flatcap') parts.push(`<path d="M28 34 Q32 18 52 19 Q72 20 74 32 Q60 28 28 34 Z" fill="#6b6152"/>`);
  if (look.hat === 'beanie') parts.push(`<path d="M29 36 Q29 13 50 13 Q71 13 71 36 Z" fill="#355e57"/><rect x="28" y="32" width="44" height="6" rx="3" fill="#2a4a45"/>`);
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${parts.join('')}</svg>`;
}

/** the dealer: a neutral figure in a vest and bow tie */
export function dealerPortrait(size = 56, venue = null) {
  const vest = venue?.dealerVest ?? '#1d1d1f';
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M14 100 Q16 74 38 70 L62 70 Q84 74 86 100 Z" fill="#f4f1ea"/>
    <path d="M14 100 Q16 74 38 70 L44 70 L50 100 Z M86 100 Q84 74 62 70 L56 70 L50 100 Z" fill="${vest}"/>
    <path d="M42 73 L50 77 L42 81 Z M58 73 L50 77 L58 81 Z" fill="#8a1f2b"/>
    <rect x="43" y="56" width="14" height="16" rx="5" fill="#d9a47f"/>
    <ellipse cx="50" cy="42" rx="19" ry="22" fill="#eac2a1"/>
    <path d="M31 38 Q31 18 50 18 Q69 18 69 38 Q63 26 50 27 Q37 26 31 38 Z" fill="#2a2420"/>
    <ellipse cx="42" cy="43" rx="2" ry="2.4" fill="#2a1d18"/><ellipse cx="58" cy="43" rx="2" ry="2.4" fill="#2a1d18"/>
    <path d="M44 56 Q50 59 56 56" stroke="#8a4a3c" stroke-width="2" fill="none" stroke-linecap="round"/>
  </svg>`;
}
