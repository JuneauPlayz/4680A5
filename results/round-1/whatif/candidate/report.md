# Simulator report

Game: `game + patch results/round-1/whatif/candidate.json (WHAT-IF, not the shipped game)`
Seeds: 1-1000. Runtime: 2.1s. Command: `node sim/whatif.js --patch results/round-1/whatif/candidate.json --sell-only-when-full --out results/round-1/whatif/candidate`
Thresholds: out/design/targets.md (same numbers as the brief)


| # | Target | Threshold | Measured | Result |
|---|---|---|---|---|
| T1 | random win rate | 5-15% | 10.1% | PASS |
| T2 | greedy win rate | 30-50% | 41.8% | PASS |
| T3 | smart win rate | 60-85% | 100.0% | FAIL |
| T4 | tier gaps | >= 15 points | greedy-random 31.7, smart-greedy 58.2 | PASS |
| T5 | crashes / softlocks | 0 / 0 | 0 / 0 (3000 runs + 0 retries) | PASS |
| T6 | winnability (smart, 5 attempts) | >= 95% | 100.0% | PASS |
| T7 | max loss share of one enemy (greedy+smart) | <= 35% | bramble-conclave 55.7% | FAIL |
| T8 | max unit share in smart winning teams | <= 70% | boiler-knight 54.1% | PASS |
| T9 | determinism (replay of first 100 seeds per bot) | 0 mismatches | 0 of 300 | PASS |
| T10 | UI smoke test | 0 console errors | run `npm run smoke` | SEPARATE |

| Bot | Runs | Win rate | Losses | Crashes | Softlocks | Battles | Capped battles |
|---|---|---|---|---|---|---|---|
| random | 1000 | 10.1% | 899 | 0 | 0 | 12054 | 0 |
| greedy | 1000 | 41.8% | 582 | 0 | 0 | 11476 | 0 |
| smart | 1000 | 100.0% | 0 | 0 | 0 | 10000 | 0 |

## Run-ending loss share per enemy (greedy + smart)
- bramble-conclave: 55.7%
- iron-phalanx: 30.2%
- furnace-sovereign: 14.1%

## random
- run-ending losses by enemy: {"furnace-sovereign":67,"bramble-conclave":279,"iron-phalanx":550,"mire-stalkers":2,"thorn-patrol":1}
- all lost battles by enemy: {"iron-phalanx":2898,"bramble-conclave":984,"furnace-sovereign":223,"mire-stalkers":72,"ash-beetles":422,"thorn-patrol":119,"cinder-crew":10}
- loss example seeds: {"furnace-sovereign":[1,10,20,34,45,47,48,54,83,108],"bramble-conclave":[2,6,7,13,14,15,21,23,25,32],"iron-phalanx":[3,5,8,9,11,12,16,17,18,19],"mire-stalkers":[514,701],"thorn-patrol":[838]}
- highest floor reached: {"2":1,"5":2,"7":378,"8":172,"9":279,"10":168}
- unit share in winning teams: boiler-knight 65.3%, elder-bough 47.5%, gear-herald 40.6%, sap-weaver 38.6%, spark-mite 34.7%, tin-beetle 34.7%, nettle-kin 30.7%, rivet-lance 27.7%, moss-shell 22.8%, spore-puff 15.8%, lantern-wisp 8.9%, flint-rover 8.9%

## greedy
- run-ending losses by enemy: {"iron-phalanx":176,"bramble-conclave":324,"furnace-sovereign":82}
- all lost battles by enemy: {"iron-phalanx":880,"bramble-conclave":1620,"furnace-sovereign":410}
- loss example seeds: {"iron-phalanx":[1,12,24,28,30,55,58,63,68,69],"bramble-conclave":[3,4,6,8,20,23,27,31,32,34],"furnace-sovereign":[10,11,15,18,47,54,57,85,140,164]}
- highest floor reached: {"7":176,"9":324,"10":500}
- unit share in winning teams: boiler-knight 81.1%, elder-bough 54.1%, spark-mite 45.5%, moss-shell 43.1%, rivet-lance 36.4%, nettle-kin 30.9%, tin-beetle 30.6%, gear-herald 26.3%, spore-puff 12.9%, flint-rover 11.7%, sap-weaver 3.8%, lantern-wisp 3.6%

## smart
- run-ending losses by enemy: {}
- all lost battles by enemy: {}
- loss example seeds: {}
- highest floor reached: {"10":1000}
- unit share in winning teams: boiler-knight 54.1%, elder-bough 45.8%, rivet-lance 27.4%, nettle-kin 12.2%, gear-herald 9.7%, sap-weaver 3.6%
