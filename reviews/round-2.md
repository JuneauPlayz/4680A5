# Review round 2: 2026-12-04, game state: commit `ae59739` plus uncommitted `game/`, `out/`, `sim/`
Seeds: 1-1000 per bot (**same as round 1**). Bot RNG seed = `seed * 100 + attempt`. T9 seeds: 1-100 per bot.
Simulator runtime: about 1 s. Input hashes (`shasum`): engine.js `342976b6`, content.json `95dbeffe`, ui.js `7dce56e4`,
index.html `73dc0a2c`, rules.md `85eb8e23`, targets.md `b66f12cc`.

## Verdict: FAIL (9 of 10 targets pass)
Only **T3** fails: the smart bot still wins every run. A Boss decision on it is pending; neither the target nor the
smart bot's strategy was changed.

## Targets
| # | Target | Threshold | Round 1 | Round 2 | Result |
|---|---|---|---|---|---|
| T1 | random win rate | 5-15% | 0.4% | 7.9% (79/1000) | PASS |
| T2 | greedy win rate | 30-50% | 86.5% | 33.9% (339/1000) | PASS |
| T3 | smart win rate | 60-85% | 100.0% | 100.0% (1000/1000) | **FAIL** |
| T4 | tier gaps (greedy-random; smart-greedy) | both >= 15 points | 86.1; 13.5 | 26.0; 66.1 | PASS |
| T5 | crashes / non-terminating | 0 / 0 | 0 / 0 | 0 / 0 over 3000 runs | PASS |
| T6 | winnability, smart, 5 attempts | >= 95% | 100.0% | 100.0% (no retries needed) | PASS |
| T7 | max run-ending loss share of one enemy, greedy+smart | <= 35% | `bramble-conclave` 61.5% | `furnace-sovereign` 34.2% (226/661) | PASS (0.8 margin) |
| T8 | max unit share in smart winning teams | <= 70% | `boiler-knight` 54.1% | `boiler-knight` 54.1% | PASS |
| T9 | determinism | 100% identical | 0 / 300 mismatches | 0 / 300 mismatches | PASS |
| T10 | UI smoke test, seed 1 | 0 console / page errors | passed | passed, 0 errors (also seeds 3, 12, 412) | PASS |

## Comparability with round 1
| Item | Status |
|---|---|
| Seeds, bot RNG formula, T9 sample, thresholds | unchanged |
| Bot logic | **unchanged.** targets.md now states the readings the smart bot already used; only a comment in `bots/smart.js` changed |
| Engine and bots on round-1 content | **3000 of 3000 runs identical** to round 1 (result, floor, action list, final team): `node sim/compare-round1.js` |
| Round-1 content | never committed, so `sim/round1-content.js` rebuilds it by reversing each change; the run-for-run match above supports the rebuild |
| Effect of the sell rule | `legalActions` now offers fewer actions, so the random bot takes different paths on the same seeds. This is the intended change, not a tooling change |
| Smart bot | played **the same actions as round 1 on 1000 of 1000 seeds**: it never loses and only sells with a full team, so this round's changes did not affect its choices. That is why T3 and T8 are identical |
| `sim/rules.test.js` | 12 of 14 passed before updating (the 2 failures sold from a team that was not full). Updated those 2, added a sell-rule test and a one-event assertion for team buffs: 15 of 15 pass. Does not affect T1-T10 |
| Other tooling | `check.js`: two new content checks. `ui.spec.js`: new R1-F6 to F9 tests; result waits raised to 30 s. `smoke.spec.js` unchanged |
| Round-1 what-if scripts | `ablate.js` and `rulewhatif.js` now start from round-2 content, so re-running them no longer reproduces the round-1 tables |

**Pre-existing files:** `results/round-2/` already held a report dated 22:14, which this review did not create. It
shows random 0.1% and greedy 33.9%, the same as the "round 2 without sell only when full" row below, so it fits the
new content on the engine before the sell rule. It is preserved in `results/round-2/pre-review-2214/` and is not used
for any verdict.

