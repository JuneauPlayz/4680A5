# Simulator report

Game: `game + patch results/round-1/whatif/late-plus.json (WHAT-IF, not the shipped game)`
Seeds: 1-1000. Runtime: 1.5s. Command: `node sim/whatif.js --patch results/round-1/whatif/late-plus.json --out results/round-1/whatif/late-plus`
Thresholds: out/design/targets.md (same numbers as the brief)


| # | Target | Threshold | Measured | Result |
|---|---|---|---|---|
| T1 | random win rate | 5-15% | 0.0% | FAIL |
| T2 | greedy win rate | 30-50% | 33.7% | PASS |
| T3 | smart win rate | 60-85% | 100.0% | FAIL |
| T4 | tier gaps | >= 15 points | greedy-random 33.7, smart-greedy 66.3 | PASS |
| T5 | crashes / softlocks | 0 / 0 | 0 / 0 (3000 runs + 0 retries) | PASS |
| T6 | winnability (smart, 5 attempts) | >= 95% | 100.0% | PASS |
| T7 | max loss share of one enemy (greedy+smart) | <= 35% | bramble-conclave 54.0% | FAIL |
| T8 | max unit share in smart winning teams | <= 70% | boiler-knight 54.2% | PASS |
| T9 | determinism (replay of first 100 seeds per bot) | 0 mismatches | 0 of 300 | PASS |
| T10 | UI smoke test | 0 console errors | run `npm run smoke` | SEPARATE |

| Bot | Runs | Win rate | Losses | Crashes | Softlocks | Battles | Capped battles |
|---|---|---|---|---|---|---|---|
| random | 1000 | 0.0% | 1000 | 0 | 0 | 5831 | 0 |
| greedy | 1000 | 33.7% | 663 | 0 | 0 | 10227 | 0 |
| smart | 1000 | 100.0% | 0 | 0 | 0 | 10002 | 0 |

## Run-ending loss share per enemy (greedy + smart)
- bramble-conclave: 54.0%
- iron-phalanx: 37.3%
- furnace-sovereign: 8.7%

## random
- run-ending losses by enemy: {"thorn-patrol":240,"ash-beetles":132,"mire-stalkers":239,"iron-phalanx":160,"cinder-crew":225,"bramble-conclave":4}
- all lost battles by enemy: {"ash-beetles":969,"thorn-patrol":747,"cinder-crew":554,"mire-stalkers":460,"iron-phalanx":265,"bramble-conclave":5}
- loss example seeds: {"thorn-patrol":[1,10,20,24,36,39,40,58,60,63],"ash-beetles":[2,11,17,23,28,46,54,69,73,91],"mire-stalkers":[3,13,15,21,29,30,34,37,42,45],"iron-phalanx":[4,9,19,22,27,33,35,38,48,50],"cinder-crew":[5,6,7,8,12,14,16,18,25,26],"bramble-conclave":[187,334,768,965]}
- highest floor reached: {"1":132,"2":240,"3":128,"4":97,"5":159,"6":80,"7":144,"8":16,"9":4}
- unit share in winning teams: no wins

## greedy
- run-ending losses by enemy: {"iron-phalanx":247,"bramble-conclave":358,"furnace-sovereign":58}
- all lost battles by enemy: {"iron-phalanx":741,"bramble-conclave":1074,"furnace-sovereign":174}
- loss example seeds: {"iron-phalanx":[1,12,24,28,30,51,55,58,63,68],"bramble-conclave":[3,4,6,8,10,11,13,15,20,21],"furnace-sovereign":[18,44,54,72,128,145,165,176,179,181]}
- highest floor reached: {"7":247,"9":358,"10":395}
- unit share in winning teams: boiler-knight 81.3%, elder-bough 50.1%, spark-mite 46.3%, moss-shell 39.8%, rivet-lance 38.0%, tin-beetle 30.6%, nettle-kin 29.1%, gear-herald 28.2%, spore-puff 13.4%, flint-rover 12.2%, sap-weaver 3.6%, lantern-wisp 2.4%

## smart
- run-ending losses by enemy: {}
- all lost battles by enemy: {"furnace-sovereign":2}
- loss example seeds: {}
- highest floor reached: {"10":1000}
- unit share in winning teams: boiler-knight 54.2%, elder-bough 45.8%, rivet-lance 27.4%, nettle-kin 12.2%, gear-herald 9.7%, sap-weaver 3.6%
