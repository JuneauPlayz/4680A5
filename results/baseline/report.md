# Simulator report

Game: `baseline/output/game`
Seeds: 1-1000. Runtime: 1.0s. Command: `node sim/run.js --game baseline/output/game --bot all --seeds 1-1000 --out results/baseline`
Thresholds: out/design/targets.md (same numbers as the brief)


| # | Target | Threshold | Measured | Result |
|---|---|---|---|---|
| T1 | random win rate | 5-15% | 9.1% | PASS |
| T2 | greedy win rate | 30-50% | 0.0% | FAIL |
| T3 | smart win rate | 60-85% | 0.0% | FAIL |
| T4 | tier gaps | >= 15 points | greedy-random -9.1, smart-greedy 0.0 | FAIL |
| T5 | crashes / softlocks | 0 / 0 | 6000 / 0 (3000 runs + 4000 retries) | FAIL |
| T6 | winnability (smart, 5 attempts) | >= 95% | 0.0% | FAIL |
| T7 | max loss share of one enemy (greedy+smart) | <= 35% | no losses | PASS |
| T8 | max unit share in smart winning teams | <= 70% | - | NOT RUN |
| T9 | determinism (replay of first 100 seeds per bot) | 0 mismatches | 0 of 300 | PASS |
| T10 | UI smoke test | 0 console errors | run `npm run smoke` | SEPARATE |

| Bot | Runs | Win rate | Losses | Crashes | Softlocks | Battles | Capped battles |
|---|---|---|---|---|---|---|---|
| random | 1000 | 9.1% | 909 | 0 | 0 | 9041 | 0 |
| greedy | 1000 | 0.0% | 0 | 1000 | 0 | 0 | 0 |
| smart | 1000 | 0.0% | 0 | 1000 | 0 | 0 | 0 |

## Run-ending loss share per enemy (greedy + smart)

## random
- run-ending losses by enemy: {"wardens":583,"leechcourt":154,"stalkers":56,"beaconboss":54,"choir":60,"lamps":1,"scuttlers":1}
- all lost battles by enemy: {"wardens":2130,"choir":911,"leechcourt":379,"lamps":89,"stalkers":122,"beaconboss":118,"scuttlers":67}
- loss example seeds: {"wardens":[2,3,5,9,11,13,14,16,17,18],"leechcourt":[4,7,8,10,26,32,49,53,57,66],"stalkers":[6,12,45,55,62,75,78,127,132,147],"beaconboss":[15,22,27,65,82,90,96,98,109,123],"choir":[19,33,63,69,85,95,103,120,144,160],"lamps":[400],"scuttlers":[424]}
- highest floor reached: {"1":1,"3":60,"5":583,"6":1,"7":154,"9":56,"10":145}
- unit share in winning teams: bellowstoad 69.2%, galeferret 59.3%, flaremoth 47.3%, elderstump 45.1%, bramblehog 39.6%, kilnshell 39.6%, wickling 35.2%, cindernewt 35.2%, sprigimp 28.6%, reedheron 24.2%, puffcap 23.1%, tinsentry 19.8%

## greedy
- run-ending losses by enemy: {}
- all lost battles by enemy: {}
- loss example seeds: {}
- highest floor reached: {"1":1000}
- unit share in winning teams: no wins
- crashes / softlocks:
  - seed 1 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/greedy.js:8:58) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 2 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/greedy.js:8:58) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 3 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/greedy.js:8:58) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 4 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/greedy.js:8:58) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 5 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/greedy.js:8:58) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 6 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/greedy.js:8:58) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 7 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/greedy.js:8:58) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 8 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/greedy.js:8:58) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 9 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/greedy.js:8:58) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 10 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/greedy.js:8:58) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17

## smart
- run-ending losses by enemy: {}
- all lost battles by enemy: {}
- loss example seeds: {}
- highest floor reached: {"1":1000}
- unit share in winning teams: no wins
- seeds not won in 5 attempts (1000): 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30
- crashes / softlocks:
  - seed 1 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/smart.js:34:18) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 2 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/smart.js:34:18) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 3 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/smart.js:34:18) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 4 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/smart.js:34:18) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 5 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/smart.js:34:18) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 6 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/smart.js:34:18) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 7 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/smart.js:34:18) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 8 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/smart.js:34:18) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 9 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/smart.js:34:18) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
  - seed 10 attempt 1: crash after 0 actions TypeError: Cannot read properties of undefined (reading 'teamSize') |     at Module.choose (file:///Users/cjquan/4680A5/sim/bots/smart.js:34:18) |     at playRun (file:///Users/cjquan/4680A5/sim/play.js:54:32) |     at file:///Users/cjquan/4680A5/sim/worker.js:11:17
