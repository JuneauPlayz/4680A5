# Simulator report

Game: `game`
Seeds: 1-1000. Runtime: 0.9s. Command: `node sim/run.js --game game --bot all --seeds 1-1000 --out results/round-1`
Thresholds: out/design/targets.md (same numbers as the brief)


| # | Target | Threshold | Measured | Result |
|---|---|---|---|---|
| T1 | random win rate | 5-15% | 0.4% | FAIL |
| T2 | greedy win rate | 30-50% | 86.5% | FAIL |
| T3 | smart win rate | 60-85% | 100.0% | FAIL |
| T4 | tier gaps | >= 15 points | greedy-random 86.1, smart-greedy 13.5 | FAIL |
| T5 | crashes / softlocks | 0 / 0 | 0 / 0 (3000 runs + 0 retries) | PASS |
| T6 | winnability (smart, 5 attempts) | >= 95% | 100.0% | PASS |
| T7 | max loss share of one enemy (greedy+smart) | <= 35% | bramble-conclave 61.5% | FAIL |
| T8 | max unit share in smart winning teams | <= 70% | boiler-knight 54.1% | PASS |
| T9 | determinism (replay of first 100 seeds per bot) | 0 mismatches | 0 of 300 | PASS |
| T10 | UI smoke test | 0 console errors | run `npm run smoke` | SEPARATE |

| Bot | Runs | Win rate | Losses | Crashes | Softlocks | Battles | Capped battles |
|---|---|---|---|---|---|---|---|
| random | 1000 | 0.4% | 996 | 0 | 0 | 5914 | 0 |
| greedy | 1000 | 86.5% | 135 | 0 | 0 | 10139 | 0 |
| smart | 1000 | 100.0% | 0 | 0 | 0 | 10000 | 0 |

## Run-ending loss share per enemy (greedy + smart)
- bramble-conclave: 61.5%
- furnace-sovereign: 26.7%
- iron-phalanx: 11.9%

## random
- run-ending losses by enemy: {"thorn-patrol":240,"ash-beetles":132,"mire-stalkers":239,"iron-phalanx":131,"cinder-crew":225,"bramble-conclave":23,"furnace-sovereign":6}
- all lost battles by enemy: {"ash-beetles":969,"thorn-patrol":747,"cinder-crew":554,"mire-stalkers":460,"iron-phalanx":220,"bramble-conclave":37,"furnace-sovereign":7}
- loss example seeds: {"thorn-patrol":[1,10,20,24,36,39,40,58,60,63],"ash-beetles":[2,11,17,23,28,46,54,69,73,91],"mire-stalkers":[3,13,15,21,29,30,34,37,42,45],"iron-phalanx":[4,9,19,22,27,33,35,38,48,50],"cinder-crew":[5,6,7,8,12,14,16,18,25,26],"bramble-conclave":[75,158,224,279,334,380,387,412,414,431],"furnace-sovereign":[83,145,166,342,592,613]}
- highest floor reached: {"1":132,"2":240,"3":128,"4":97,"5":159,"6":80,"7":98,"8":33,"9":23,"10":10}
- unit share in winning teams: rivet-lance 50.0%, boiler-knight 50.0%, gear-herald 50.0%, sap-weaver 50.0%, elder-bough 25.0%, lantern-wisp 25.0%, flint-rover 25.0%, tin-beetle 25.0%, nettle-kin 25.0%, moss-shell 25.0%, spark-mite 25.0%

## greedy
- run-ending losses by enemy: {"furnace-sovereign":36,"bramble-conclave":83,"iron-phalanx":16}
- all lost battles by enemy: {"furnace-sovereign":108,"bramble-conclave":249,"iron-phalanx":48}
- loss example seeds: {"furnace-sovereign":[3,69,100,104,152,230,298,345,393,400],"bramble-conclave":[12,30,58,68,73,83,115,117,146,148],"iron-phalanx":[28,207,214,341,419,458,499,565,628,636]}
- highest floor reached: {"7":16,"9":83,"10":901}
- unit share in winning teams: boiler-knight 69.8%, elder-bough 54.8%, moss-shell 50.4%, spark-mite 42.7%, rivet-lance 41.5%, nettle-kin 38.2%, tin-beetle 30.3%, gear-herald 26.7%, flint-rover 17.3%, lantern-wisp 12.6%, spore-puff 12.3%, sap-weaver 4.0%

## smart
- run-ending losses by enemy: {}
- all lost battles by enemy: {}
- loss example seeds: {}
- highest floor reached: {"10":1000}
- unit share in winning teams: boiler-knight 54.1%, elder-bough 45.8%, rivet-lance 27.4%, nettle-kin 12.2%, gear-herald 9.7%, sap-weaver 3.6%
