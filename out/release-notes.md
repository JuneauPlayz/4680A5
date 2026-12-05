# Bramble & Brass: release notes

A small original roguelike autobattler for the browser: draft a team between fights and climb 10 floors to a boss.

**Status: shipped.** Final review (round 4): 9 of 10 targets pass; T3 fails and is accepted by the boss.

## What is in the build
- 12 player units, 2 synergy tags, 6 enemy teams and 1 boss over 10 floors (all numbers in `game/content.json`)
- Losing a battle costs a life; you shop and retry the same floor (5 lives)
- Each copy of a unit takes its own team slot; units fight in the order bought
- Selling is allowed only when the team is full (5 units)
- Deterministic engine, battle playback with Skip and Replay, SVG art, `?seed=N`
- Rules, targets and changelog in `out/design/`; art style in `out/art/style.md`; simulator and tests in `sim/`

## Review rounds (seeds 1-1000 per bot in every round)
| Target | Threshold | Round 1 | Round 2 | Round 3 | Round 4 |
|---|---|---|---|---|---|
| T1 random win rate | 5-15% | 0.4% FAIL | 7.9% PASS | 7.9% PASS | 7.9% PASS |
| T2 greedy win rate | 30-50% | 86.5% FAIL | 33.9% PASS | 33.9% PASS | 33.9% PASS |
| T3 smart win rate | 60-85% | 100% FAIL | 100% FAIL | 100% FAIL (accepted) | 100% FAIL (accepted) |
| T4 tier gaps (points) | each >= 15 | 86.1 / 13.5 FAIL | 26.0 / 66.1 PASS | 26.0 / 66.1 PASS | 26.0 / 66.1 PASS |
| T5 crashes / non-terminating | 0 / 0 | PASS | PASS | PASS | PASS |
| T6 winnability | >= 95% | 100% PASS | 100% PASS | 100% PASS | 100% PASS |
| T7 worst enemy loss share | <= 35% | 61.5% FAIL | 34.2% PASS | 34.2% PASS | 34.2% PASS |
| T8 top unit share, smart wins | <= 70% | 54.1% PASS | 54.1% PASS | 54.1% PASS | 54.1% PASS |
| T9 determinism | 100% | PASS | PASS | PASS | PASS |
| T10 UI smoke test | 0 errors | PASS | PASS | PASS | PASS |

- Round 1 failed T1, T2, T3, T4 and T7.
- Fixed afterwards: sell only when full, more lives, retuned enemy teams, a weaker `boiler-knight` shield, UI colours, assets and readability, and icon strokes.
- After round 2: changelog corrected, one icon stroke and two dark silhouettes fixed, final-battle playback slowed to normal speed.
- After round 3: controls and labels no longer reveal the outcome during the final battle; changelog completed.

## Known issues
Accepted by the boss:
- **T3:** the smart bot wins all 1000 seeds, so the game is too easy for a player who builds around a synergy. In the tested late-floor options, whenever smart fell to 85% or less, greedy fell below 1%. That grid was limited and does not prove no fix exists.
- **R4-F1:** after the final battle, gold gets no income and the shop does not refresh, so an attentive player can guess the run is over before playback ends. Minor; affects no target.

Limits of the measurements:
- T6 says little while the smart bot never loses.
- T7 passes by only 0.8 points.

Note: the final battle plays at normal speed and can take about 30 seconds; Skip is always available.

## How to run
```bash
npx http-server game
```
Open the printed address; add `?seed=N` to replay a seed. Test commands are listed in `reviews/round-4.md`.
