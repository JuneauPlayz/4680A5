# Review round 1: 2026-12-04, game state: commit `ae59739` plus uncommitted `game/`, `out/`, `sim/`
Seeds: 1-1000 per bot (**round 2 must use the same**). Bot RNG seed = `seed * 100 + attempt`. T9 seeds: 1-100 per bot.
Simulator runtime: under 2 s. Input hashes (`shasum`): engine.js `482d68aa`, content.json `5b2a7657`, ui.js `c322796e`.

## Verdict: FAIL (5 of 10 targets pass)
The engine, determinism and UI hold up. **Balance fails**: the smart bot never loses, greedy wins too often and random
almost never wins.

## Targets
| # | Target | Threshold | Round 1 | Result |
|---|---|---|---|---|
| T1 | random win rate | 5-15% | 0.4% (4/1000) | **FAIL** |
| T2 | greedy win rate | 30-50% | 86.5% (865/1000) | **FAIL** |
| T3 | smart win rate | 60-85% | 100.0% (1000/1000) | **FAIL** |
| T4 | tier gaps | both >= 15 points | greedy-random 86.1; smart-greedy 13.5 | **FAIL** |
| T5 | crashes / non-terminating | 0 / 0 | 0 / 0 over 3000 runs | PASS |
| T6 | winnability, smart, 5 attempts | >= 95% | 100.0% (all won on attempt 1, so no retries ran) | PASS |
| T7 | max run-ending loss share of one enemy, greedy+smart | <= 35% | `bramble-conclave` 61.5% (83/135) | **FAIL** |
| T8 | max unit share in smart winning teams | <= 70% | `boiler-knight` 54.1% | PASS |
| T9 | determinism | 100% identical | 0 mismatches in 300 replays | PASS |
| T10 | UI smoke test, seed 1 | 0 console / page errors | passed with 0 errors (also seeds 3, 12, 412) | PASS |

## Other "Proof of quality" measures
| Bot | Wins | Losses | Crashes | Softlocks | Battles | Battles at the 40-turn cap |
|---|---|---|---|---|---|---|
| random | 4 | 996 | 0 | 0 | 5914 | 0 |
| greedy | 865 | 135 | 0 | 0 | 10139 | 0 |
| smart | 1000 | 0 | 0 | 0 | 10000 | 0 |

The smart bot did not lose a single battle in 10,000.

### Run-ending losses per enemy
| Enemy | random | greedy | smart | greedy+smart share |
|---|---|---|---|---|
| ash-beetles | 132 | 0 | 0 | 0% |
| thorn-patrol | 240 | 0 | 0 | 0% |
| cinder-crew | 225 | 0 | 0 | 0% |
| mire-stalkers | 239 | 0 | 0 | 0% |
| iron-phalanx | 131 | 16 | 0 | 11.9% |
| bramble-conclave | 23 | 83 | 0 | 61.5% |
| furnace-sovereign | 6 | 36 | 0 | 26.7% |

All lost battles (including ones that only cost a life) are in `results/round-1/<bot>.json`.

### Unit share in winning teams
| Unit | smart (1000 wins, T8) | greedy (865 wins) | random (4 wins) |
|---|---|---|---|
| boiler-knight | 54.1% | 69.8% | 50% |
| elder-bough | 45.8% | 54.8% | 25% |
| rivet-lance | 27.4% | 41.5% | 50% |
| nettle-kin | 12.2% | 38.2% | 25% |
| gear-herald | 9.7% | 26.7% | 50% |
| sap-weaver | 3.6% | 4.0% | 50% |
| moss-shell | 0% | 50.4% | 25% |
| spark-mite | 0% | 42.7% | 25% |
| tin-beetle | 0% | 30.3% | 25% |
| flint-rover | 0% | 17.3% | 25% |
| lantern-wisp | 0% | 12.6% | 25% |
| spore-puff | 0% | 12.3% | 0% |

### Bot behaviour (`results/round-1/behaviour.md`)
| Bot | Sells per run | Mean team size at fight | Mean unspent gold at fight | Fights with an empty team |
|---|---|---|---|---|
| random | 10.4 | 1.75 | 5.9 | 17.1% |
| greedy | 0.0 | 4.56 | 15.5 | 0.0% |
| smart | 4.9 | 4.58 | 7.5 | 0.0% |

The smart bot's attempts 1-5 play different action lists on 833 of 1000 seeds, so T6 does vary play. This withdraws
the concern raised after the tooling phase. T6 is still uninformative while T3 is 100%.

