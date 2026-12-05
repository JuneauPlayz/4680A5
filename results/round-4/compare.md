## Reproduction of round 1 (current engine + bots, rebuilt round-1 content)
- random: 1000 of 1000 runs identical (result, floor, actions, final team)
- greedy: 1000 of 1000 runs identical (result, floor, actions, final team)
- smart: 1000 of 1000 runs identical (result, floor, actions, final team)

## Attribution (seeds 1-1000)
| Content | random | greedy | smart (1 attempt) | greedy+smart worst enemy |
|---|---|---|---|---|
| round 1 | 0.4% | 86.5% | 100.0% | bramble-conclave 61.5% |
| round 1 + only sell only when full | 36.9% | 86.5% | 100.0% | bramble-conclave 61.5% |
| round 1 + only startLives | 1.3% | 86.5% | 100.0% | bramble-conclave 61.5% |
| round 1 + only enemy teams | 0.0% | 40.6% | 100.0% | furnace-sovereign 34.8% |
| round 1 + only boiler-knight shield | 0.4% | 85.4% | 100.0% | bramble-conclave 62.3% |
| round 2 without sell only when full | 0.1% | 33.9% | 100.0% | furnace-sovereign 34.2% |
| round 2 without startLives | 4.2% | 33.9% | 100.0% | furnace-sovereign 34.2% |
| round 2 without enemy teams | 52.1% | 85.4% | 100.0% | bramble-conclave 62.3% |
| round 2 without boiler-knight shield | 9.0% | 40.6% | 100.0% | furnace-sovereign 34.8% |
| round 2 | 7.9% | 33.9% | 100.0% | furnace-sovereign 34.2% |
