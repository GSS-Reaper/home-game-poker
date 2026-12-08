// Haptic "ticks" on your own taps (Fold / Call / Raise / quick bets / Deal).
// iPhones have no vibration API for web apps. Since iOS 26.5 the only way to get a tick is a real finger tap
// landing on a native switch control, so each button gets an invisible label + switch laid over it: your tap
// toggles the switch (tick) and the click carries on to the button as normal. Game events (a win, a river card)
// can't buzz: Apple only allows it for direct taps. Fragile by nature: everything lives in this one file.
const IS_IOS = /iP(hone|od|ad)/.test(navigator.platform) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const TARGETS = '#btn-fold, #btn-call, #btn-raise, #bet-go, #btn-deal, #quick .qb, .presets button, #pre-row .pre';
let enabled = false;   // opt-in: the overlay is suspected of eating taps on some iPhones (Dec 8)

export function setHaptics(on) {
  enabled = !!on;
  if (!enabled) document.querySelectorAll('.haptic-overlay').forEach(x => x.remove());
  else attachHaptics();
}
/** call after (re)rendering buttons: adds the overlay wherever it's missing */
export function attachHaptics() {
  if (!enabled) return;
  for (const btn of document.querySelectorAll(TARGETS)) {
    if (IS_IOS) {
      const old = btn.querySelector('.haptic-overlay');
      if (old?.firstChild?._hk) continue;   // live overlay already there
      old?.remove();                        // a stale copy (button HTML was restored from a string)
      const label = document.createElement('label'); label.className = 'haptic-overlay'; label.setAttribute('aria-hidden', 'true');
      const sw = document.createElement('input'); sw.type = 'checkbox'; sw.setAttribute('switch', ''); sw.tabIndex = -1; sw._hk = true;
      sw.addEventListener('click', e => e.stopPropagation());   // the label's forwarded click must not hit the button twice
      label.appendChild(sw); btn.appendChild(label);
    } else if (!btn.dataset.vib && 'vibrate' in navigator) {    // Android & co.: the normal vibration API
      btn.dataset.vib = '1';
      btn.addEventListener('pointerdown', () => { if (enabled && !btn.disabled) navigator.vibrate(8); }, { passive: true });
    }
  }
}
