# Review round 3 (re-check): 2026-12-04, game state: commit `ae59739` plus uncommitted `game/`, `out/`, `sim/`
Seeds: 1-1000 per bot (**same as rounds 1 and 2**). Bot RNG seed = `seed * 100 + attempt`. T9 seeds: 1-100 per bot.
Input hashes (`shasum`): engine.js `342976b6` and content.json `95dbeffe` (**both unchanged since round 2**),
ui.js `6a54d543`, index.html `73dc0a2c`, changelog.md `ab67b19b`, style.md `8a2a24ea`.

## Verdict: FAIL (9 of 10 targets pass); the one failure, T3, is accepted by the Boss
T3 stays a measured FAIL. Boss decision "A": accept it as a known failure. No other target fails. R2-F1 to R2-F4 are
all fixed. Two new minor findings are open.

## Targets
| # | Target | Threshold | Round 2 | Round 3 | Result |
|---|---|---|---|---|---|
| T1 | random win rate | 5-15% | 7.9% | 7.9% (79/1000) | PASS |
| T2 | greedy win rate | 30-50% | 33.9% | 33.9% (339/1000) | PASS |
| T3 | smart win rate | 60-85% | 100.0% | 100.0% (1000/1000) | **FAIL (accepted known failure)** |
| T4 | tier gaps (greedy-random; smart-greedy) | both >= 15 points | 26.0; 66.1 | 26.0; 66.1 | PASS |
| T5 | crashes / non-terminating | 0 / 0 | 0 / 0 | 0 / 0 over 3000 runs | PASS |
| T6 | winnability, smart, 5 attempts | >= 95% | 100.0% | 100.0% (no retries needed) | PASS |
| T7 | max run-ending loss share of one enemy, greedy+smart | <= 35% | `furnace-sovereign` 34.2% | `furnace-sovereign` 34.2% (226/661) | PASS (0.8 margin) |
| T8 | max unit share in smart winning teams | <= 70% | `boiler-knight` 54.1% | `boiler-knight` 54.1% | PASS |
| T9 | determinism | 100% identical | 0 / 300 mismatches | 0 / 300 mismatches | PASS |
| T10 | UI smoke test, seed 1 | 0 console / page errors | passed | passed, 0 errors (also seeds 3, 12, 412) | PASS |

## Other "Proof of quality" measures
All three bots' per-run records (action lists included) and summaries are **identical to round 2**
(`results/round-3/vs-round-2.txt`), so the tables in `reviews/round-2.md` still hold.

| Bot | Wins | Losses | Crashes | Softlocks | Battles | Battles at the turn cap |
|---|---|---|---|---|---|---|
| random | 79 | 921 | 0 | 0 | 12036 | 0 |
| greedy | 339 | 661 | 0 | 0 | 11773 | 0 |
| smart | 1000 | 0 | 0 | 0 | 10000 | 0 |

Run-ending loss share (greedy+smart): `furnace-sovereign` 34.2%, `iron-phalanx` 33.0%, `bramble-conclave` 32.8%.

## Fixed since last round
| ID | Status | Evidence |
|---|---|---|
| R1-F3 (T3) | **closed as accepted known failure** (not fixed) | smart 100%; Boss decision "A"; recorded in `changelog.md` and `STATUS.md` |
| R2-F1 | **fixed** | every number in `changelog.md` matches the content differences listed by `node sim/changelog-diff.js` (`content-diff.txt`), including `boiler-knight` 3 → 2, `startLives` 3 → 5 and each enemy's hp/atk; T3 is recorded as accepted; content.json hash unchanged. Small wording gaps: R3-F2 |
| R2-F2 | **fixed** | the three `enemy-furnace-sovereign.svg` grate lines are 2 px; the new stroke-width check in `check.js` passes for all 24 SVGs |
| R2-F3 | **fixed** | run-ending battles play at 352-361 ms per line (greedy 1, 4, 12; random 1); `result` is absent and `lives` keeps its old value at the click and half way through; both update at the reveal; Skip reveals in under 0.2 s, also after Replay; 0 console errors (`ui-checks.txt`). Other clues remain: R3-F1 |
| R2-F4 | **fixed** (visual judgement) | `enemy-ash-beetles` and `enemy-cinder-crew` have `#7D8A99` rims and their edges are visible on `#181A1F` (`ui/icons.png`, `ui/sell-locked.png`); style.md records the rim rule. The two small gnat bodies in `cinder-crew` stay dim, but their wings and eyes show |

