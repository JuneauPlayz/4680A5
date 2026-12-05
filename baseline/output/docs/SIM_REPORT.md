# Simulation report

Final run `05-final`, 2026-12-03: content `eb6df6648296`, seeds 1–1000 per bot, bot attempt 0.
Raw data: `sim/results/05-final.json`. Targets and definitions: [TARGETS.md](TARGETS.md), written before the first
run and not edited since.

## Results against T1–T10

| # | Target | Measured | Verdict |
|---|---|---|---|
| T1 | random 5–15% | **8.6%** | pass |
| T2 | greedy 30–50% | **47.9%** | pass (2.1 points under the ceiling) |
| T3 | smart 60–85% | **81.3%** | pass |
| T4 | ≥ 15 points between tiers | greedy − random **39.3**, smart − greedy **33.4** | pass |
| T5 | 0 crashes, 0 non-terminating | **0 / 0** over 3426 runs (3000 + T6 retries) | pass |
| T6 | winnability ≥ 95% | **95.2%** | pass, **narrowly** |
| T7 | no enemy > 35% of greedy + smart lost runs | max **29.4%** (Rust Wardens and Hollow Beacon) | pass |
| T8 | no unit > 70% of smart wins | max **63.7%** (Tin Sentry) | pass |
| T9 | replay identical | **3000/3000** replays, **150/150** reproduced across threads | pass |
| T10 | UI smoke, 0 console errors | passed, **0** console errors, **0** requests off the local server | pass |

### Bots

| Bot | Win rate | Battles | Turn-cap hits | Avg rounds | Avg actions/run | Playback at 1× |
|---|--|--|--|--|--|--|
| random | 8.6% | 9067 | 0 | 5.0 | 44.5 | ~117 s |
| greedy | 47.9% | 10761 | 0 | 5.1 | 23.5 | ~141 s |
| smart | 81.3% | 10070 | 0 | 4.6 | 55.4 | ~130 s |

Playback time is computed from log length over seeds 1–300. Together with shopping this suggests a run of a few
minutes, but **no human has timed or playtested it**.

- **random** picks uniformly from `legalActions`.
- **greedy** buys the affordable unit with the highest `cost×100 + health + 3×attack` until it cannot buy, then
  fights. It never sells or rerolls.
- **smart** commits to one tag on the first shop, levels units up, fills the party with on-tag or unaligned
  units, avoids extra copies, sells the weakest member for a clearly better offer, and rerolls while it holds at
  least 4 gold and the party is unfinished. It does no lookahead and never simulates battles.

**Turn cap:** no battle hit the 30-round cap, because gloom damage from round 15 ends fights first. The cap path
is covered by a unit test that lowers the cap to 1.

### T6 winnability by number of attempts (seeds 1–1000)

| Attempts | 1 | 2 | 3 | 4 | 5 |
|---|--|--|--|--|--|
| Seeds won | 813 | 890 | 926 | 945 | **952** |

48 seeds were not won in five attempts. This only shows the smart bot did not win them; it does not prove they
are unwinnable. Variation between attempts is limited: for 237 seeds all five attempts followed the same path.
The result depends on how the bot defines a tie: openings whose tag counts differ by fewer than 3 are treated as
a tie, so another attempt may try the other tag.

### T7 loss share per enemy (greedy + smart)

| Enemy | Floors | Share of lost runs (the target) | Share of all lost battles |
|---|---|--|--|
| Silt Scuttlers | 1, 4 | 0.0% | 0.0% |
| Drowned Lamps | 2, 6 | 0.0% | 0.0% |
| Thorn Choir | 3, 8 | 0.0% | 0.5% |
| Rust Wardens | 5 | 29.4% | **41.1%** |
| Leech Court | 7 | 16.2% | 14.1% |
| Gloam Stalkers | 9 | 25.0% | 22.3% |
| The Hollow Beacon | 10 | 29.4% | 21.8% |

T7 passes under the definition fixed in advance (run-ending battle). Counted over **all lost battles**, Rust
Wardens would be at 41.1% and over the limit.

### T8 unit share in smart-bot winning teams

| Unit | Share | Unit | Share |
|---|--|---|--|
| Tin Sentry | 63.7% | Flare Moth | 44% |
| Sprig Imp | 56% | Bramble Hog | 42% |
| Cinder Newt | 55% | Reed Heron | 40% |
| Puffcap | 55% | Elder Stump | 17% |
| Wickling | 52% | Kiln Tortoise | 16% |
| Bellows Toad | 47% | Gale Ferret | 8% |

Smart wins by dominant tag: Ember 427, Mire 386.

### T10 smoke test

`sim/smoke.mjs` serves `game/` with `npx http-server`, then in headless Chromium: loads `?seed=7`, checks the
hooks, rerolls, buys, sells, watches and skips a battle, plays to `result`, presses `new-run`, and plays
`?seed=12&speed=instant` to `result`. Both runs ended in `loss` (floors 5 and 7), because the test buys whatever
is first affordable. A `win` screen has therefore not been exercised in the browser. Output:
`sim/results/smoke.json`, `smoke-battle.png`, `smoke-end.png`.

## Hold-out seeds

The balancing tools optimised directly against seeds 1–1000, so two untouched ranges were run afterwards
(`sim/results/holdout/`). They were not used to change anything.

