// Plain-language helpers shared by the coach's files.
import { evaluate, category, rank, suit } from '../engine/cards.js';
import { drawInfo } from '../ap/perception.js';
export const RANK_WORD = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];
export const PLURAL = r => r === 4 ? 'sixes' : RANK_WORD[r] + 's';
export const cap = s => s[0].toUpperCase() + s.slice(1);
export const list = xs => xs.length <= 1 ? (xs[0] ?? '') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1);
/** "about 1 time in 3" style, for people who don't think in percentages */
export function oneIn(p) {
  if (p >= .93) return 'almost every time';
  if (p >= .56) return `about ${Math.round(p * 10)} times in 10`;
  if (p >= .444) return 'about half the time';
  if (p < .04) return 'almost never';
  const n = 1 / p; return `about 1 time in ${n < 4 ? (Math.round(n * 2) / 2).toString().replace('.5', '½') : Math.round(n)}`;
}
export const bbs = x => { const v = x >= 10 ? Math.round(x) : +x.toFixed(1); return `${v} big blind${v === 1 ? '' : 's'}`; };
/** what a hand is, in words anyone can follow */
export function holding(hole, board) {
  const [a, b] = hole.map(rank).sort((x, y) => y - x);
  if (board.length < 3) return a === b ? `a pair of ${PLURAL(a)}` : `${RANK_WORD[a]}-${RANK_WORD[b]}${suit(hole[0]) === suit(hole[1]) ? ' suited' : ''}`;
  const all = [...hole, ...board], cat = category(evaluate(all)), bcat = category(evaluate(board)), late = board.length === 5;
  const br = board.map(rank), tops = [...new Set(br)].sort((x, y) => y - x), count = r => all.filter(c => rank(c) === r).length;
  if (cat >= 4 && cat === bcat && evaluate(all) === evaluate(board.length === 5 ? board : all) && late) return 'only the cards on the board, which everyone shares';
  if (cat === 8) return 'a straight flush'; if (cat === 7) return 'four of a kind'; if (cat === 6) return 'a full house'; if (cat === 5) return 'a flush'; if (cat === 4) return 'a straight';
  const d = late ? {} : drawInfo(hole, board), draw = d.flushDraw ? 'a flush draw' : d.straight === 'oesd' ? 'a straight draw' : d.straight === 'gutshot' ? 'a long-shot straight draw' : null;
  if (cat === 3 && bcat < 3) return `three ${PLURAL([a, b].find(r => count(r) === 3) ?? a)}`;
  const mine = [...new Set([a, b])].filter(r => count(r) >= 2), high = `${RANK_WORD[a]} high`;
  if (!mine.length || bcat === 3) { const base = bcat >= 1 ? `nothing beyond what's on the board (${high})` : `nothing${late ? '' : ' yet'} (${high})`; return draw ? draw : base; }
  if (mine.length === 2) return `two pair (${PLURAL(a)} and ${PLURAL(b)})`;
  const r = mine[0], own = br.includes(r) ? (r === tops[0] ? ' (top pair)' : r === tops[1] ? ' (second pair)' : ' (a small pair)') : r > tops[0] ? ', higher than anything on the board' : `, with ${tops.filter(t => t > r).length === 1 ? 'one higher card' : 'higher cards'} on the board`;
  return `a pair of ${PLURAL(r)}${own}${draw && draw !== 'a long-shot straight draw' ? ` plus ${draw}` : ''}`;
}
