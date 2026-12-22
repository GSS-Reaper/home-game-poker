// Table sounds, synthesized on the fly (no audio files, works offline): card flicks, chip clacks,
// knuckle-knock checks, a soft chime when it's your turn, and chips sliding to the winner.
let ctx = null, master = null, on = true, hushed = false;

function ensure() {
  if (!on || hushed) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = .55; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
// iPhones only allow sound after a tap: unlock on the first touch
export function unlockAudio() { ensure(); }
export function setSound(v) { on = !!v; }
/** silence while a hand is being put back on the table */
export function hush(v) { hushed = !!v; }

function noise(dur) {
  const b = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
  const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b; return s;
}
function env(node, t, a, peak, dec) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec);
  node.connect(g); g.connect(master); return g;
}
function click(t, freq, vol = .5, dec = .045) {
  const n = noise(.08), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 6;
  n.connect(f); env(f, t, .001, vol, dec); n.start(t); n.stop(t + .1);
}

export const sfx = {
  card() { if (!ensure()) return; const t = ctx.currentTime; const n = noise(.12), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2200; n.connect(f); env(f, t, .004, .35, .07); n.start(t); n.stop(t + .14); },
  chips(count = 3) { if (!ensure()) return; const t = ctx.currentTime; for (let i = 0; i < count; i++) click(t + i * (.035 + Math.random() * .03), 3200 + Math.random() * 1800, .5 - i * .06, .05); },
  check() { if (!ensure()) return; const t = ctx.currentTime;
    for (const dt of [0, .12]) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(170, t + dt); o.frequency.exponentialRampToValueAtTime(70, t + dt + .08); env(o, t + dt, .002, .5, .09); o.start(t + dt); o.stop(t + dt + .12); click(t + dt, 900, .25, .03); } },
  fold() { if (!ensure()) return; const t = ctx.currentTime; const n = noise(.2), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = .8; n.connect(f); env(f, t, .02, .18, .15); n.start(t); n.stop(t + .22); },
  turn() { if (!ensure()) return; const t = ctx.currentTime; for (const [fq, dt] of [[880, 0], [1320, .09]]) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fq; env(o, t + dt, .01, .12, .35); o.start(t + dt); o.stop(t + dt + .4); } },
  win() { if (!ensure()) return; const t = ctx.currentTime; for (let i = 0; i < 9; i++) click(t + i * .045 + Math.random() * .02, 2600 + Math.random() * 2400, .42, .06); },
  alert() { if (!ensure()) return; const t = ctx.currentTime; for (const [fq, dt] of [[523, 0], [659, .12], [784, .24]]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = fq; env(o, t + dt, .01, .16, .5); o.start(t + dt); o.stop(t + dt + .6); } },
};
