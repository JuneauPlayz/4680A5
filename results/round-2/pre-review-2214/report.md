# Simulator report

Game: `game`
Seeds: 1-1000. Runtime: 0.8s. Command: `node sim/run.js --game game --bot all --seeds 1-1000 --out results/round-2`
Thresholds: out/design/targets.md (same numbers as the brief)


| # | Target | Threshold | Measured | Result |
|---|---|---|---|---|
| T1 | random win rate | 5-15% | 0.1% | FAIL |
| T2 | greedy win rate | 30-50% | 33.9% | PASS |
| T3 | smart win rate | 60-85% | 100.0% | FAIL |
| T4 | tier gaps | >= 15 points | greedy-random 33.8, smart-greedy 66.1 | PASS |
| T5 | crashes / softlocks | 0 / 0 | 0 / 0 (3000 runs + 0 retries) | PASS |
| T6 | winnability (smart, 5 attempts) | >= 95% | 100.0% | PASS |
| T7 | max loss share of one enemy (greedy+smart) | <= 35% | furnace-sovereign 34.2% | PASS |
| T8 | max unit share in smart winning teams | <= 70% | boiler-knight 54.1% | PASS |
| T9 | determinism (replay of first 100 seeds per bot) | 0 mismatches | 0 of 300 | PASS |
| T10 | UI smoke test | 0 console errors | run `npm run smoke` | SEPARATE |

| Bot | Runs | Win rate | Losses | Crashes | Softlocks | Battles | Capped battles |
|---|---|---|---|---|---|---|---|
| random | 1000 | 0.1% | 999 | 0 | 0 | 9096 | 0 |
| greedy | 1000 | 33.9% | 661 | 0 | 0 | 11773 | 0 |
| smart | 1000 | 100.0% | 0 | 0 | 0 | 10000 | 0 |

## Run-ending loss share per enemy (greedy + smart)
- furnace-sovereign: 34.2%
- iron-phalanx: 33.0%
- bramble-conclave: 32.8%

## random
- run-ending losses by enemy: {"thorn-patrol":124,"cinder-crew":214,"mire-stalkers":278,"iron-phalanx":339,"bramble-conclave":17,"ash-beetles":25,"furnace-sovereign":2}
- all lost battles by enemy: {"ash-beetles":1053,"thorn-patrol":1049,"cinder-crew":981,"mire-stalkers":1028,"iron-phalanx":846,"bramble-conclave":37,"furnace-sovereign":5}
- loss example seeds: {"thorn-patrol":[1,10,11,28,36,39,71,84,97,120],"cinder-crew":[2,6,8,17,24,26,31,46,52,57],"mire-stalkers":[3,5,7,12,13,14,15,21,25,38],"iron-phalanx":[4,9,16,19,20,22,27,29,30,32],"bramble-conclave":[18,83,99,158,175,432,447,479,592,613],"ash-beetles":[23,54,127,147,170,190,195,210,241,317],"furnace-sovereign":[187,334]}
- highest floor reached: {"1":25,"2":124,"3":118,"4":96,"5":170,"6":108,"7":308,"8":31,"9":17,"10":3}
- unit share in winning teams: boiler-knight 100.0%, gear-herald 100.0%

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
