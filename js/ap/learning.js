// Learning on three timescales (Report 2 §5, B4):
//   fast   — beliefs about opponents (mind.js, updated in player.observe),
//   medium — personal "offsets" to own tendencies from own results, with asymmetric
//            learning rates and self-serving luck attributions (losses blamed on luck aren't learned from),
//   slow   — skill trajectory across sessions (most people plateau; some improve; rust after long breaks).
// Social copying: low-skill, adaptable players drift toward lines they see win big.

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
export const OFFSET_KEYS = ['looseness', 'aggression', 'bluff', 'stick', 'posAware', 'betMore', 'limp', 'cbet', 'barrel'];

function nudge(ap, k, dx, why) {
  const cap = .08 + .14 * ap.char.traits.adaptability;
  const prev = ap.offsets[k] || 0;
  ap.offsets[k] = clamp(prev + dx, -cap, cap);
  if (Math.abs(ap.offsets[k] - prev) > .004) ap.learnLog.push({ hand: ap.handNo, k, dx: +(ap.offsets[k] - prev).toFixed(3), why });
  if (ap.learnLog.length > 60) ap.learnLog.shift();
}

/**
 * Medium-timescale learning from the AP's own hand.
 * s = { myActs:[{street,kind,cls,ratio}], won, netBB, showdown, iShowedDown, oppShowedBluff,
 *       foldedToBluff, calledAndLost, calledAndWon, bluffWorked, bluffCaught, badBeat }
 */
export function learnFromHand(ap, s) {
  const t = ap.char.traits, rng = ap.rng;
  const aP = t.alphaPos * .05 * t.adaptability, aN = t.alphaNeg * .05 * t.adaptability;
  // self-serving bias: a share of losses are filed under "bad luck" and teach nothing
  const blameLuck = () => rng.next() < t.selfServing * .8;
  if (s.bluffWorked) nudge(ap, 'bluff', aP * .8, 'a bluff worked');
  if (s.bluffCaught) { if (!blameLuck()) nudge(ap, 'bluff', -aN * 1.2, 'got caught bluffing'); else ap.luckTags++; }
  if (s.foldedToBluff) nudge(ap, 'stick', aN * 1.4 + .01, 'folded to a bluff');      // stings: call more next time
  if (s.calledAndLost && s.callBig) { if (!blameLuck()) nudge(ap, 'stick', -aN * 1.1, 'paid off a big bet'); else ap.luckTags++; }
  if (s.calledAndWon && s.callBig) nudge(ap, 'stick', aP * .7, 'a hero call worked');
  if (s.valueWorked) nudge(ap, 'betMore', aP * .5, 'value bet got paid');
  if (s.badBeat) { if (blameLuck()) ap.luckTags++; else nudge(ap, 'looseness', -aN * .6, 'lost a big pot'); }
  if (s.stoleBlinds) nudge(ap, 'looseness', aP * .3 * ap.char.base.posAware, 'steal worked');
  // offsets slowly relax toward the person's natural style (habits are sticky)
  for (const k of OFFSET_KEYS) if (ap.offsets[k]) ap.offsets[k] *= .997;
}

/** watching others: copy what visibly won (low-skill, adaptable players more) */
export function socialCopy(ap, line) {
  const w = .004 * ap.char.traits.adaptability * (1.2 - ap.char.skill);
  if (line === 'aggressive_win') nudge(ap, 'aggression', w, 'saw aggression win');
  if (line === 'station_win') nudge(ap, 'stick', w, 'saw a loose call win');
  if (line === 'bluff_shown') nudge(ap, 'stick', w * 1.5, 'saw a bluff shown');
}

/** between sessions: drift skill along a trajectory, relax offsets, forget some reads */
export function betweenSessions(ap, hoursSince) {
  const traj = ap.char.trajectory, n = ap.sessions;
  let ds = 0;
  if (traj === 'steady') ds = n < 20 ? .006 : .001;
  else if (traj === 'grinder') ds = .009;
  else if (traj === 'dip_rise') ds = n < 3 ? -.012 : n < 25 ? .008 : 0;
  ap.skillDrift = clamp(ap.skillDrift + ds, -.06, .15);
  // rust after a long break (> 3 weeks): some skill loss for the first ~60 hands
  ap.rust = hoursSince > 500 ? Math.min(.06, hoursSince / 20000) : 0;
  const keep = .55 + .4 * ap.char.traits.adaptability;   // adaptable players keep more of what they learned
  for (const k of OFFSET_KEYS) if (ap.offsets[k]) ap.offsets[k] *= keep;
  const r = Math.min(.5, (1 - ap.char.traits.memory) * .25 * Math.min(3, 1 + hoursSince / 168));
  for (const m of Object.values(ap.models)) m.decay(r);
  ap.memory.sessionGap(hoursSince);
}
