// Poker words, defined. Any term in the coach's text is tappable: glossify(element) underlines it, and a tap shows a
// short definition without losing your place. The full list is at the bottom of the Coach tab.
const G = [
  ['action', 'Action', /\b(act(?:s|ing)? (?:first|last))\b/i, 'Where you sit decides when you act. Acting last is an advantage, because you see what everyone else does before you decide.'],
  ['allin', 'All-in', /\ball-in\b/i, 'Betting every chip you have left. You can\'t be forced out of the hand after that, but you can\'t win more than you put in from each player.'],
  ['bigblind', 'Big blind', /\bbig blinds?\b/i, 'The bigger of the two forced bets that start every hand. Poker amounts are often counted in big blinds: at a $1/$2 table, 10 big blinds is $20.'],
  ['blinds', 'The blinds', /(?<!big )\b(?:the |your |their )?blinds\b|\bsmall blind\b/i, 'Two forced bets posted before the cards are dealt, so there\'s always something to play for. The small blind is half the big blind. They move around the table.'],
  ['bluff', 'Bluff', /\bbluff(?:s|ed|ing|y)?\b/i, 'Betting with a hand that probably isn\'t best, hoping everyone folds.'],
  ['board', 'The board', /\b(?:the |a |paired )?board\b/i, 'The shared cards in the middle of the table. Everyone combines them with their own two.'],
  ['breakeven', 'Break even', /\bbreak even\b/i, 'The point where a decision neither makes nor loses money over time. If a call costs 10 to win 30, you\'d need to win 1 time in 4.'],
  ['button', 'The button', /\bthe button\b/i, 'The seat that acts last on every round after the first. It\'s the best seat, and it moves one place each hand.'],
  ['straightdraw', 'Straight draw', /\b(?:long-shot |and )?straight draws?\b/i, 'Four cards toward five in a row. Usually 8 cards complete it (about 1 time in 6 on the next card). A long-shot one needs one exact rank: about 1 time in 12.'],
  ['flushdraw', 'Flush draw', /\bflush draws?\b/i, 'Four cards of one suit, needing one more to make a flush. The next card brings it about 1 time in 5.'],
  ['draw', 'Draw', /\bdraws?\b(?! a| the)/i, 'A hand that isn\'t good yet but becomes strong if the right card comes, such as four cards of one suit.'],
  ['flop', 'The flop', /\b(?:the )?flop\b/i, 'The first three shared cards, dealt together after the first round of betting.'],
  ['foldto', 'Fold', /\bfolds? equity\b/i, 'The part of a bet\'s value that comes from everyone giving up.'],
  ['loose', 'Loose', /\bloose(?:r|ly)?\b/i, 'Playing a lot of hands, including weak ones. The opposite of tight.'],
  ['tight', 'Tight', /\btight(?:er|en|ly)?\b/i, 'Playing few hands, mostly strong ones. When a tight player bets, believe it more.'],
  ['passive', 'Passive', /\bpassive(?:ly)?\b/i, 'Mostly checking and calling rather than betting and raising.'],
  ['aggressive', 'Aggressive', /\baggressive(?:ly)?\b|\baggression\b/i, 'Betting and raising more than checking and calling.'],
  ['position', 'Last seats', /\b(?:late|last|early) seats?\b|\blast (?:two|few) seats\b|\bone of the last seats\b/i, 'Seats are described by when they act. The last seats see what everyone else does first, so they can play more hands. Early seats can\'t.'],
  ['pot', 'The pot', /\b(?:the |whole )?pot\b/i, 'All the chips bet so far in the hand. Whoever wins the hand takes it.'],
  ['price', 'The price', /\b(?:the|this|good|fair|high a|wrong) price\b/i, 'What a call costs compared with what you could win. A cheap call into a big pot is a good price, because you don\'t have to win very often.'],
  ['reraise', 'Re-raise', /\bre-rais(?:e|es|ed|ing|er|ers)\b/i, 'Raising after someone else has already raised. Before the flop it usually means a very strong hand.'],
  ['river', 'The river', /\b(?:the )?river\b/i, 'The fifth and last shared card. There\'s one more round of betting after it.'],
  ['turn', 'The turn', /\bthe turn\b|\bturn bet\b/i, 'The fourth shared card, dealt after the betting on the flop.'],
  ['overpair', 'Pair above the board', /\bhigher than anything on the board\b/i, 'A pair in your own two cards that beats every card in the middle. Strong, but it loses to two pair and better.'],
  ['toppair', 'Top pair', /\btop pair\b/i, 'One of your cards matches the highest card on the board. Often the best hand early on, and often not by the river.'],
  ['secondpair', 'Second pair', /\bsecond pair\b/i, 'One of your cards matches the second-highest card on the board.'],
  ['startinghands', 'Starting hands', /\bstarting hands?\b/i, 'Your own two cards before any shared cards. "Best 10%" means only 1 hand in 10 is as good.'],
  ['steal', 'Stealing', /\bsteal(?:s|ing|er|ers)?\b/i, 'Raising mainly to win the blinds, when only a few players are left who could call.'],
  ['stack', 'Stack', /\b(?:deep |short |whole )?stacks?\b/i, 'The chips a player has in front of them.'],
  ['suited', 'Suited', /\bsuited\b/i, 'Two cards of the same suit, so a flush is possible. Worth a little more than the same cards in different suits.'],
  ['trap', 'Trap', /\btrap(?:s|ped|ping)?\b/i, 'Playing a strong hand quietly, hoping someone else bets into it.'],
  ['twopair', 'Two pair or better', /\btwo pair or better\b/i, 'Two pair, three of a kind, a straight, a flush, a full house or higher. Any of these beats a single pair.'],
  ['highcard', 'High card', /\b(?:ace|king|queen|jack|ten|nine|eight|seven) high\b/i, 'No pair yet. "Ace high" means your best card is an ace and nothing matches.'],
  ['tilt', 'Tilt', /\btilt(?:ed|ing)?\b/i, 'Playing worse than usual because you\'re upset, often after a bad loss.'],
  ['margin', 'Margin of error', /\bmargin of error\b/i, 'The coach estimates what others could hold from how they played. When two choices are this near each other, the estimate can\'t separate them.'],
];
const byId = Object.fromEntries(G.map(g => [g[0], g]));
export const TERMS = G.filter(g => g[0] !== 'foldto').map(([id, name, , def]) => ({ id, name, def })).sort((a, b) => a.name.replace(/^The /, '').localeCompare(b.name.replace(/^The /, '')));
export const define = id => byId[id] ? { name: byId[id][1], def: byId[id][3] } : null;

