// Tournament pressure. Only the top two get paid, so chips you lose hurt more than chips you win help. This turns
// stacks into shares of the prize money (the standard "chance of finishing 1st / 2nd by chip count" model) and works
// out how often you'd really need to win a call.
export function prizeShares(stacks, prizes) {
  const T = stacks.reduce((a, b) => a + b, 0), out = stacks.map(() => 0); if (!T) return out;
  for (let i = 0; i < stacks.length; i++) {
    const p1 = stacks[i] / T; if (!p1) continue;
    out[i] += p1 * prizes[0];
    for (let j = 0; j < stacks.length; j++) if (j !== i && stacks[j] > 0 && T > stacks[j]) out[i] += stacks[j] / T * (stacks[i] / (T - stacks[j])) * prizes[1];
  }
  return out;
}
/** { need, alive, shortest } or null. stacks: chips behind now, by seat (you are 0); villain: who wins the pot if you fold or lose */
export function callPressure({ stacks, inPot, pot, toCall, villain, prizes }) {
  if (!prizes || villain == null || !(toCall > 0)) return null;
  const at = f => { const s = stacks.slice(); f(s); return prizeShares(s, prizes)[0]; };
  const fold = at(s => { s[villain] += pot; }), win = at(s => { s[0] += pot; }), lose = at(s => { s[0] -= toCall; s[villain] += pot + toCall; });
  if (win - lose <= 0) return null;
  const still = stacks.map((s, i) => s + (inPot?.[i] ?? 0)), others = still.filter((s, i) => i && s > 0), me = still[0];
  return { need: Math.max(0, Math.min(1, (fold - lose) / (win - lose))), alive: others.length + 1, shorter: others.filter(s => s < me * .7).length };
}