### Which change did what (seeds 1-1000, smart 1 attempt; `results/round-2/comparability/compare.md`)
| Content | random | greedy | smart | worst enemy (T7) |
|---|---|---|---|---|
| round 1 | 0.4% | 86.5% | 100% | bramble-conclave 61.5% |
| round 1 + only sell-when-full | 36.9% | 86.5% | 100% | bramble-conclave 61.5% |
| round 1 + only startLives 3 → 5 | 1.3% | 86.5% | 100% | bramble-conclave 61.5% |
| round 1 + only enemy teams | 0.0% | 40.6% | 100% | furnace-sovereign 34.8% |
| round 1 + only boiler-knight shield 3 → 2 | 0.4% | 85.4% | 100% | bramble-conclave 62.3% |
| round 2 without boiler-knight change | 9.0% | 40.6% | 100% | furnace-sovereign 34.8% |
| **round 2** | **7.9%** | **33.9%** | **100%** | **furnace-sovereign 34.2%** |

## Other "Proof of quality" measures
| Bot | Wins R1 → R2 | Losses R2 | Crashes | Softlocks | Battles R2 | Battles at the turn cap |
|---|---|---|---|---|---|---|
| random | 4 → 79 | 921 | 0 | 0 | 12036 | 0 |
| greedy | 865 → 339 | 661 | 0 | 0 | 11773 | 0 |
| smart | 1000 → 1000 | 0 | 0 | 0 | 10000 | 0 |

### Run-ending losses per enemy (round 1 → round 2)
| Enemy | random | greedy | smart | greedy+smart share |
|---|---|---|---|---|
| ash-beetles | 132 → 0 | 0 → 0 | 0 → 0 | 0% → 0% |
| thorn-patrol | 240 → 1 | 0 → 0 | 0 → 0 | 0% → 0% |
| cinder-crew | 225 → 0 | 0 → 0 | 0 → 0 | 0% → 0% |
| mire-stalkers | 239 → 2 | 0 → 0 | 0 → 0 | 0% → 0% |
| iron-phalanx | 131 → 590 | 16 → 218 | 0 → 0 | 11.9% → 33.0% |
| bramble-conclave | 23 → 214 | 83 → 217 | 0 → 0 | 61.5% → 32.8% |
| furnace-sovereign | 6 → 114 | 36 → 226 | 0 → 0 | 26.7% → 34.2% |

### Unit share in winning teams (round 2)
| Unit | smart (T8) | greedy | random |
|---|---|---|---|
| boiler-knight | 54.1% | 76.4% | 55.7% |
| elder-bough | 45.8% | 53.7% | 57.0% |
| rivet-lance | 27.4% | 38.6% | 29.1% |
| nettle-kin | 12.2% | 28.9% | 40.5% |
| gear-herald | 9.7% | 27.7% | 39.2% |
| sap-weaver | 3.6% | 3.8% | 39.2% |
| spark-mite | 0% | 46.3% | 31.6% |
| moss-shell | 0% | 42.2% | 17.7% |
| tin-beetle | 0% | 33.3% | 29.1% |
| spore-puff | 0% | 12.1% | 20.3% |
| flint-rover | 0% | 8.8% | 5.1% |
| lantern-wisp | 0% | 2.7% | 6.3% |

Random bot behaviour, round 1 → 2: mean team size at fight 1.75 → 3.87; fights with an empty team 17.1% → 2.3%.