## Cross-check
| Area | Item | Result | Note |
|---|---|---|---|
| Design | 12 units, 2 tags, 6 enemies + 1 boss, 10 floors | PASS | `check.js` |
| Design | unit/tag/enemy ids unique; referenced ids exist; floor 10 is the boss | PASS | `check.js` |
| Design | enemy team member ids mean one thing | FAIL | R1-F11 |
| Design | turn cap defined | PASS | `battle.turnCap` = 40 |
| Design | targets.md has exact thresholds for T1-T10 | PASS | same numbers as the brief |
| Design | names look original | PASS | by reading them only; no external search was done |
| Engine | contract functions; imports in Node without DOM | PASS | |
| Engine | no `Math.random` / `Date` / `performance` / DOM in engine.js | PASS | grep |
| Engine | `step` does not mutate input (20 states); state is plain JSON; illegal actions throw | PASS | `check.js` |
| Engine | matches rules.md (economy, lives, duplicates, order, battle steps, synergies, turn cap) | PASS | 14 of 14 hand-computed tests, `sim/rules.test.js` |
| Engine | Boss decisions: lives and same-floor retry; copies take own slots; bought order | PASS | same tests |
| Engine | programmer reading: team-wide start buffs include the source, one event with `target: null` | PASS | consistent with rules.md; make it explicit (R1-F12) |
| Engine | programmer reading: clash `playerDamage` = damage dealt by the player unit | PASS | rules.md leaves `d1` undefined (R1-F12) |
| UI | all required `data-testid`s; `?seed=N`; current seed shown | PASS | extra `seed` and `lives` ids are harmless |
| UI | browser play matches the engine action for action | PASS | greedy 1, 12, 3; smart 412; random 2 (`sim/ui.spec.js`) |
| UI | 0 console errors; no requests outside the local server | PASS | same runs |
| UI | playback advances, Skip and Replay work; New run resets; bad seed falls back | PASS | `sim/ui.spec.js` |
| UI | colours from style.md (programmer used placeholders) | FAIL | R1-F6 |
| UI | `logo`, `gold`, `heart` assets used (programmer did not use them) | FAIL | R1-F7 |
| UI | player can follow synergies and the battle | FAIL | R1-F8, R1-F9 |
| Art | SVG for every unit, enemy and tag id, with the agreed `unit-`/`enemy-`/`tag-` names | PASS | 21 required + 3 extra |
| Art | valid XML, <= 4 KB, `viewBox="0 0 64 64"`, no external refs / text / images, title and aria-label | PASS | `check.js` (uses `xmllint`) |
| Art | palette from style.md | PASS | hex values checked by `check.js` |
| Art | readable at 32 px | PASS | visual check of `results/round-1/ui/icons.png`; dark enemy icons are the weakest |
| Art | stroke widths follow the icon spec | FAIL | R1-F10 |

## Findings
| ID | Type | Fails | Evidence | Suggested fix | Route |
|---|---|---|---|---|---|
| R1-F1 | balance / rules | T1 | random 0.4%. It sells 10.4 times per run and fights with an empty team in 17.1% of fights. Seed 1: `--bot random --replay 1` sells its whole team and loses on floor 2 | Enemy numbers alone did not reach both T1 and T2 (all enemies -1 hp -1 atk: random 4.4%, greedy 96.9%). Tested fix: make `sell` legal only when the team is full, plus the numbers in R1-F5: random 9.0%. **This narrows Boss decision 3A** (sell and rebuy to reorder would only work with a full team), so get the Boss's approval before adopting it; the programmer then implements the rule | designer |
| R1-F2 | balance | T2 | greedy 86.5%; `--bot greedy --replay 1` wins in 15 actions | Raise every member of `iron-phalanx`, `bramble-conclave`, `furnace-sovereign` by +4 hp +1 atk: greedy 33.7% (`results/round-1/whatif/late-plus.json`). With R1-F1 use the R1-F5 numbers instead: greedy 39.2% | designer |
| R1-F3 | balance | T3 | smart 100%, 0 of 10,000 battles lost. `--bot smart --replay 1` ends with five `boiler-knight`s | **No tested change meets T3 together with T2.** Late floors +9 hp +3 atk: smart 91.7%, greedy 0.9%. Copy limits move smart most: at most 2 copies with late +6/+2: smart 87.0%, greedy 7.7%; at most 1 copy: smart 19.7%, greedy 1.0%. Both limits touch Boss decision 2A. Next step: try stronger answers to stacked front-line units on floors 9-10 and weaker high-end stacking (`boiler-knight`), measured with `sim/whatif.js`; if T2 and T3 still conflict, take the target or bot definition question to the Boss and do not change it silently | designer |
| R1-F4 | balance | T4 | smart-greedy is 13.5 points (needs 15) | Follows from R1-F2: late +4/+1 gives a 66.3-point gap; the R1-F5 candidate gives 60.8 | designer |
| R1-F5 | balance | T7 | `bramble-conclave` causes 61.5% of greedy+smart losses; `--bot greedy --replay 12` dies there on floor 9 | Best tested set (`whatif/candidate-b.json`, **with** the R1-F1 sell rule): `startLives` 5; per member `iron-phalanx` +3 hp +1 atk, `bramble-conclave` +2 hp +1 atk, `furnace-sovereign` +4 hp +1 atk. Result: T1 9.0% PASS, T2 39.2% PASS, T4 PASS, **T7 36.3% (still 1.3 over)**, T3 100% FAIL. Needs one more small shift of difficulty from the boss to an earlier floor | designer |
| R1-F6 | UI / art consistency | checklist | `game/index.html:9-12` uses `#1c1f1a`, `#282d25`, `#343b30`, `#4d5647`, `#d3a94b`, `#8fbf6a`, `#d9765f` and others, none in style.md | Set the `:root` variables to the style.md values: bg `#181A1F`, gold `#F2C96B`, win `#8BD468`, loss `#D94E34`, disabled `#7D8A99`, outlines `#0E1014`. Add style.md to the programmer's inputs | programmer |
| R1-F7 | UI | checklist | `game/assets/logo.svg`, `gold.svg`, `heart.svg` exist but are never referenced | Show the logo beside the title, the coin beside Gold and the heart beside Lives; keep the numbers as the only text inside `data-testid="gold"` | programmer |
| R1-F8 | UI readability | checklist | `results/round-1/ui/battle.png`: synergy help gives thresholds but no bonus values or active state; the bramble tag icon at 16 px (`index.html:33`) is hard to make out | Print each tier's values from `tags[].bonuses`, show the team's current count and active tier, and draw tag icons at 24 px or more | programmer |
| R1-F9 | UI readability | checklist | `game/ui.js:57-63`: `render()` runs before `playBattle()`, so `result`, new floor, gold and shop appear before the 350 ms-per-line playback shows the fight | Hold the outcome banner until playback ends or is skipped, or state the outcome as intentional. If delayed, `result` must still appear without extra clicks so the smoke test passes | programmer |
| R1-F10 | art spec | checklist | style.md allows 2.5 / 3 outlines and 1.5-2 details; found 6 and 7 in `unit-sap-weaver`, 6 in `tag-bramble`, 5 in `enemy-bramble-conclave`, 3.5 in `unit-sap-weaver` and `logo`, 1 and 3 in `unit-lantern-wisp` | Turn the thick strokes into filled paths and bring the rest into range, or document the exception in style.md | artist |
| R1-F11 | content clarity | checklist | In `content.json`, `thorn-stalker` appears twice in `bramble-conclave`, once with `bonusDamage` and once with no ability; `spark-gnat` (hp 4 / 5) and `piston-guard` (7/3 and 6/4) also differ under one id and name | Give variants their own id and name, or make the copies identical and re-run the same seeds | designer |
| R1-F12 | rules wording | checklist | rules.md does not say that team-wide buffs include the source or what clash `playerDamage` means; targets.md leaves "off-tag" and "strongly preferring to replace" loose (readings at the top of `sim/bots/smart.js`) | Write those four readings into rules.md and targets.md, or state different ones (changing a bot reading changes T3, T6 and T8) | designer |
| R1-F13 | tooling (fixed) | own checklist | Tooling-phase `sim/check.js` expected `assets/<id>.svg`, which would have failed every correct asset | Fixed this round to the agreed `unit-`/`enemy-`/`tag-` names, with XML and palette checks added; nothing further needed | playtester |

