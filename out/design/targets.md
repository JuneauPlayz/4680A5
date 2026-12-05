# Balance targets and acceptance criteria

All thresholds below are finalized prior to simulation and balancing. They adopt the brief's acceptance targets T1–T10 without modification because each directly verifies skill separation across bot tiers, engine safety, seed winnability, enemy/unit variety, determinism, and UI integration.

| # | Target | Exact threshold | How measured |
|---|---|---|---|
| T1 | random bot win rate | `5% <= x <= 15%` | Run `random` bot on seeds `1..1000` (1 run per seed); `x = wins / 1000 * 100%` |
| T2 | greedy bot win rate | `30% <= x <= 50%` | Run `greedy` bot on seeds `1..1000` (1 run per seed); `x = wins / 1000 * 100%` |
| T3 | smart bot win rate | `60% <= x <= 85%` | Run `smart` bot on seeds `1..1000` (1 run per seed); `x = wins / 1000 * 100%` |
| T4 | skill separation between tiers | `greedy - random >= 15` percentage points AND `smart - greedy >= 15` percentage points | Difference of T1, T2, T3 win rates over seeds `1..1000` |
| T5 | crashes and non-terminating runs | `0` crashes AND `0` non-terminating runs | Total exceptions and runs exceeding safety step cap across all `3000` runs (`3 bots x 1000 seeds`) |
| T6 | seed winnability | `>= 95%` of seeds won within 5 attempts | For each game seed `1..1000`, run `smart` bot up to 5 times varying only the bot's own tie-break seed (`attempt = 1..5`); count seeds with at least 1 win |
| T7 | enemy loss balance | No single enemy causes `> 35%` of `greedy + smart` losses | Across all lost runs of `greedy` and `smart` on seeds `1..1000`, attribute each lost run to the `state.lastBattle.enemy` that delivered the fatal (0-lives) loss; max share per enemy `<= 35%` |
| T8 | unit diversity in winning teams | No single unit appears in `> 70%` of `smart` bot winning teams | Across all won runs of `smart` bot on seeds `1..1000`, count how many winning runs include each `unit.id` at least once in final `state.team`; max share `<= 70%` |
| T9 | determinism | `100%` identical final state | Re-run a sample of seeds (e.g., `1..100`) replaying the exact recorded action list; verify deep `JSON.stringify` equality of final `state` |
| T10 | UI smoke test | Passes with `0` console errors and `0` uncaught page errors | Playwright test serves `game/`, loads `?seed=1`, clicks `shop-slot`, `fight`, and plays/advances until `[data-testid="result"]` appears, asserting `0` console/page errors |

## Bot definitions

All bots use a separate bot-side PRNG (never touching the game's `state.rng`) for any tie-breaking or random choices.

### 1. Random bot
- While `game.isOver(state) === null`, query `actions = game.legalActions(state)` and pick one action uniformly at random using the bot's PRNG.

### 2. Greedy bot
- Ignores tag synergies, never uses `sell`, and never uses `reroll`.
- Defines unit strength for any unit `u` as:
  `greedyStrength(u) = u.hp + 2 * u.atk + (u.ability ? 2 : 0)`
- In each shop phase:
  - If `state.team.length < economy.teamSize`, inspect all legal `buy` actions `{ type: "buy", slot }`. Pick the one with maximum `greedyStrength(shopUnit)` (breaking ties by higher `u.hp`, then lower `slot` index).
  - Once no `buy` action is legal (team full or cannot afford any remaining slot), return `{ type: "fight" }`.

### 3. Smart bot
- **Tag commitment:** On Floor 1 (when `state.floor === 1` and `state.team.length === 0` and before buying/rerolling), count how many slots in `state.shop` have `bramble` vs `brass`, summing `greedyStrength(u)` per tag as a tie-breaker. Commit to the higher-count (then higher-strength) tag for the run; if tied (including `0` vs `0`), pick `"bramble"` or `"brass"` uniformly using the bot's tie-break PRNG (this is what T6 varies across the up to 5 attempts).
- **Unit valuation:** For a unit `u` and target slot position `pos` (`0`-indexed, where `0` is frontmost):
  - `base = u.hp + 2 * u.atk + (u.ability ? 2 : 0)`
  - `tagFit = (u.tag === committedTag) ? 6 : (u.tag === null ? 0 : -4)`
  - `roleBonus`:
    - If `u.ability?.trigger === "endOfTurn"` (backline buffer: `sap-weaver`, `gear-herald`): `+3` when `pos >= 2`, `-3` when `pos === 0` (so backline buffers are avoided in slot 0 and favored after tanks are bought).
    - If `u.hp >= 6 || u.ability?.trigger === "onDefeat" || u.ability?.effect === "gainShield"` (frontline): `+2` when `pos <= 1`.
  - `smartScore(u, pos) = base + tagFit + roleBonus`.
- **Shop policy (per shop phase, capping rerolls at `6` across all rerolls between two `fight` actions):**
  1. **While `state.team.length < economy.teamSize`:**
     - Find the affordable shop slot `s` maximizing `smartScore(unit(s), state.team.length)`.
     - Buy `s` if `smartScore >= 11`, OR if `state.floor <= 2 && state.team.length < 2` (buy best affordable unit so early fights are never entered under-staffed), OR if `state.gold < economy.rerollCost + 2` (cannot afford to reroll + buy).
     - Otherwise, if `state.gold >= economy.rerollCost + 2` and rerolls this phase `< 6`, `reroll`.
     - Else if an affordable shop slot exists and `state.team.length < 3`, buy the best affordable one; otherwise `fight`.
  2. **When `state.team.length === economy.teamSize`:**
     - Identify the candidate pool to sell: `"off-tag"` means a unit of the **other** tag (the `-4` `tagFit` case; neutral `tag: null` units are not off-tag). If any unit on `state.team` is off-tag or is an `endOfTurn` unit at index `0`, choose the weakest unit `w` strictly among those units; otherwise choose `w` across all of `state.team`. Select `w` minimizing `smartScore(team[w], w)` (breaking ties by lower `cost`, then higher index).
     - Find the best shop unit `s` affordable after selling `w` (`state.gold + sellRefund(team[w]) >= unit(s).cost`) maximizing `smartScore(unit(s), state.team.length - 1)`.
     - If `s` exists and `smartScore(unit(s), state.team.length - 1) - smartScore(team[w], w) >= 3`, execute `{ type: "sell", index: w }` (and on the next step, the `< teamSize` branch buys `s` or an even better slot).
     - Else if `state.gold >= economy.rerollCost + 3` and rerolls this phase `< 6` and (`count(committedTag on team) < 4` or `minTeamCost <= 2`), execute `{ type: "reroll" }`.
     - Otherwise, execute `{ type: "fight" }`.
