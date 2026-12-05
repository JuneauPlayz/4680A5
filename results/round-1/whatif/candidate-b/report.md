# Simulator report

Game: `game + patch results/round-1/whatif/candidate-b.json (WHAT-IF, not the shipped game)`
Seeds: 1-1000. Runtime: 2.1s. Command: `node sim/whatif.js --patch results/round-1/whatif/candidate-b.json --sell-only-when-full --out results/round-1/whatif/candidate-b`
Thresholds: out/design/targets.md (same numbers as the brief)


| # | Target | Threshold | Measured | Result |
|---|---|---|---|---|
| T1 | random win rate | 5-15% | 9.0% | PASS |
| T2 | greedy win rate | 30-50% | 39.2% | PASS |
| T3 | smart win rate | 60-85% | 100.0% | FAIL |
| T4 | tier gaps | >= 15 points | greedy-random 30.2, smart-greedy 60.8 | PASS |
| T5 | crashes / softlocks | 0 / 0 | 0 / 0 (3000 runs + 0 retries) | PASS |
| T6 | winnability (smart, 5 attempts) | >= 95% | 100.0% | PASS |
| T7 | max loss share of one enemy (greedy+smart) | <= 35% | furnace-sovereign 36.3% | FAIL |
| T8 | max unit share in smart winning teams | <= 70% | boiler-knight 54.2% | PASS |
| T9 | determinism (replay of first 100 seeds per bot) | 0 mismatches | 0 of 300 | PASS |
| T10 | UI smoke test | 0 console errors | run `npm run smoke` | SEPARATE |

| Bot | Runs | Win rate | Losses | Crashes | Softlocks | Battles | Capped battles |
|---|---|---|---|---|---|---|---|
| random | 1000 | 9.0% | 910 | 0 | 0 | 12124 | 0 |
| greedy | 1000 | 39.2% | 608 | 0 | 0 | 11693 | 0 |
| smart | 1000 | 100.0% | 0 | 0 | 0 | 10002 | 0 |

## Run-ending loss share per enemy (greedy + smart)
- furnace-sovereign: 36.3%
- bramble-conclave: 34.7%
- iron-phalanx: 28.9%

## random
- run-ending losses by enemy: {"bramble-conclave":225,"iron-phalanx":550,"furnace-sovereign":132,"mire-stalkers":2,"thorn-patrol":1}
- all lost battles by enemy: {"iron-phalanx":2898,"bramble-conclave":831,"mire-stalkers":72,"ash-beetles":422,"furnace-sovereign":403,"thorn-patrol":119,"cinder-crew":10}
- loss example seeds: {"bramble-conclave":[2,6,7,13,14,15,21,23,25,32],"iron-phalanx":[3,5,8,9,11,12,16,17,18,19],"furnace-sovereign":[10,20,27,34,45,47,48,54,57,58],"mire-stalkers":[514,701],"thorn-patrol":[838]}
- highest floor reached: {"2":1,"5":2,"7":378,"8":172,"9":225,"10":222}
- unit share in winning teams: boiler-knight 60.0%, elder-bough 51.1%, sap-weaver 40.0%, gear-herald 37.8%, nettle-kin 36.7%, spark-mite 32.2%, tin-beetle 30.0%, rivet-lance 28.9%, spore-puff 18.9%, moss-shell 18.9%, lantern-wisp 7.8%, flint-rover 7.8%

## greedy
- run-ending losses by enemy: {"iron-phalanx":176,"bramble-conclave":211,"furnace-sovereign":221}
- all lost battles by enemy: {"iron-phalanx":880,"bramble-conclave":1055,"furnace-sovereign":1105}
- loss example seeds: {"iron-phalanx":[1,12,24,28,30,55,58,63,68,69],"bramble-conclave":[3,8,31,35,36,37,43,48,49,51],"furnace-sovereign":[4,10,11,15,18,20,23,27,32,34]}
- highest floor reached: {"7":176,"9":211,"10":613}
- unit share in winning teams: boiler-knight 79.8%, elder-bough 52.0%, spark-mite 43.1%, moss-shell 42.1%, rivet-lance 36.7%, tin-beetle 31.1%, nettle-kin 29.8%, gear-herald 26.8%, spore-puff 13.5%, flint-rover 12.2%, lantern-wisp 3.6%, sap-weaver 3.6%

## smart
- run-ending losses by enemy: {}
- all lost battles by enemy: {"furnace-sovereign":2}
- loss example seeds: {}
- highest floor reached: {"10":1000}
- unit share in winning teams: boiler-knight 54.2%, elder-bough 45.8%, rivet-lance 27.4%, nettle-kin 12.2%, gear-herald 9.7%, sap-weaver 3.6%
