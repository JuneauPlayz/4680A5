# sim: simulator, replay, checks and smoke test

All commands run from the repo root. Install once:

```bash
cd sim && npm install && npx playwright install chromium && cd ..
```

## Simulator (T1-T9)
```bash
node sim/run.js --game game --bot all --seeds 1-1000                      # writes results/latest/
node sim/run.js --game game --bot all --seeds 1-1000 --out results/round-1
node sim/run.js --game game --bot smart --seeds 1-1000 --attempts 5 --out reviews/data/round-1   # one bot
```
Output: `<out>/report.md` (T1-T9 table, loss share, unit share, example seeds), `<out>/<bot>.json`,
`<out>/targets-result.json`, and per-run detail with action lists in `sim/out/<out folder name>/<bot>.jsonl`
(git-ignored). With one bot at a time, the report combines the summaries already in `<out>` for the same seeds,
so clear or change `<out>` when the game changes.

Other options: `--attempts N` (smart, default 5), `--workers N` (default cores - 1), `--timeout S` (a run
silent this long is killed and counted as a softlock), `--turn-cap N`.

## Single-seed replay
```bash
node sim/run.js --game game --bot smart --replay 412                # attempt 1
node sim/run.js --game game --bot smart --replay 412 --attempt 3    # a T6 retry
```
Prints every action and battle, then replays the recorded actions and compares the final state. Exit code 1 on a
crash, softlock or mismatch. The same seed in the browser: `/?seed=412`.

## Smoke test (T10)
```bash
cd sim && npx playwright test smoke.spec.js                                  # serves ../game, seed 1
cd sim && SEED=412 SMOKE_OUT=../results/round-1/smoke.png npx playwright test smoke.spec.js
```
It starts `npx http-server <game> -p 8123` itself. Env: `SEED`, `GAME_DIR`, `PORT`, `SMOKE_OUT` (default
`results/smoke.png`). It uses only the brief's `data-testid` hooks and fails on any console error, page error,
failed request or HTTP status >= 400. After the first fight it accepts a change in floor, result, gold or shop,
because with lives a lost battle keeps the same floor.

## Cross-checks
```bash
node sim/check.js --game game
```
Content counts and ids, engine purity (grep and 20 states), test ids (grep), and SVG rules for
`assets/<unit|enemy|tag>-<id>.svg` (XML via `xmllint`, size, viewBox, palette from `out/art/style.md`,
title/role/aria-label). It does not judge looks or name originality.

## How things are measured
| Item | Definition |
|---|---|
| Bots | `bots/*.js`, following `out/design/targets.md`. Interpretations are listed at the top of `bots/smart.js` |
| Bot RNG | `seed * 100 + attempt`; the engine only ever gets `newRun(seed)` |
| crash | exception from the engine or a bot, or empty `legalActions` while `isOver` is null |
| softlock | 2000 actions without `isOver`, or a hung call (see `--timeout`) |
| capped battle | result log event with `reason: "turn-cap"` |
| T5 | primary runs and T6 retries both count |
| T6 | seeds the smart bot wins in any of attempts 1-5 (retries stop at the first win) |
| T7 | enemy of the run-ending battle, greedy + smart. All lost battles per enemy are also listed |
| T8 | attempt-1 smart wins whose final team contains the unit at least once |
| T9 | replay of the recorded actions on a fresh engine instance, seeds 1-100 for each bot |
| Thresholds | `targets.json`, copied from `out/design/targets.md`; update both together |

## `stub/`
A tiny fake engine and UI used only to test this tooling. **Never use it for a review.**
```bash
node sim/run.js --game sim/stub --out sim/out/stubtest
cd sim && GAME_DIR=stub SMOKE_OUT=out/stubtest/smoke.png npx playwright test smoke.spec.js
```

## Review helpers
| Command | What it does |
|---|---|
| `cd sim && UI_OUT=../results/round-N/ui npx playwright test ui.spec.js` | browser/engine parity, playback buttons, screenshots, icon sheet |
| `node --test sim/rules.test.js` | hand-computed checks of the engine against rules.md |
| `node sim/behaviour.js` | action mix per bot; how much T6 attempts differ |
| `node sim/whatif.js --patch file.json [--sell-only-when-full]` | T1-T9 for a content patch, without editing `game/` |
| `node sim/ablate.js`, `node sim/rulewhatif.js` | one-lever content and rule experiments (round 1) |

| `node sim/compare-round1.js` | proves round 1 still reproduces and attributes each round-2 change |
| `node sim/t3-options.js` | late-floor and copy-limit options for the T3 decision |
| `node sim/changelog-diff.js` | content differences since round 1, to check the changelog |
| `node sim/playback-length.js` | how long final battles take to play back |

Reviews: `reviews/round-1.md` to `round-4.md`; raw data in `results/round-N/`. `ablate.js` and
`rulewhatif.js` start from the current content, so they no longer reproduce the round-1 tables.
