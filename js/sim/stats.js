// Population stats from a stream of table events (for calibration against research targets).
export class Stats {
  constructor() { this.p = {}; this.hands = 0; this.flopSeen = 0; this.playersPerFlop = 0; this.allins = 0; this.showdowns = 0; this.potBB = []; }
  get(name) { return (this.p[name] ??= { hands: 0, vpip: 0, pfr: 0, bets: 0, calls: 0, sawFlop: 0, wtsd: 0, wsd: 0, net: 0, allin: 0, faceBet: 0, foldBet: 0, cbetOpp: 0, cbet: 0, limp: 0 }); }
  listener() {
    let names, cur, bb;
    return ev => {
      if (ev.type === 'hand_start') { names = ev.names; bb = ev.bb; this.hands++; cur = { folded: new Set(), vol: new Set(), pfr: new Set(), flop: null, pfRaiser: null, cbetDone: false, raised: false, allin: false, sd: new Set() };
        cur.dealt = new Set(); for (const [s, n] of Object.entries(names)) if (ev.stacks[s] > 0) { this.get(n).hands++; cur.dealt.add(+s); } }
      else if (ev.type === 'action') {
        const st = this.get(names[ev.seat]);
        if (ev.street === 'preflop') {
          if (ev.action === 'call' || ev.action === 'raise') { if (!cur.vol.has(ev.seat) && ev.action === 'call' && !cur.raised) st.limp++; cur.vol.add(ev.seat); }
          if (ev.action === 'raise') { cur.pfr.add(ev.seat); cur.raised = true; cur.pfRaiser = ev.seat; }
        } else {
          if (ev.action === 'bet' || ev.action === 'raise') st.bets++;
          if (ev.action === 'call') st.calls++;
          if (ev.toCallBefore > 0) { st.faceBet++; if (ev.action === 'fold') st.foldBet++; }
          if (ev.street === 'flop' && ev.seat === cur.pfRaiser && !cur.cbetDone) { cur.cbetDone = true; if (ev.toCallBefore === 0) { st.cbetOpp++; if (ev.action === 'bet') st.cbet++; } }
        }
        if (ev.action === 'fold') cur.folded.add(ev.seat);
        if (ev.allin) { st.allin++; cur.allin = true; }
      } else if (ev.type === 'board' && ev.street === 'flop') {
        this.flopSeen++; cur.flop = ev; for (const [s, n] of Object.entries(names)) if (!cur.folded.has(+s) && cur.dealt.has(+s)) this.get(n).sawFlop++;
      } else if (ev.type === 'showdown') { cur.sd.add(ev.seat); }
      else if (ev.type === 'hand_end') {
        for (const s of cur.vol) this.get(names[s]).vpip++;
        for (const s of cur.pfr) this.get(names[s]).pfr++;
        if (cur.flop) { const inFlop = new Set(); }
        if (cur.allin) this.allins++;
        if (cur.sd.size) this.showdowns++;
        for (const s of cur.sd) { const st = this.get(names[s]); st.wtsd++; if (ev.net[s] > 0) st.wsd++; }
        for (const [s, v] of Object.entries(ev.net)) this.get(names[s]).net += v / bb;
        this._lastNames = names;
      }
    };
  }
}
