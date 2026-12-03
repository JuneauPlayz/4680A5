<!-- Baseline: the exact brief from brief/request.md, given to ONE AI in ONE prompt.
     Only this header was added. Do not edit after the baseline run. -->
Build everything requested below, by yourself, in the current folder, in this one session.
Put written documents (rules, targets, art style note, simulation report) in docs/.
When you finish, list what you built and the measured results.

---

# Request: a small roguelike autobattler for the browser

## What I want
A small, **original** roguelike autobattler that runs in the browser. It needs its own name, its own units and
its own art. Using the genre's conventions is fine. Copying any existing game's names, characters, units, art,
music or look is not.

The core loop: between fights the player drafts/buys units in a shop. Fights then resolve automatically, with no
player input during a battle. The player climbs 10 floors, and floor 10 is a boss fight.

## Scope (keep it small)
- 12 player units and 2 synergy tags (a unit has at most one tag)
- 6 enemy teams + 1 boss, spread over 10 floors
- One run takes a human a few minutes
- **All content and numbers live in `game/content.json`**, so a balance fix is a number change, not a code change
- No build step: `index.html` + ES modules + SVG assets. The game must work when served with
  `npx http-server game`. Nothing is loaded from the network at runtime (no CDN, no web fonts).

## Engine contract (fixed; other work depends on it)
`game/engine.js` is a pure ES module. It runs unchanged in Node 22 with no DOM.

```js
import { createGame } from './engine.js';
const game = createGame(content);      // content = parsed content.json; the engine never fetches or reads files

game.newRun(seed)          -> state    // seed: integer. Same seed + same actions = same run, always
game.legalActions(state)   -> Action[] // non-empty whenever isOver(state) === null
game.step(state, action)   -> state    // pure: returns a new state, never mutates its input; throws on an illegal action
game.isOver(state)         -> "win" | "loss" | null
```

Rules for the engine:
- No `Math.random`, `Date`, `performance` or other hidden inputs. A seeded PRNG keeps its state **inside** `state`.
- `state` is plain JSON (survives `JSON.parse(JSON.stringify(state))`).
- Every battle has a **turn cap**, so it always ends. The rules say what happens at the cap.
- Every run ends: the action space is finite (e.g. rerolls cost gold), so there are no softlocks.

Action vocabulary (plain JSON objects; extra fields are allowed, these four types are required):

| Action | Meaning |
|---|---|
| `{ "type": "buy", "slot": i }` | buy the unit in shop slot `i` |
| `{ "type": "sell", "index": i }` | sell team member `i` |
| `{ "type": "reroll" }` | pay to refresh the shop |
| `{ "type": "fight" }` | start the next floor's battle (it resolves fully inside `step`) |

Observable state fields (others are allowed):

| Field | Meaning |
|---|---|
| `state.floor` | current floor, 1-10 |
| `state.gold` | current gold |
| `state.shop` | array of unit ids (or `null` for an empty slot) |
| `state.team` | array of `{ id, ... }` |
| `state.lastBattle` | `null` or `{ enemy, result: "win" \| "loss", turns, log: [...] }`; `enemy` is an enemy id from content.json |

Minimum `content.json` shape (designers may add fields):
`units[]` with `{ id, name, tag, cost, ... }` where `tag` is one of the two tag ids or `null`;
`tags[]` with `{ id, name, ... }`; `enemies[]` with `{ id, name, boss: bool, ... }`;
`floors[]` with 10 entries naming the enemy id fought on each floor.

## UI contract (test hooks)
The UI (`index.html` + `ui.js`) only renders engine state and sends actions. It accepts `?seed=N`. It exposes these
`data-testid` attributes:

| testid | element |
|---|---|
| `shop-slot` | one per shop slot; clicking buys |
| `team-slot` | one per team member; clicking sells |
| `reroll`, `fight`, `new-run` | buttons |
| `gold`, `floor` | text with the current number |
| `result` | appears only when the run is over; text is `win` or `loss` |

It shows battles as a readable playback of `lastBattle.log`, plus the seed of the current run.

## Proof of quality
Provide a simulator in `sim/` that plays the engine headlessly with three bots, over seeds 1-1000 each, using
worker threads:
- **random**: picks uniformly from `legalActions`
- **greedy**: always buys the strongest affordable unit, then fights; ignores synergies
- **smart**: commits to a synergy tag and builds toward it, rerolling and selling with purpose

Also provide a short Playwright smoke test of the real UI: it loads, buys, fights, and reaches a `result`, with
no console errors.

Report each of these against the targets below: win rate per bot, crashes, softlocks / non-terminating runs, battles
that hit the turn cap, winnability, loss share per enemy, and unit share in winning teams.

## Acceptance targets (starting points; final numbers are written down before balancing)
| # | Target |
|---|---|
| T1 | random bot wins 5-15% |
| T2 | greedy bot wins 30-50% |
| T3 | smart bot wins 60-85% |
| T4 | each tier is ≥ 15 points above the one below (skill matters) |
| T5 | 0 crashes, 0 non-terminating runs over all 3000 runs |
| T6 | winnability: ≥ 95% of seeds are won by the smart bot within 5 attempts that vary only the bot's own tie-break seed |
| T7 | no single enemy causes > 35% of greedy + smart losses |
| T8 | no unit appears in > 70% of smart-bot winning teams |
| T9 | same seed + same actions gives an identical final state |
| T10 | the UI smoke test passes with 0 console errors |

When balance changes, re-run the **same** seeds so before/after numbers are an exact comparison.

## Deliverables
- `game/`: playable game (`index.html`, `engine.js`, `ui.js`, `content.json`, `assets/*.svg`)
- Written rules and the final balance targets / acceptance criteria
- An art style note (palette, icon style)
- `sim/`: the bots, runner and smoke test, and a written report of the results against T1-T10
