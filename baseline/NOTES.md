# Baseline run notes (written by the setup assistant, not by the baseline)

`output/` is the single-AI result copied as-is (node_modules excluded). `run.json` is the raw CLI result.

## Run facts (from run.json)
| | |
|---|---|
| Tool / model | Claude Code 2.1.336, `claude -p`, `claude-sonnet-5-5` |
| Prompt | `prompt.md` (the brief + a 3-line header), one prompt |
| Wall time | 55 min (2026-12-03, 13:09 → 14:08) |
| Turns | 130 |
| Tokens | 84 input, 104,817 output, 4,249,596 cache read, 166,460 cache write |
| Cost (API-equivalent) | $2.14 |
| Game name | Lanternfen |

## What it claims (self-reported in `run.json` `.result` and `output/docs/SIM_REPORT.md`)
It claims all of T1-T10 pass on seeds 1-1000: random 8.6%, greedy 47.9%, smart 81.3%, winnability 95.2%, max enemy
loss share 29.4%, max unit share 63.7%, 0 crashes, smoke test passes. The baseline itself also lists caveats: it
changed the smart bot during balancing, T7 passes only under the definition it picked (41.1% under the
other one), the win screen was never seen in a browser, and the 4-cost units are weak.

## Initial checks by the setup assistant (re-verify with the team's simulator for the comparison)
- **Contract:** follows it. `createGame` exports the four functions (plus extra helpers). No hidden inputs in
  engine.js. All `data-testid`s are present. It's deterministic (seed 1 replays identically). `step` doesn't mutate
  its input. No adapter is needed.
- **Trivial-policy probe:** a bot that always takes the *first* legal action, with no evaluation at all, wins
  **80.8%** of seeds 1-1000. That's as high as the baseline's own smart bot (81.3%). The win-rate gap between its
  bots therefore doesn't show that skill matters: a no-thought policy does as well as "smart".
  Command: run `g.legalActions(s)[0]` until `isOver`, for seeds 1-1000 (0.26 s).
