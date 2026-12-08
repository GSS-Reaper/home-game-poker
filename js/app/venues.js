// Places to play. The room changes with each tournament level, and in cash games it gets
// nicer as your bankroll grows. Pure CSS: a back wall, a floor, the felt, the rail, a lamp.
export const VENUES = [
  { id: 'kitchen', name: 'Kitchen table', blurb: 'Fold-out table, a bowl of pretzels, the fridge humming.',
    wall: 'linear-gradient(#e9dfcf, #d8ccb8)', floor: '#b99a74', felt: '#2f6b4f', rail: '#6d4b30', light: '#fff4d6', ink: '#2b2520', dealerVest: '#4b3a2c', chipRim: '#fff' },
  { id: 'basement', name: 'Basement game', blurb: 'Wood paneling, a dartboard, a mini fridge of soda.',
    wall: 'repeating-linear-gradient(90deg,#6b4a32 0 38px,#5e412c 38px 40px)', floor: '#3a3530', felt: '#25603f', rail: '#3d2b1f', light: '#ffe3a8', ink: '#f3e8d8', dealerVest: '#2a2a2a', chipRim: '#fff' },
  { id: 'garage', name: 'Garage league', blurb: 'Folding chairs, a space heater, a trophy shelf.',
    wall: 'linear-gradient(#8f969b,#6f777c)', floor: '#4b4f52', felt: '#1f5a6b', rail: '#2b2b2b', light: '#f0f6ff', ink: '#f1f4f6', dealerVest: '#22323f', chipRim: '#eee' },
  { id: 'legion', name: 'Legion hall', blurb: 'Flags, a long bar, the regulars\' Thursday night.',
    wall: 'linear-gradient(#3e4b5a,#2c3642)', floor: '#5b4636', felt: '#2a5a3e', rail: '#5a3b2a', light: '#ffe8c0', ink: '#eef2f6', dealerVest: '#1d2733', chipRim: '#fff' },
  { id: 'cardclub', name: 'Card club', blurb: 'Twelve tables, a brush calling names, real dealers.',
    wall: 'linear-gradient(#24324a,#16202f)', floor: '#2a2230', felt: '#1d5a8c', rail: '#121212', light: '#e8f0ff', ink: '#eaf1fb', dealerVest: '#111', chipRim: '#fff' },
  { id: 'riverboat', name: 'Riverboat', blurb: 'Brass rails, paddle-wheel thump, windows on the water.',
    wall: 'linear-gradient(#5a3a1d,#3a240f)', floor: '#2a1a0c', felt: '#24533b', rail: '#b88a3e', light: '#ffd98c', ink: '#fdf2da', dealerVest: '#3a1e10', chipRim: '#f5e1a8' },
  { id: 'casino', name: 'Casino poker room', blurb: 'Carpet patterns, bright lights, a tournament clock.',
    wall: 'repeating-radial-gradient(circle at 20% 30%,#4b1230 0 6px,#3a0e26 6px 14px)', floor: '#2a0a1c', felt: '#0f4f74', rail: '#0d0d0d', light: '#fff1c4', ink: '#fbeef5', dealerVest: '#0c0c0c', chipRim: '#fff' },
  { id: 'penthouse', name: 'Penthouse', blurb: 'Floor-to-ceiling windows over the city lights.',
    wall: 'linear-gradient(#0b1630,#1a2550 70%,#2a3466)', floor: '#0b0f1c', felt: '#16384f', rail: '#d8d2c4', light: '#e6efff', ink: '#f2f5ff', dealerVest: '#0a0a0a', chipRim: '#fff' },
  { id: 'yacht', name: 'Yacht deck', blurb: 'Teak deck, warm wind, the marina at dusk.',
    wall: 'linear-gradient(#f3b07a,#c46a6a 45%,#3d3e72)', floor: '#9a6a3e', felt: '#1f4d5c', rail: '#f4efe6', light: '#ffe6c8', ink: '#fffaf2', dealerVest: '#1f2d4a', chipRim: '#fff' },
  { id: 'world', name: 'The Championship', blurb: 'The final table: cameras, crowd, a mountain of cash.',
    wall: 'radial-gradient(ellipse at 50% 0%,#3a5cff55,transparent 60%), linear-gradient(#05060c,#121633)', floor: '#05060c', felt: '#14213d', rail: '#c9a45c', light: '#dbe6ff', ink: '#f4f6ff', dealerVest: '#000', chipRim: '#f5d98f' },
  { id: 'mountain', name: 'The Summit', blurb: 'A secret retreat high in the mountains, where the real champions play. The rest of the world doesn\'t know it exists.',
    wall: 'linear-gradient(#1b2433,#2c3a52 60%,#0d1118)', floor: '#14110e', felt: '#1d3a46', rail: '#8a6a48', light: '#ffe2b8', ink: '#f2f4f8', dealerVest: '#111', chipRim: '#f0e6d2' },
  { id: 'spaceship', name: 'The Mothership', blurb: 'Champions from every planet, one table, light-years from home.',
    wall: 'radial-gradient(ellipse at 50% 20%,#3b6cff44,transparent 60%), linear-gradient(#060814,#101a3a)', floor: '#05060c', felt: '#1a1f4a', rail: '#9aa7c2', light: '#b8d4ff', ink: '#eef4ff', dealerVest: '#0b0e1c', chipRim: '#bfe0ff' },
  { id: 'far', name: 'The Far Table', blurb: 'Nobody remembers the drive here. The chips hum faintly.', secret: true,
    wall: 'radial-gradient(ellipse at 30% 20%,#3fd1b433,transparent 55%), radial-gradient(ellipse at 80% 70%,#b45cff33,transparent 55%), linear-gradient(#04030a,#120a24)', floor: '#05030b', felt: '#3a1f5c', rail: '#1d6b63', light: '#b9fff0', ink: '#effffb', dealerVest: '#0a0614', chipRim: '#bdf3e6' },
];

export const venueById = id => VENUES.find(v => v.id === id) ?? VENUES[0];

/** cash-game room by bankroll: gets nicer as you get richer */
export function venueForBankroll(br) {
  const steps = [0, 300, 800, 2000, 5000, 12000, 30000, 80000, 200000, 500000, 1500000, 5000000];
  let i = 0; while (i + 1 < steps.length && br >= steps[i + 1]) i++;
  return VENUES[Math.min(i, VENUES.length - 1)];
}

export function applyVenue(root, v) {
  const s = root.style;
  s.setProperty('--wall', v.wall); s.setProperty('--floor', v.floor); s.setProperty('--felt', v.felt);
  s.setProperty('--rail', v.rail); s.setProperty('--lamp', v.light); s.setProperty('--ink', v.ink); s.setProperty('--chip-rim', v.chipRim);
}
