// Painted-style SVG portraits generated from each character's look spec (sex, age, skin, hair,
// glasses, beard, hat, shirt). Adult proportions, soft shading from a warm overhead lamp.
// Real artwork (images/art.json) replaces these when present.
const SKIN = [['#f3d6c4', '#d9ab92', '#b98670'], ['#e8c09f', '#c9946f', '#a36f50'], ['#d6a27a', '#b47e57', '#8c5b3c'],
  ['#b9805a', '#96603f', '#70432a'], ['#8e5a3a', '#6e4129', '#4e2b1a'], ['#6a4028', '#4f2c1a', '#341c10']];
const EYES = ['#5b3a24', '#3d2a1c', '#4a6a8a', '#5a6e4a', '#2a1c14'];

let UID = 0;
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const mix = (a, b, t) => { const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

export function portrait(look = {}, size = 64, opts = {}) {
  const u = 'p' + (UID++);
  const h = hash(JSON.stringify(look));
  const [skin, mid, dark] = SKIN[Math.max(0, Math.min(5, look.skin ?? 1))];
  const f = look.sex === 'f', age = look.age ?? 40, old = age >= 58, mature = age >= 42;
  const hcRaw = look.hairColor ?? '#3b2a1e';
  const hc = old && !['#d8d4cc', '#e2e2e2', '#cfcfcf', '#e6e2da', '#d9d2c8'].includes(hcRaw) ? mix(hcRaw, '#bdbab4', .45) : hcRaw;
  const hcHi = mix(hc, '#ffffff', .28), hcLo = mix(hc, '#000000', .45);
  const eye = (look.skin ?? 1) <= 1 ? EYES[h % 4] : EYES[(h % 2) ? 0 : 4];
  const shirt = look.shirt ?? '#4a6fa5';
  const hair = look.hair ?? 'short';
  const P = [];
  P.push(`<defs>
    <radialGradient id="${u}bg" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#5b4632"/><stop offset=".6" stop-color="#2a1f17"/><stop offset="1" stop-color="#120d0a"/></radialGradient>
    <linearGradient id="${u}sk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${skin}"/><stop offset=".55" stop-color="${skin}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
    <radialGradient id="${u}lit" cx="38%" cy="28%" r="60%"><stop offset="0" stop-color="#fff3dc" stop-opacity=".35"/><stop offset="1" stop-color="#fff3dc" stop-opacity="0"/></radialGradient>
    <linearGradient id="${u}cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(shirt, '#ffffff', .12)}"/><stop offset="1" stop-color="${mix(shirt, '#000000', .55)}"/></linearGradient>
    <linearGradient id="${u}hr" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${hcHi}"/><stop offset=".5" stop-color="${hc}"/><stop offset="1" stop-color="${hcLo}"/></linearGradient>
    <filter id="${u}soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".18"/></filter>
    <filter id="${u}blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
  </defs>`);
  P.push(`<rect width="100" height="100" fill="url(#${u}bg)"/>`);
  P.push(`<g filter="url(#${u}soft)">`);
  // ---- hair behind the head
  if (hair === 'long') P.push(`<path d="M31 36 C29 18 71 18 69 36 C71 52 74 70 70 84 L30 84 C26 70 29 52 31 36Z" fill="url(#${u}hr)"/>`);
  if (hair === 'braids') P.push(`<path d="M32 36 C30 18 70 18 68 36 L72 88 L62 88 L60 56 L40 56 L38 88 L28 88Z" fill="url(#${u}hr)"/><path d="M30 60 l4 3 M30 68 l4 3 M30 76 l4 3 M66 60 l4 3 M66 68 l4 3 M66 76 l4 3" stroke="${hcLo}" stroke-width="1"/>`);
  if (hair === 'curly' && f) {
    P.push(`<path d="M30 40 C27 20 40 14 50 14.5 C61 14 73 20 70 40 C72 50 70 58 66 62 L34 62 C30 58 28 50 30 40Z" fill="url(#${u}hr)"/>`);
    P.push(`<g fill="none" stroke="${hcLo}" stroke-width=".7" opacity=".55">${[[33, 30], [39, 21], [47, 17.5], [55, 18], [62, 22], [67, 31], [31, 45], [69, 45], [33, 56], [67, 56]].map(([x, y]) => `<path d="M${x - 3} ${y} a3 3 0 1 1 6 0"/>`).join('')}</g>`);
    P.push(`<g fill="none" stroke="${hcHi}" stroke-width=".6" opacity=".5">${[[36, 26], [43, 19.5], [51, 17], [59, 20], [65, 27], [32, 38], [68, 38], [31, 51], [69, 51]].map(([x, y]) => `<path d="M${x - 2.4} ${y} a2.4 2.4 0 1 0 4.8 0"/>`).join('')}</g>`);
  }
  if (hair === 'bob') P.push(`<path d="M32 38 C30 18 70 18 68 38 L70 60 C64 63 60 60 62 52 L38 52 C40 60 36 63 30 60Z" fill="url(#${u}hr)"/>`);
  // ---- shoulders and clothes
  const jacket = !f && mature && (h % 3 !== 0);
  P.push(`<path d="M6 100 C8 80 22 72 40 69 L60 69 C78 72 92 80 94 100Z" fill="url(#${u}cl)"/>`);
  if (jacket) {
    P.push(`<path d="M40 69 L50 88 L60 69 L56 69 L50 80 L44 69Z" fill="#f2eee6"/>`);
    P.push(`<path d="M38 69 L50 92 L44 100 L30 100 L34 76Z M62 69 L50 92 L56 100 L70 100 L66 76Z" fill="${mix(shirt, '#000000', .35)}"/>`);
    if (h % 2) P.push(`<path d="M48.5 80 L51.5 80 L52.5 92 L50 95 L47.5 92Z" fill="${mix(shirt, '#7a1f2a', .6)}"/>`);
  } else if (f) {
    P.push(`<path d="M41 69 C44 76 56 76 59 69Z" fill="${mid}" opacity=".9"/>`);
    if (h % 2) P.push(`<path d="M42 72 C46 79 54 79 58 72" stroke="#e8d9a8" stroke-width="1" fill="none" opacity=".8"/>`);
  } else {
    P.push(`<path d="M42 69 L50 77 L58 69" stroke="${mix(shirt, '#000000', .4)}" stroke-width="2.2" fill="none"/>`);
  }
  // ---- neck
  P.push(`<path d="M44 55 L44 70 C47 72 53 72 56 70 L56 55Z" fill="${mid}"/><path d="M44 60 C47 64 53 64 56 60 L56 55 L44 55Z" fill="${dark}" opacity=".45"/>`);
  // ---- ears
  P.push(`<path d="M35.6 38 C32.5 37 32 44 35.8 46" fill="${mid}"/><path d="M64.4 38 C67.5 37 68 44 64.2 46" fill="${mid}"/>`);
  // ---- face shape (narrower, softer chin for women; broader jaw for men)
  const jaw = f ? 'M36 37 C36 23 64 23 64 37 C64 48 59.5 56 50 58.5 C40.5 56 36 48 36 37Z'
    : 'M35.6 37 C35.6 22 64.4 22 64.4 37 C64.4 47 61.5 54.5 56 57.5 C53 59.2 47 59.2 44 57.5 C38.5 54.5 35.6 47 35.6 37Z';
  P.push(`<path d="${jaw}" fill="url(#${u}sk)"/>`);
  P.push(`<path d="${jaw}" fill="url(#${u}lit)"/>`);
  P.push(`<path d="M60 40 C62 48 58 54 52 57 C58 52 61 47 60 40Z" fill="${dark}" opacity=".25" filter="url(#${u}blur)"/>`);
  if (f || age < 35) P.push(`<ellipse cx="41.5" cy="47.5" rx="3.3" ry="2" fill="#d77a6a" opacity=".14"/><ellipse cx="58.5" cy="47.5" rx="3.3" ry="2" fill="#d77a6a" opacity=".12"/>`);
  // ---- eyes
  const ey = 40.2;
  for (const [cx, dir] of [[43.4, -1], [56.6, 1]]) {
    P.push(`<path d="M${cx - 3.6} ${ey} C${cx - 2} ${ey - 2.1} ${cx + 2} ${ey - 2.1} ${cx + 3.6} ${ey} C${cx + 2} ${ey + 1.5} ${cx - 2} ${ey + 1.5} ${cx - 3.6} ${ey}Z" fill="#f4efe8"/>`);
    P.push(`<circle cx="${cx + .3}" cy="${ey - .1}" r="1.55" fill="${eye}"/><circle cx="${cx + .3}" cy="${ey - .1}" r=".7" fill="#120c08"/><circle cx="${cx - .2}" cy="${ey - .6}" r=".35" fill="#fff" opacity=".9"/>`);
    P.push(`<path d="M${cx - 3.8} ${ey + .1} C${cx - 2} ${ey - 2.4} ${cx + 2} ${ey - 2.4} ${cx + 3.8} ${ey + .1}" stroke="#2a1a12" stroke-width="${f ? 1 : .75}" fill="none" stroke-linecap="round"/>`);
    P.push(`<path d="M${cx - 3.6} ${ey - 2.4} C${cx - 1.5} ${ey - 3.4} ${cx + 1.5} ${ey - 3.4} ${cx + 3.6} ${ey - 2.4}" stroke="${dark}" stroke-width=".5" fill="none" opacity=".5"/>`);
    if (mature) P.push(`<path d="M${cx - 2.8} ${ey + 2.2} C${cx - 1} ${ey + 3.1} ${cx + 1} ${ey + 3.1} ${cx + 2.8} ${ey + 2.2}" stroke="${dark}" stroke-width=".45" fill="none" opacity=".55"/>`);
    if (old) P.push(`<path d="M${cx + dir * 4.2} ${ey - .5} l${dir * 1.6} -.8 M${cx + dir * 4.2} ${ey + .5} l${dir * 1.7} .4" stroke="${dark}" stroke-width=".4" opacity=".6"/>`);
  }
  // ---- brows
  const bc = old ? mix(hc, '#9a948c', .3) : hcLo, bw = f ? 1.1 : 1.8;
  P.push(`<path d="M39.2 35.6 C41.5 34 44.5 33.8 47.3 35" stroke="${bc}" stroke-width="${bw}" fill="none" stroke-linecap="round"/><path d="M52.7 35 C55.5 33.8 58.5 34 60.8 35.6" stroke="${bc}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`);
  if (old) P.push(`<path d="M42 30.5 C46 29.6 54 29.6 58 30.5 M43.5 32.2 C47 31.6 53 31.6 56.5 32.2" stroke="${dark}" stroke-width=".4" fill="none" opacity=".45"/>`);
  // ---- nose
  P.push(`<path d="M50.8 40 C51.4 44 52.6 46.5 52.4 48.2" stroke="${dark}" stroke-width=".7" fill="none" opacity=".55"/>`);
  P.push(`<path d="M47.2 48.4 C48.3 49.7 51.7 49.7 52.8 48.4" stroke="${dark}" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".7"/><ellipse cx="48.4" cy="48.6" rx=".7" ry=".45" fill="${dark}" opacity=".6"/><ellipse cx="51.6" cy="48.6" rx=".7" ry=".45" fill="${dark}" opacity=".6"/>`);
  if (mature) P.push(`<path d="M45.2 49 C44 51 44 53.4 45.2 55 M54.8 49 C56 51 56 53.4 54.8 55" stroke="${dark}" stroke-width=".5" fill="none" opacity=".45"/>`);
  // ---- mouth (mood -1 grim … +1 grin)
  const m = opts.mood ?? (h % 5 === 0 ? .4 : h % 5 === 1 ? -.2 : .15);
  const lip = f ? mix(mid, '#b5475a', .45) : mix(mid, '#8a4a3c', .35);
  P.push(`<path d="M45.6 ${52.6 - m * .4} C47.8 51.6 49 51.9 50 52.2 C51 51.9 52.2 51.6 54.4 ${52.6 - m * .4} C52.5 ${53 + m * .9} 47.5 ${53 + m * .9} 45.6 ${52.6 - m * .4}Z" fill="${lip}"/>`);
  P.push(`<path d="M45.6 ${52.6 - m * .4} C48 ${53.4 + m * 1.2} 52 ${53.4 + m * 1.2} 54.4 ${52.6 - m * .4} C52.6 ${55.2 + m * .6} 47.4 ${55.2 + m * .6} 45.6 ${52.6 - m * .4}Z" fill="${mix(lip, '#ffffff', .12)}"/>`);
  P.push(`<path d="M45.4 ${52.6 - m * .4} C48 ${53.3 + m * 1.2} 52 ${53.3 + m * 1.2} 54.6 ${52.6 - m * .4}" stroke="${mix(lip, '#000000', .5)}" stroke-width=".55" fill="none"/>`);
  // ---- beard
  if (look.beard) {
    const bh = old ? mix(hc, '#cfcac2', .35) : hc;
    P.push(`<path d="M36 44 C37 52 42 59.5 50 60.5 C58 59.5 63 52 64 44 C62 50 58 51 55 50.6 C53 50 47 50 45 50.6 C42 51 38 50 36 44Z M45 51.4 C47 50.6 53 50.6 55 51.4 C53 52 47 52 45 51.4Z" fill="${bh}" opacity=".92"/>`);
    P.push(`<path d="M46 54.5 C48 56 52 56 54 54.5" stroke="${lip}" stroke-width="1.2" fill="none"/>`);
  }
  // ---- hair on top
  const top = {
    short: 'M35.4 36 C34 22 42 18.5 50 18.5 C59 18.5 66 22 64.6 36 C63 29 60 26 55 25.5 C49 25 41 26.5 37.5 29 C36.3 31 35.8 33 35.4 36Z',
    buzz: 'M35.6 34 C35.6 21 64.4 21 64.4 34 C62 27 56 25 50 25 C44 25 38 27 35.6 34Z',
    side: 'M35.3 37 C33.5 21 44 18 51 18.5 C62 19 67 25 64.6 36 C63 29 58 25.5 52 25 L49 27 C43 27 38 30 35.3 37Z',
    slick: 'M35.5 34 C35 20 45 17.5 51 17.8 C60 18 66 22 64.5 34 C62 27 57 23.5 50 23.6 C43 23.8 38 27 35.5 34Z',
    bald: 'M35.6 42 C35 36 35.6 33 37 31.5 L37.6 42Z M64.4 42 C65 36 64.4 33 63 31.5 L62.4 42Z',
    curly: f ? 'M35.5 38 C34 22 43 19 50 19 C58 19 67 22 64.5 38 C62 30 58 26 50 26 C42 26 38 30 35.5 38Z'
      : 'M35.5 34 C34 20 43 17 50 17 C58 17 66 20 64.5 34 C62 27 57 25 50 25 C43 25 38 27 35.5 34Z',
    long: 'M35.5 40 C34 21 44 18 50 18 C57 18 66 21 64.5 40 C63 30 59 25 52 24.6 C48 28 41 30 35.5 40Z',
    braids: 'M35.6 38 C34.5 21 44 18.5 50 18.5 C57 18.5 65.5 21 64.4 38 C62.5 29 57 25.2 50 25.2 C43 25.2 37.5 29 35.6 38Z',
    bob: 'M35.5 40 C34 21 44 18 50 18 C57 18 66 21 64.5 40 C63 31 58 26 50 25.5 C43 26 37 31 35.5 40Z',
    bun: 'M35.6 37 C34.5 21 44 19 50 19 C56 19 65.5 21 64.4 37 C62.5 29 57 25.4 50 25.4 C43 25.4 37.5 29 35.6 37Z',
  }[hair] ?? '';
  if (hair === 'bun') P.push(`<circle cx="50" cy="15" r="6.5" fill="url(#${u}hr)"/>`);
  if (top) P.push(`<path d="${top}" fill="url(#${u}hr)" ${hair === 'buzz' ? 'opacity=".75"' : ''}/>`);
  if (hair === 'curly') P.push(`<g fill="${hcHi}" opacity=".35">${[[40, 23], [46, 20.5], [53, 20.5], [59, 23]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>`);
  if (hair !== 'bald' && hair !== 'buzz') P.push(`<path d="M41 22.5 C46 20.4 54 20.4 58 22" stroke="${hcHi}" stroke-width=".9" fill="none" opacity=".55"/>`);
  if (hair === 'bald') P.push(`<ellipse cx="45" cy="25" rx="5" ry="2.4" fill="#fff" opacity=".18"/>`);
  // ---- glasses
  if (look.glasses) {
    P.push(`<g fill="#ffffff14" stroke="${f ? '#5a3a2a' : '#2a2a2a'}" stroke-width=".8"><rect x="38.6" y="37.2" width="9.6" height="6.6" rx="2.4"/><rect x="51.8" y="37.2" width="9.6" height="6.6" rx="2.4"/><path d="M48.2 39.6 C49.3 38.9 50.7 38.9 51.8 39.6 M38.6 39.4 L35.8 38.6 M61.4 39.4 L64.2 38.6" fill="none"/></g>`);
    P.push(`<path d="M40 38.6 L42.5 38 M53.2 38.6 L55.7 38" stroke="#fff" stroke-width=".6" opacity=".55"/>`);
  }
  // ---- hats
  if (look.hat === 'cap') P.push(`<path d="M34.6 31.5 C34 17 66 17 65.4 31.5 C58 28.8 42 28.8 34.6 31.5Z" fill="${mix(shirt, '#000000', .2)}"/><path d="M36 31 C46 28.4 60 28.6 72 33 C64 34 52 33 36 31Z" fill="${mix(shirt, '#000000', .45)}"/><circle cx="50" cy="19.2" r="1" fill="${mix(shirt, '#000000', .5)}"/>`);
  if (look.hat === 'fedora') P.push(`<ellipse cx="50" cy="28" rx="24" ry="4.2" fill="#221c18"/><path d="M37 28 C37 15 44 12.5 50 14.5 C56 12.5 63 15 63 28Z" fill="#2e2620"/><path d="M37.2 24.4 L62.8 24.4 L62.9 27.6 L37.1 27.6Z" fill="#6e1b24"/><path d="M45 15.5 C48 17 52 17 55 15.5" stroke="#1a1512" stroke-width="1" fill="none"/>`);
  if (look.hat === 'flatcap') P.push(`<path d="M34 31 C35 20 44 17.5 52 18 C62 18.6 68 22 70 29 C60 26.6 46 27.5 34 31Z" fill="#6b6152"/><path d="M34 31 C46 27.5 60 26.8 70 29" stroke="#4e463a" stroke-width="1" fill="none"/>`);
  if (look.hat === 'beanie') P.push(`<path d="M34.6 33 C34 14 66 14 65.4 33Z" fill="#355e57"/><rect x="34" y="29" width="32" height="5" rx="2.5" fill="#2a4a45"/>`);
  P.push(`</g>`);
  P.push(`<rect width="100" height="100" fill="url(#${u}lit)" opacity=".5"/>`);
  return `<svg viewBox="15 8 70 70" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${P.join('')}</svg>`;
}

/** the dealer: neat, white shirt, black vest, red bow tie */
export function dealerPortrait(size = 56) {
  const svg = portrait({ sex: 'm', age: 34, hair: 'side', hairColor: '#241a14', skin: 1, shirt: '#f2eee6' }, size, { mood: .3 });
  return svg.replace('</svg>', `<path d="M24 100 C26 82 36 74 42 70 L50 92 L58 70 C64 74 74 82 76 100Z" fill="#141414"/><path d="M44.5 71.5 L50 74.5 L44.5 77.5Z M55.5 71.5 L50 74.5 L55.5 77.5Z" fill="#8a1f2b"/><circle cx="50" cy="74.5" r="1.3" fill="#6a1520"/></svg>`);
}
