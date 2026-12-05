# Balance targets and acceptance criteria

Written on 2026-12-03, **before the first balance run**. The thresholds are the starting points from the
request, adopted unchanged as final. This file fixes how each one is measured.

All runs use seeds **1–1000** for each of three bots (3000 runs), bot tie-break attempt `0`, against
`game/content.json`. Every before/after balance comparison uses these same seeds.

| # | Target | Pass condition | How it is measured |
|---|---|---|---|
| T1 | random bot wins | 5% ≤ rate ≤ 15% | runs ending `win` / 1000 |
| T2 | greedy bot wins | 30% ≤ rate ≤ 50% | same |
| T3 | smart bot wins | 60% ≤ rate ≤ 85% | same |
| T4 | skill matters | greedy − random ≥ 15 points **and** smart − greedy ≥ 15 points | from T1–T3 |
| T5 | robustness | 0 crashes and 0 non-terminating runs | crash = any exception; non-terminating = a run exceeding 2000 actions, an empty `legalActions` while not over, or a worker silent for 60 s |
| T6 | winnability | ≥ 95% of seeds 1–1000 | seed counts if the smart bot wins at least one of attempts 0–4; attempts differ only in the bot's tie-break seed |
| T7 | no wall enemy | every enemy ≤ 35% | share of **lost runs** (greedy + smart combined) attributed to the enemy in the run-ending battle. The share of all lost battles is reported too, for information |
| T8 | no mandatory unit | every unit ≤ 70% | share of smart-bot winning runs whose final team contains the unit |
| T9 | determinism | 100% identical | each of the 3000 runs is replayed from its seed and action list; final state JSON must match byte for byte |
| T10 | UI smoke | passes, 0 console errors | `sim/smoke.mjs`: real browser, game served by `npx http-server game`; loads, buys, fights, reaches `result` |

Reported without a pass threshold: battles that hit the turn cap, average battle length, average actions per run.

## Balance rules

- Balance changes are number changes in `game/content.json` only.
- Thresholds above are not loosened to make a result pass. A miss is reported as a miss.
- Each balance iteration that is kept is recorded in `sim/results/history.jsonl` by the runner (`--label`).
