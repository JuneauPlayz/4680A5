# Simulator report

Game: `game + patch results/round-1/whatif/search-best.json (WHAT-IF, not the shipped game)`
Seeds: 1-1000. Runtime: 1.5s. Command: `node sim/whatif.js --patch results/round-1/whatif/search-best.json --out results/round-1/whatif/search-best`
Thresholds: out/design/targets.md (same numbers as the brief)


| # | Target | Threshold | Measured | Result |
|---|---|---|---|---|
| T1 | random win rate | 5-15% | 0.1% | FAIL |
| T2 | greedy win rate | 30-50% | 42.7% | PASS |
| T3 | smart win rate | 60-85% | 100.0% | FAIL |
| T4 | tier gaps | >= 15 points | greedy-random 42.6, smart-greedy 57.3 | PASS |
| T5 | crashes / softlocks | 0 / 0 | 0 / 0 (3000 runs + 0 retries) | PASS |
| T6 | winnability (smart, 5 attempts) | >= 95% | 100.0% | PASS |
| T7 | max loss share of one enemy (greedy+smart) | <= 35% | bramble-conclave 36.6% | FAIL |
| T8 | max unit share in smart winning teams | <= 70% | boiler-knight 54.2% | PASS |
| T9 | determinism (replay of first 100 seeds per bot) | 0 mismatches | 0 of 300 | PASS |
| T10 | UI smoke test | 0 console errors | run `npm run smoke` | SEPARATE |

| Bot | Runs | Win rate | Losses | Crashes | Softlocks | Battles | Capped battles |
|---|---|---|---|---|---|---|---|
| random | 1000 | 0.1% | 999 | 0 | 0 | 7307 | 0 |
| greedy | 1000 | 42.7% | 573 | 0 | 0 | 10966 | 0 |
| smart | 1000 | 100.0% | 0 | 0 | 0 | 10000 | 0 |

## Run-ending loss share per enemy (greedy + smart)
- bramble-conclave: 36.6%
- furnace-sovereign: 31.8%
- iron-phalanx: 31.6%

## random
- run-ending losses by enemy: {"mire-stalkers":323,"ash-beetles":80,"iron-phalanx":204,"cinder-crew":124,"thorn-patrol":255,"bramble-conclave":11,"furnace-sovereign":2}
- all lost battles by enemy: {"ash-beetles":1157,"cinder-crew":458,"mire-stalkers":852,"iron-phalanx":421,"thorn-patrol":1087,"bramble-conclave":19,"furnace-sovereign":5}
- loss example seeds: {"mire-stalkers":[1,3,5,8,12,13,14,18,24,27],"ash-beetles":[2,46,54,60,86,91,92,104,116,137],"iron-phalanx":[4,9,11,15,16,19,21,22,25,33],"cinder-crew":[6,26,43,47,51,56,62,70,78,85],"thorn-patrol":[7,10,17,20,23,32,40,52,55,61],"bramble-conclave":[38,83,99,155,203,546,613,636,667,901],"furnace-sovereign":[447,999]}
- highest floor reached: {"1":80,"2":255,"3":74,"4":50,"5":225,"6":98,"7":179,"8":25,"9":11,"10":3}
- unit share in winning teams: boiler-knight 100.0%, rivet-lance 100.0%, nettle-kin 100.0%, spark-mite 100.0%

## greedy
- run-ending losses by enemy: {"iron-phalanx":181,"furnace-sovereign":182,"bramble-conclave":210}
- all lost battles by enemy: {"iron-phalanx":724,"furnace-sovereign":728,"bramble-conclave":840}
- loss example seeds: {"iron-phalanx":[1,11,12,24,28,30,41,55,57,58],"furnace-sovereign":[2,10,15,20,22,23,32,34,38,39],"bramble-conclave":[3,8,31,35,36,37,48,49,51,61]}
- highest floor reached: {"7":181,"9":210,"10":609}
- unit share in winning teams: boiler-knight 76.3%, elder-bough 56.4%, moss-shell 46.6%, spark-mite 46.4%, rivet-lance 35.4%, nettle-kin 35.1%, tin-beetle 28.3%, gear-herald 20.6%, spore-puff 13.6%, flint-rover 9.4%, sap-weaver 4.2%, lantern-wisp 2.8%

## smart
- run-ending losses by enemy: {}
- all lost battles by enemy: {}
- loss example seeds: {}
- highest floor reached: {"10":1000}
- unit share in winning teams: boiler-knight 54.2%, elder-bough 45.8%, rivet-lance 28.0%, nettle-kin 12.8%, gear-herald 10.3%, sap-weaver 3.8%, moss-shell 0.2%
