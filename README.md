# Adaptive AI Poker

No-limit hold'em against artificial players who act like real people: they have personalities, moods and grudges, they make human mistakes, and they remember you and adapt to how you play.

- Play: https://gss-reaper.github.io/home-game-poker/ (on iPhone: open in Safari → Share → Add to Home Screen; then it works offline: the game always runs from the copy on the phone and updates itself in the background)
- `js/engine` — cards, hand evaluator, table rules (side pots, all-in reveals, 7-2 bounty)
- `js/ap` — the artificial players (perception, beliefs about opponents, memory, emotions, relationships, decisions, learning, timing, dialogue). Comments after a hand: `talk.js` (what happened, who speaks) and `talk_lines_*.js` (the lines)
- `js/app` — the iPhone app (lobby, cash games, tournament ladder, animations, logs and flags)
- `js/sim` — Node simulations used to calibrate the players (`node js/sim/run.js 3000`, `node js/sim/adapt.js`)
- `tools/build_sw.py` — regenerates the offline cache list after changes