## Cross-check
| Area | Item | Result | Note |
|---|---|---|---|
| Design | counts, ids, one definition per enemy member id, ability text matches value, turn cap | PASS | `check.js` |
| Design | changelog numbers match content.json | PASS | `changelog-diff.js` |
| Design | changelog lists every change | FAIL | R3-F2 |
| Engine | contract, purity, no mutation, JSON state, illegal actions throw | PASS | `check.js` |
| Engine | rules.md, including Boss decisions | PASS | 15 of 15 (`rules.test.js`) |
| UI | test ids; browser play matches the engine; 0 console errors; no outside requests | PASS | greedy 1, 3, 12; smart 412; random 2 |
| UI | readable battle playback | PASS | one speed for every battle |
| UI | outcome stays hidden until the reveal | FAIL | R3-F1 |
| Art | files for every id; XML, size, viewBox, palette, no external refs, title/aria | PASS | `check.js` |
| Art | stroke widths within the spec | PASS | `check.js` |

## Findings (new, both minor; neither affects T1-T10)
| ID | Type | Fails | Evidence | Suggested fix | Route |
|---|---|---|---|---|---|
| R3-F1 | UI polish | checklist | `ui/final-held-greedy-1.png` (`/?seed=1`, greedy actions): while the last battle is still on its first line, team cards read "Run over", the help text says the run is over, and shop, Reroll and Fight are disabled. Below floor 10 this means a loss. The programmer's Log notes the same | While the outcome is held, use neutral labels ("Battle playing") in `sellLockLabel` and `sellHelp`, and style the shop and buttons the same way after any fight. Keep `result` appearing without extra clicks; if controls are disabled during every playback, the smoke test's 30 s wait must grow too (see below) | programmer |
| R3-F2 | documentation | checklist | `changelog.md` does not mention that the third `cinder-crew` member was renamed `spark-gnat` → `cinder-wasp`. Its R1-F2 line credits greedy 86.5% → 33.9% to the late-floor retune, but enemy changes alone give 40.6%; the rest comes with the other changes, mainly `boiler-knight` (`results/round-2/comparability/compare.md`) | Add the rename under R1-F11 and say that 33.9% is the result of all round-2 changes together. Do not change content.json | designer |

## Note: playback length (information, not a finding)
At 350 ms per line (`node sim/playback-length.js`):

| Bot | Median final battle | Longest final battle | Final battles over 15 s |
|---|---|---|---|
| random | 32 lines | 31.5 s (seed 668) | 105 of 1000 |
| greedy | 40 lines | 24.8 s (seed 698) | 302 of 1000 |
| smart | 38 lines | 20.6 s (seed 290) | 36 of 1000 |

Skip is always available. The smoke test allows about 40 s for a final result, enough for these runs; it passed on
its four seeds.

## Tooling changes this round
Engine, content, bots, runner, thresholds and `smoke.spec.js` are unchanged. `check.js` gained a stroke-width rule.
In `ui.spec.js` the R1-F9 tests became the R2-F3 tests (speed, held lives, Skip, Replay), result waits were raised,
and the icon sheet now uses the game's background. Added `changelog-diff.js` and `playback-length.js`. The smoke test
now takes 13-19 s per seed (about 5 s in round 2) because the last battle plays at normal speed.

## Commands to repeat (from the repo root)
```bash
cd sim && npm install && npx playwright install chromium && cd ..
node sim/run.js --game game --bot all --seeds 1-1000 --out results/round-3     # T1-T9
cd sim && SEED=1 SMOKE_OUT=../results/round-3/smoke.png npx playwright test smoke.spec.js && cd ..      # T10
cd sim && for s in 3 12 412; do SEED=$s SMOKE_OUT=../results/round-3/smoke-seed$s.png npx playwright test smoke.spec.js; done; cd ..
cd sim && UI_OUT=../results/round-3/ui npx playwright test ui.spec.js && cd ..
node sim/check.js --game game
node --test sim/rules.test.js
node sim/changelog-diff.js
node sim/playback-length.js
node sim/run.js --game game --bot smart --replay 1                             # any seed, any bot; --attempt K
```

## Raw results
`results/round-3/`: `report.md` (its table shows T3 as plain FAIL; the acceptance is recorded here),
`targets-result.json`, `<bot>.json`, `runs/<bot>.jsonl.gz`, `run.txt`, `vs-round-2.txt`, `check.txt`, `rules-test.txt`,
`content-diff.txt`, `playback-length.md`, `smoke.txt`, `smoke*.png`, `ui-checks.txt`, `ui/`.

## Reviewer checklist
- [x] Every target row has measured round-2 and round-3 values on the same seeds
- [x] Every FAIL has a finding or a recorded Boss acceptance; each open finding has evidence, a fix and one owner
- [x] No file under `game/` or `out/` was edited; earlier results folders were not written to
- [x] Bots only use `legalActions`
- [x] The smoke test ran against the real UI over http
