# Simulator report

Game: `game`
Seeds: 1-1000. Runtime: 1.0s. Command: `node sim/run.js --game game --bot all --seeds 1-1000 --out results/round-3`
Thresholds: out/design/targets.md (same numbers as the brief)


| # | Target | Threshold | Measured | Result |
|---|---|---|---|---|
| T1 | random win rate | 5-15% | 7.9% | PASS |
| T2 | greedy win rate | 30-50% | 33.9% | PASS |
| T3 | smart win rate | 60-85% | 100.0% | FAIL |
| T4 | tier gaps | >= 15 points | greedy-random 26.0, smart-greedy 66.1 | PASS |
| T5 | crashes / softlocks | 0 / 0 | 0 / 0 (3000 runs + 0 retries) | PASS |
| T6 | winnability (smart, 5 attempts) | >= 95% | 100.0% | PASS |
| T7 | max loss share of one enemy (greedy+smart) | <= 35% | furnace-sovereign 34.2% | PASS |
| T8 | max unit share in smart winning teams | <= 70% | boiler-knight 54.1% | PASS |
| T9 | determinism (replay of first 100 seeds per bot) | 0 mismatches | 0 of 300 | PASS |
| T10 | UI smoke test | 0 console errors | run `npm run smoke` | SEPARATE |

| Bot | Runs | Win rate | Losses | Crashes | Softlocks | Battles | Capped battles |
|---|---|---|---|---|---|---|---|
| random | 1000 | 7.9% | 921 | 0 | 0 | 12036 | 0 |
| greedy | 1000 | 33.9% | 661 | 0 | 0 | 11773 | 0 |
| smart | 1000 | 100.0% | 0 | 0 | 0 | 10000 | 0 |

## Run-ending loss share per enemy (greedy + smart)
- furnace-sovereign: 34.2%
- iron-phalanx: 33.0%
- bramble-conclave: 32.8%

## random
- run-ending losses by enemy: {"bramble-conclave":214,"iron-phalanx":590,"furnace-sovereign":114,"mire-stalkers":2,"thorn-patrol":1}
- all lost battles by enemy: {"iron-phalanx":3070,"bramble-conclave":756,"mire-stalkers":73,"ash-beetles":422,"furnace-sovereign":337,"thorn-patrol":119,"cinder-crew":10}
- loss example seeds: {"bramble-conclave":[2,6,7,13,14,15,21,23,25,32],"iron-phalanx":[3,5,8,9,11,12,16,17,18,19],"furnace-sovereign":[10,20,34,45,47,48,54,57,58,59],"mire-stalkers":[514,701],"thorn-patrol":[838]}
- highest floor reached: {"2":1,"5":2,"7":418,"8":172,"9":214,"10":193}
- unit share in winning teams: elder-bough 57.0%, boiler-knight 55.7%, nettle-kin 40.5%, gear-herald 39.2%, sap-weaver 39.2%, spark-mite 31.6%, rivet-lance 29.1%, tin-beetle 29.1%, spore-puff 20.3%, moss-shell 17.7%, lantern-wisp 6.3%, flint-rover 5.1%

## greedy
- run-ending losses by enemy: {"iron-phalanx":218,"furnace-sovereign":226,"bramble-conclave":217}
- all lost battles by enemy: {"iron-phalanx":1090,"furnace-sovereign":1130,"bramble-conclave":1085}
- loss example seeds: {"iron-phalanx":[1,3,12,24,28,30,36,51,55,58],"furnace-sovereign":[4,10,11,15,18,20,23,27,39,41],"bramble-conclave":[8,31,32,34,35,37,38,43,48,49]}
- highest floor reached: {"7":218,"9":217,"10":565}
- unit share in winning teams: boiler-knight 76.4%, elder-bough 53.7%, spark-mite 46.3%, moss-shell 42.2%, rivet-lance 38.6%, tin-beetle 33.3%, nettle-kin 28.9%, gear-herald 27.7%, spore-puff 12.1%, flint-rover 8.8%, sap-weaver 3.8%, lantern-wisp 2.7%

## smart
- run-ending losses by enemy: {}
- all lost battles by enemy: {}
- loss example seeds: {}
- highest floor reached: {"10":1000}
- unit share in winning teams: boiler-knight 54.1%, elder-bough 45.8%, rivet-lance 27.4%, nettle-kin 12.2%, gear-herald 9.7%, sap-weaver 3.6%