## What-if evidence (not the shipped game)
Measured on in-memory copies; nothing under `game/` or `out/` was edited. Smart is 1 attempt in the first two tables.
- One content change at a time: `results/round-1/whatif/ablation.md`
- Rule changes (wrapping `legalActions`): `results/round-1/whatif/rules.md`
- Candidate sets, full reports: `results/round-1/whatif/candidate/`, `candidate-b/`, `late-plus/`, `search-best/`
- Two random searches over enemy, economy and synergy numbers (about 850 variants on 1000 seeds, about 4650 on 300
  seeds) found no set passing T1 or T3 under the shipped rules: `whatif/search-1.log`, `search-2.log`. The searches
  were exploratory and are not re-runnable; their best set is saved as `whatif/search-best.json`. This does not prove
  that no such set exists.

## Commands to repeat (from the repo root)
```bash
cd sim && npm install && npx playwright install chromium && cd ..
node sim/run.js --game game --bot all --seeds 1-1000 --out results/round-1     # T1-T9; round 2: --out results/round-2
cd sim && SEED=1 SMOKE_OUT=../results/round-1/smoke.png npx playwright test smoke.spec.js && cd ..     # T10 (also SEED=3, 12, 412)
cd sim && UI_OUT=../results/round-1/ui npx playwright test ui.spec.js && cd ..
node sim/check.js --game game
node --test sim/rules.test.js
node sim/behaviour.js
node sim/run.js --game game --bot greedy --replay 12                           # any seed, any bot; --attempt K
node sim/ablate.js
node sim/rulewhatif.js
node sim/whatif.js --patch results/round-1/whatif/late-plus.json
node sim/whatif.js --patch results/round-1/whatif/candidate-b.json --sell-only-when-full
```

## Raw results
`results/round-1/`: `report.md`, `targets-result.json`, `<bot>.json`, `runs/<bot>.jsonl.gz` (every run with its action
list), `check.txt`, `rules-test.txt`, `smoke.txt`, `smoke*.png`, `ui-checks.txt`, `ui/`, `behaviour.md`, `whatif/`.

## Fixed since last round
First review round: nothing to compare.

## Reviewer checklist
- [x] Every target row has a measured number, with commands to reproduce
- [x] Every FAIL has a finding; each finding has evidence, a suggested fix and one owner
- [x] No game, content or art file was edited
- [x] Bots choose only from `legalActions` (what-if rules filter that list)
- [x] The smoke test ran against the real UI over http