## Fixed since last round
| ID | Status | Evidence |
|---|---|---|
| R1-F1 (T1) | **fixed** | random 7.9%. `sell` offered only at team size 5 and `step` throws otherwise (`rules.test.js`); locked slot explains itself in the UI with no error (`ui/sell-locked.png`) |
| R1-F2 (T2) | **fixed** | greedy 33.9% |
| R1-F3 (T3) | **still failing** | smart 100%; `--bot smart --replay 1` wins. Waiting for the Boss; see below |
| R1-F4 (T4) | **fixed** | gaps 26.0 and 66.1 |
| R1-F5 (T7) | **fixed** | worst enemy 34.2%; `--bot greedy --replay 4` ends at `furnace-sovereign`. The numbers differ from the changelog: R2-F1 |
| R1-F6 | **fixed** | every hex colour in `index.html` and `ui.js` is in style.md; no `rgb()`/`hsl()` (`ui.spec.js`) |
| R1-F7 | **fixed** | logo, coin and heart load and are visible; `gold` test id still holds only a number |
| R1-F8 | **fixed** | tier values, team counts and active tier shown; tag icons at least 24 px (`ui/team-full.png`) |
| R1-F9 | **fixed** | no `result` element at the click that ends a run (seeds: greedy 1, 4, 12; random 1); it appears after playback without extra clicks. Floor, lives and gold still update at once, and a banner says so. Remaining problem on the last battle: R2-F3 |
| R1-F10 | **fixed** for the listed files | the five files are in range and valid. One file the round-1 list missed is still out: R2-F2 |
| R1-F11 | **fixed** | each enemy member id has one definition (new check in `check.js`) |
| R1-F12 | **fixed** | rules.md states both readings (buffs include the source, one event; clash damage is "dealt by"); targets.md states off-tag, sell preference and reroll cap |

## Cross-check
| Area | Item | Result | Note |
|---|---|---|---|
| Design | 12 units, 2 tags, 6 enemies + 1 boss, 10 floors; ids unique and referenced ids exist | PASS | `check.js` |
| Design | one definition per enemy member id; ability text matches its value; turn cap defined | PASS | `check.js` |
| Design | targets.md thresholds exact and unchanged | PASS | same numbers as round 1 |
| Design | changelog matches content.json | FAIL | R2-F1 |
| Design | names look original (including `cinder-wasp`, `piston-striker`, `thorn-lurker`) | PASS | by reading only; no external search |
| Engine | contract; no `Math.random` / `Date` / DOM; no input mutation; JSON state; illegal actions throw | PASS | `check.js` |
| Engine | rules.md, including the new sell rule | PASS | 15 of 15 (`rules.test.js`) |
| Engine | Boss decisions: lives; copies take own slots (no copy limit); bought order; sell only when full | PASS | same tests |
| UI | test ids, `?seed=N`, seed shown | PASS | |
| UI | browser play matches the engine; 0 console errors; nothing requested outside the local server | PASS | greedy 1, 3, 12; smart 412; random 2 |
| UI | readable battle playback | FAIL | R2-F3 |
| Art | files for every id; XML, size, viewBox, palette, no external refs, title/aria | PASS | `check.js` |
| Art | stroke widths follow the spec | FAIL | R2-F2 |
| Art | enemies read at small size on the game's background | FAIL | R2-F4 (visual judgement) |