/** where the known terms are in a piece of text: [{ id, at, len }], longest match first, each term once per `seen` set */
export function findTerms(text, seen = new Set()) {
  const hits = [];
  for (const [id, , re] of G) { if (seen.has(id)) continue; const m = re.exec(text); if (m) hits.push({ id, at: m.index, len: m[0].length }); }
  hits.sort((a, b) => a.at - b.at || b.len - a.len);
  const out = []; let end = 0;
  for (const h of hits) if (h.at >= end) { out.push(h); end = h.at + h.len; seen.add(h.id); }
  return out;
}
/** make the terms in an element tappable (first use of each term inside every [data-gl-scope], or the whole element) */
export function glossify(root) {
  if (!root) return;
  const seenBy = new Map(), nodes = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => !n.nodeValue.trim() || n.parentElement.closest('button,.gl,.cardf,h2,.eyebrow,.gl-list,svg,input,label,summary') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const scope = n.parentElement.closest('[data-gl-scope]') ?? root;
    let seen = seenBy.get(scope); if (!seen) { seen = new Set([...scope.querySelectorAll('.gl')].map(b => b.dataset.gl)); seenBy.set(scope, seen); }
    const t = n.nodeValue, hits = findTerms(t, seen); if (!hits.length) continue;
    const f = document.createDocumentFragment(); let at = 0;
    for (const h of hits) {
      f.append(t.slice(at, h.at)); const b = document.createElement('span'); b.className = 'gl'; b.dataset.gl = h.id; b.setAttribute('role', 'button'); b.tabIndex = 0; b.textContent = t.slice(h.at, h.at + h.len); f.append(b); at = h.at + h.len;
    }
    f.append(t.slice(at)); n.replaceWith(f);
  }
}
/** one listener for the whole app: tap a term to see what it means, tap anywhere to close */
export function bindGlossary() {
  const tip = document.createElement('div'); tip.id = 'gl-tip'; tip.className = 'hidden'; tip.setAttribute('role', 'status'); document.body.append(tip);
  const hide = () => tip.classList.add('hidden');
  const show = el => {
    const d = define(el.dataset.gl); if (!d) return;
    tip.replaceChildren(Object.assign(document.createElement('b'), { textContent: d.name }), Object.assign(document.createElement('p'), { textContent: d.def }));
    tip.classList.remove('hidden');
    const r = el.getClientRects()[0] ?? el.getBoundingClientRect(), w = Math.min(300, innerWidth - 24), h = (tip.style.width = w + 'px', tip.offsetHeight);
    tip.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px';
    tip.style.top = (r.top - h - 8 > 60 ? r.top - h - 8 : r.bottom + 8) + 'px'; tip.dataset.for = el.dataset.gl;
  };
  document.addEventListener('click', e => {
    const g = e.target.closest?.('.gl'), open = !tip.classList.contains('hidden');
    if (g) { e.stopPropagation(); e.preventDefault(); if (open && tip._el === g) hide(); else { tip._el = g; show(g); } return; }
    if (open) { hide(); if (!e.target.closest('button')) { e.stopPropagation(); e.preventDefault(); } }
  }, true);
  document.addEventListener('scroll', hide, true);
}