| Seeds | random | greedy | smart | T6 | T7 max | T8 max | T1–T9 |
|---|--|--|--|--|--|--|---|
| 1–1000 (target set) | 8.6% | 47.9% | 81.3% | 95.2% | 29.4% | 63.7% | all pass |
| 1001–2000 | 7.1% | 48.1% | 80.5% | 95.1% | 30.4% | 63.6% | all pass |
| 5001–6000 | 9.1% | 46.0% | 83.1% | 96.0% | 32.0% | 63.4% | all pass |

## Before and after, same seeds

Initial content (`00-initial.content.json`) and final content, both run with the **final engine and bots** on
seeds 1–1000:

| Measure | Initial content | Final content |
|---|--|--|
| random / greedy / smart | 0.0 / 100.0 / 100.0% | 8.6 / 47.9 / 81.3% |
| winnability | 100% | 95.2% |
| max enemy share of lost runs | 0% (greedy and smart lost nothing) | 29.4% |
| max unit share | 77.7% | 63.7% |
| T1–T9 passed | 4 of 9 (T5, T6, T7, T9) | 9 of 9 |

### Iteration history

Seeds were the same throughout, but **the engine and the bots also changed** between some rows, so adjacent rows
are not pure content comparisons. Each row has a snapshot `sim/results/<label>.content.json`.

| Label | What changed | random | greedy | smart | T6 | T7 max | T8 max |
|---|---|--|--|--|--|--|--|
| 00-initial | first hand-written numbers | 0.0 | 100.0 | 100.0 | 100.0 | 0.0 | 68.2 |
| 01-first-search | new rules (sale limit, starting companion); searched economy, floor scales and unit numbers | 6.7 | 52.0 | 68.8 | 74.6 | 34.7 | 63.2 |
| 02-smart-bot-update | bot only: wider tag ties, commits once, values unaligned units more | 6.7 | 52.0 | 66.4 | 85.7 | 33.9 | 59.6 |
| 03-smart-bot-duplicates | new search result; bot stops collecting extra copies | 7.4 | 47.1 | 92.4 | 98.4 | 34.4 | 72.3 |
| 04-retuned | new search result (now including synergy numbers); Tin Sentry shop weight 0.75 | 8.6 | 47.9 | 81.3 | 95.2 | 29.4 | 63.7 |
| 05-final | display text only; numbers identical to 04 | 8.6 | 47.9 | 81.3 | 95.2 | 29.4 | 63.7 |

### Rule changes made for balance

Most tuning was numbers in `content.json`, but three things needed engine support:

1. **One sale per fight** (`sellsPerFight`). The random bot won 0% in every number-only variant tried, because it
   sold about as readily as it bought and its party stayed small.
2. **Starting companions** (`startUnits`, now 2), so an early fight is not lost to an empty party.
3. **Per-unit shop weight** (`shopWeight`), used to bring down the Tin Sentry's presence.

All three are now ordinary numbers in `content.json`. Removing each one alone from the final content (seeds
1–1000, `sim/sweep.js`):

| Removed | random | greedy | smart | Effect |
|---|--|--|--|---|
| sale limit (`sellsPerFight=999`) | 0.0 | 47.9 | 81.3 | T1 fails. The rated bots are unaffected, so this rule exists to constrain random selling |
| starting companions (`startUnits=0`) | 7.0 | 67.6 | 97.4 | T2 and T3 fail with otherwise unchanged numbers (it was never searched without them after the sale limit) |
| Tin Sentry shop weight | 8.6 | 45.2 | 79.4 | T8 fails (71%) |

## Known weaknesses

- **The difficulty curve is spiky.** Smart-bot battle win rate by floor (seeds 1–300): floors 1–4, 6 and 8 are
  99–100%; floor 5 is 69%, 7 is 89%, 9 is 83%, 10 is 88%. For greedy the walls are 5 (44%), 7 (73%), 9 (59%) and
  10 (48%). Silt Scuttlers, Drowned Lamps and Thorn Choir almost never end a rated bot's run (the random bot
  does struggle with floor 3).
- **Parties max out early.** The smart bot averages near-maximum levels by floor 7. Greedy piles up unspent gold
  (about 44 by floor 10), so late shops matter little to it.
- **The 4-gold units are underused** (8–17% of smart wins). This is partly shop odds and partly the smart bot
  rarely replacing a levelled cheap unit.
- **T6 has little margin** (95.2%, and 95.1% on one hold-out). Small content changes could push it under.
- Several final numbers came from automated search and are uneven (for example Mire's 4-unit regrowth of 6
  against 1 at 2 units). They have not been tuned for feel.

## Reproducing

```sh
node sim/run.js --label my-change        # full report, seeds 1-1000, saved under sim/results/
node sim/run.js --no-save --from 1001    # another seed range
node --test sim/engine.test.mjs          # engine contract checks (7 tests, all passing)
cd sim && npm install && npx playwright install chromium && npm run smoke
```

Balancing aids: `sweep.js` (try variants), `search.js` and `climb.js` (automated search; they write only to
`sim/results/`), `adopt.js` (copies a search result into `content.json`), `diagnose.js` and `unwinnable.js`.