## Findings (open)
| ID | Type | Fails | Evidence | Suggested fix | Route |
|---|---|---|---|---|---|
| R1-F3 | balance (carried over) | T3 | smart 100%, 0 of 10,000 battles lost; no tested option below meets T3 with T2 | Put the table below to the Boss; apply nothing until the decision is made | designer |
| R2-F1 | documentation | checklist | `out/design/changelog.md` disagrees with content.json. (a) `boiler-knight` shield 3 → 2 is in the content, but R1-F3 says no content-only change was adopted. (b) It says every `furnace-sovereign` member got +4 hp: `slag-warden` and `sovereign-core` got +3. (c) It says every `iron-phalanx` member got +3 hp: `piston-striker` got +4. (d) It says `startLives` 4 → 5; round 1 shipped 3 | Correct the changelog and **keep the content**: making the enemies match the text gives T7 36.4% (FAIL) with the new shield value (`comparability/changelog-numbers.txt`). Reverting the shield alone moves T1/T2 to 9.0% / 40.6%, still passing | designer |
| R2-F2 | art spec | checklist | `game/assets/enemy-furnace-sovereign.svg:18-20` uses stroke width 2.5; enemies allow 3 (outline) or 1.5-2 (detail). Present in round 1 and missed by that review | Set the three lines to `2` | artist |
| R2-F3 | UI readability | checklist | The run-ending battle plays 33-42 log lines in about 3.5 s (`ui.js` `FINAL_PLAYBACK_MS`), while other battles use 350 ms per line; `lives` already reads 0 at the click (greedy seeds 1, 4, 12 in `ui-checks.txt`) | Play the last battle at normal speed (Skip stays available) and hold the `lives` number until the result is revealed. The 5 s limit that prompted the cap came from `ui.spec.js` and is now 30 s | programmer |
| R2-F4 | art readability | checklist | On the new dark cards (`#181A1F`), the `#0E1014` silhouettes of `enemy-ash-beetles` and `enemy-cinder-crew` nearly vanish (`ui/sell-locked.png`, `ui/team-full.png`) | Add a `#7D8A99` or `#D94E34` rim around the dark enemy silhouettes, within the palette | artist |

## T3: information for the pending decision (nothing applied)
Extra stats per member on floors 7-10, on top of round-2 content; smart 1 attempt (`results/round-2/t3-options.md`).

| Change | Shipped rules: greedy / smart | At most 2 copies: greedy / smart | At most 1 copy: greedy / smart |
|---|---|---|---|
| none | 33.9% / 100% | 32.0% / 100% | 12.9% / 97.0% |
| +2 hp +1 atk | 7.5% / 99.7% | 5.9% / 98.2% | 0.7% / 17.4% |
| +4 hp +1 atk | 3.3% / 98.8% | 2.0% / 88.2% | 0.1% / 4.8% |
| +6 hp +2 atk | 0.1% / 92.5% | 0.0% / 25.0% | 0.0% / 0.0% |
| +8 hp +3 atk | 0.0% / 37.7% | 0.0% / 0.0% | 0.0% / 0.0% |

- In these rows, whenever the smart bot drops to 85% or less, greedy is under 1%, far below T2.
- Copy limits would change Boss decision "2. A" and need approval.
- This is a limited grid on late floors only. It does not show that no content or mechanic change can meet both.

## Commands to repeat (from the repo root)
```bash
cd sim && npm install && npx playwright install chromium && cd ..
node sim/run.js --game game --bot all --seeds 1-1000 --out results/round-2     # T1-T9
cd sim && SEED=1 SMOKE_OUT=../results/round-2/smoke.png npx playwright test smoke.spec.js && cd ..      # T10
cd sim && for s in 3 12 412; do SEED=$s SMOKE_OUT=../results/round-2/smoke-seed$s.png npx playwright test smoke.spec.js; done; cd ..
cd sim && UI_OUT=../results/round-2/ui npx playwright test ui.spec.js && cd ..
node sim/check.js --game game
node --test sim/rules.test.js
node sim/compare-round1.js
node sim/behaviour.js
node sim/t3-options.js
node sim/run.js --game game --bot greedy --replay 4                            # any seed, any bot; --attempt K
```

## Raw results
`results/round-2/`: `report.md`, `targets-result.json`, `<bot>.json`, `runs/<bot>.jsonl.gz`, `run.txt`, `check.txt`,
`rules-test.txt`, `smoke.txt`, `smoke*.png`, `ui-checks.txt`, `ui/`, `behaviour.md`, `t3-options.md`,
`comparability/`, `pre-review-2214/`. `results/round-1/` was not written to.

## Reviewer checklist
- [x] Every target row has measured round-1 and round-2 values on the same seeds
- [x] Every FAIL has a finding; each open finding has evidence, a suggested fix and one owner
- [x] No file under `game/` or `out/` was edited
- [x] T3 reported as measured; target and smart-bot strategy unchanged
- [x] The smoke test ran against the real UI over http
