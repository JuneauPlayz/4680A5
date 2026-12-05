# Review round 4 (re-check): 2026-12-04, game state: commit `ae59739` plus uncommitted `game/`, `out/`, `sim/`
Seeds: 1-1000 per bot (**same as rounds 1-3**). Bot RNG seed = `seed * 100 + attempt`. T9 seeds: 1-100 per bot.
Input hashes (`shasum`): engine.js `342976b6` and content.json `95dbeffe` (unchanged since round 2), index.html
`73dc0a2c` (unchanged), ui.js `01eceb5e`, changelog.md `f0c7fa16`.

## Verdict: FAIL (9 of 10 targets pass); the one failure, T3, is accepted by the Boss
T3 stays a measured FAIL, accepted as a known failure (Boss decision "A"). No other target fails. R3-F1 and R3-F2 are
fixed. One new minor finding (R4-F1); I do not think it should hold the release.

## Targets
| # | Target | Threshold | Round 3 | Round 4 | Result |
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

All per-run records and bot summaries are **identical to round 3** (`results/round-4/vs-round-3.txt`): 79 / 339 /
1000 wins for random / greedy / smart, 0 crashes, 0 softlocks, 0 battles at the turn cap. Loss and unit-share tables
in `reviews/round-2.md` still hold.

## Fixed since last round
| ID | Status | Evidence |
|---|---|---|
| R3-F1 | **fixed** | While the last battle plays, no "run over" or "out of lives" text is on the page, and Fight, Reroll, shop and team locks match what an ongoing run would show. Tested on greedy 1 and 4 (losses), random 1 and smart 1 (wins), random 3 (ends with 4 units). Using a live-looking control only reveals the result: gold and team size do not change. With no click, `result` still appears on its own at 352-361 ms per line. 0 console errors (`ui-checks.txt`, `ui/held-controls-*.png`) |
| R3-F2 | **fixed** | `changelog.md` records the `spark-gnat` → `cinder-wasp` rename under R1-F11 and says 33.9% comes from all round-2 changes, with enemy changes alone at 40.6%. Re-measured: 40.6% and 33.9% (`compare.md`). content.json unchanged |

## Cross-check
| Area | Item | Result | Note |
|---|---|---|---|
| Design | counts, ids, one definition per enemy member id, ability text, turn cap | PASS | `check.js` |
| Design | changelog matches content.json | PASS | `content-diff.txt` is the same as round 3 |
| Engine | contract, purity, no mutation, JSON state, illegal actions throw | PASS | `check.js` |
| Engine | rules.md, including Boss decisions | PASS | 15 of 15 (`rules.test.js`) |
| UI | test ids; browser play matches the engine; 0 console errors; no outside requests | PASS | greedy 1, 3, 12; smart 412; random 2 |
| UI | readable playback; result and lives held until the reveal; Skip and Replay | PASS | `ui.spec.js`, 20 of 20 |
| UI | nothing else gives the outcome away early | FAIL | R4-F1 |
| Art | files, XML, size, viewBox, palette, stroke widths, no external refs | PASS | `check.js`; art unchanged since round 3 |

## Findings (new)
| ID | Type | Fails | Evidence | Suggested fix | Route |
|---|---|---|---|---|---|
| R4-F1 | UI polish (minor; no target affected) | checklist | Gold and shop still hint that the run ended. In the five R3-F1 runs every earlier fight added 4 or 5 gold, and the last added 0; the shop is also not refreshed (`ui-checks.txt`, "gold change per fight"; `/?seed=1`, greedy actions: gold stays 38). The programmer's Log notes this | Accept it as a known limitation for this release. If it is fixed later, hold gold, shop, floor and lives at their pre-battle values during **every** playback, so all fights look alike, without calling the engine differently; the smoke test's 20 s wait after the first fight must then allow for the playback, or click Skip | programmer |

## Note on T10
Because controls now look live during the last battle, the smoke test's buy loop clicks one and so ends that playback
early (about 12 s per seed, against 13-19 s in round 3). T10 still passes as defined ("plays/advances until `result`
appears"), but the smoke test no longer shows that `result` appears with no click. `ui.spec.js` covers that
("run-ending battle ... (watch)" and the R3-F1 tests).

## Tooling changes this round
Added five R3-F1 tests to `sim/ui.spec.js`. Engine, content, bots, runner, thresholds, `check.js`, `rules.test.js` and
`smoke.spec.js` are unchanged.

## Commands to repeat (from the repo root)
```bash
cd sim && npm install && npx playwright install chromium && cd ..
node sim/run.js --game game --bot all --seeds 1-1000 --out results/round-4     # T1-T9
cd sim && SEED=1 SMOKE_OUT=../results/round-4/smoke.png npx playwright test smoke.spec.js && cd ..      # T10
cd sim && for s in 3 12 412; do SEED=$s SMOKE_OUT=../results/round-4/smoke-seed$s.png npx playwright test smoke.spec.js; done; cd ..
cd sim && UI_OUT=../results/round-4/ui npx playwright test ui.spec.js && cd ..  # about 4 minutes
node sim/check.js --game game
node --test sim/rules.test.js
node sim/changelog-diff.js
node sim/compare-round1.js
node sim/run.js --game game --bot smart --replay 1                             # any seed, any bot; --attempt K
```

## Raw results
`results/round-4/`: `report.md` (its table shows T3 as plain FAIL; the acceptance is recorded here),
`targets-result.json`, `<bot>.json`, `runs/<bot>.jsonl.gz`, `run.txt`, `vs-round-3.txt`, `check.txt`, `rules-test.txt`,
`content-diff.txt`, `compare.md`, `smoke.txt`, `smoke*.png`, `ui-checks.txt`, `ui/`.

## Reviewer checklist
- [x] Every target row has a measured value on the same seeds
- [x] Every FAIL has a finding or a recorded Boss acceptance; the open finding has evidence, a fix and one owner
- [x] No file under `game/` or `out/` was edited; earlier results folders were not written to
- [x] Bots only use `legalActions`
- [x] The smoke test ran against the real UI over http
