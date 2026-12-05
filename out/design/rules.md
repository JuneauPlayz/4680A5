# Bramble & Brass: rules

## Pitch
**Bramble & Brass** is a deterministic roguelike autobattler where you draft thorny woodland spirits and clockwork automatons across a 10-floor spire, fighting automatically in bought order to overthrow The Furnace Sovereign.

## Run structure
- A run starts on `floor = 1` with `lives = economy.startLives`, `gold = economy.startGold`, an empty `team = []`, `lastBattle = null`, `status = "playing"`, and a freshly rolled shop.
- The spire has `floors.length` (`10`) floors. Each floor consists of a **shop phase** (unlimited legal shop actions) followed by choosing `fight`, which resolves the battle against `floors[floor - 1]` inside `step`.
- **On battle `"win"`:**
  - If `floor === floors.length` (the boss floor), `status` becomes `"win"` (`isOver(state) === "win"`), and the run ends immediately.
  - Otherwise, `floor` increments by `1`, `gold` increases by `economy.incomePerFloor`, and all `economy.shopSlots` shop slots are refreshed with new random draws.
- **On battle `"loss"` (including losing at the turn cap or on floor 10):**
  - `lives` decrements by `1`.
  - If `lives <= 0`, `status` becomes `"loss"` (`isOver(state) === "loss"`), and the run ends immediately (including on floor 10).
  - Otherwise (`lives > 0`), `floor` remains unchanged so the player retries the same floor after shopping; `gold` increases by `economy.lossIncome`, and all `economy.shopSlots` shop slots are refreshed.
- **Why every run ends:**
  - Each `buy` consumes one of the finite `economy.shopSlots` non-null slots; each `reroll` strictly reduces `gold` by `economy.rerollCost`; each `buy` followed by `sell` strictly reduces `gold` by `unit.cost - max(economy.minSellRefund, unit.cost - economy.sellPenalty) >= economy.sellPenalty` (since every unit's `cost >= economy.minSellRefund + economy.sellPenalty`). Thus only finitely many non-`fight` actions can occur on any floor before `fight` must be chosen.
  - Each `fight` either advances `floor` (up to `floors.length`) or reduces `lives` (from `economy.startLives` down to `0`), and every battle terminates within `battle.turnCap` turns. Therefore, every run terminates in a bounded number of steps.

## Economy
All numeric constants are read from `content.json` (`economy`):
- **Starting lives:** `economy.startLives`
- **Starting gold:** `economy.startGold`
- **Floor win income:** `economy.incomePerFloor`
- **Floor loss income:** `economy.lossIncome`
- **Unit costs:** `unit.cost` on each entry in `units[]`
- **Reroll cost:** `economy.rerollCost`
- **Sell refund:** `max(economy.minSellRefund, unit.cost - economy.sellPenalty)`
- **Team size limit:** `economy.teamSize` (each purchased copy occupies its own slot; duplicates are allowed and do not merge)
- **Team ordering:** Units are appended to the end of `state.team` when bought (`index = team.length`) and fight in `state.team` index order (`0` is frontmost). Selling `team[index]` removes that entry and shifts later units forward while preserving their relative order. There is **no** `move` action; selling and rebuying is the only way to change order.

### Legal actions
When `isOver(state) !== null`, `legalActions(state)` returns `[]` and `step(state, action)` throws an `Error`.
When `isOver(state) === null`, `legalActions(state)` returns all actions from:
- `{ "type": "buy", "slot": i }`: legal when `0 <= i < state.shop.length`, `state.shop[i] !== null`, `state.team.length < economy.teamSize`, and `state.gold >= unit(state.shop[i]).cost`. Deducts `unit.cost`, sets `state.shop[i] = null`, and pushes `{ "id": unit.id }` onto the end of `state.team`.
- `{ "type": "sell", "index": i }`: legal only when the team is full (`state.team.length === economy.teamSize` when `economy.sellOnlyWhenFull` is `true`, and `0 <= i < state.team.length`). Removes `state.team[i]` from `state.team` and adds its sell refund to `state.gold`. (This narrows Boss decision 3.A: selling and rebuying to reorder is only possible once the team is full.)
- `{ "type": "reroll" }`: legal when `state.gold >= economy.rerollCost`. Deducts `economy.rerollCost` and replaces all `economy.shopSlots` slots of `state.shop` with fresh draws.
- `{ "type": "fight" }`: always legal while `isOver(state) === null` (even if `state.team` is empty).

`step(state, action)` is pure (returns a new plain-JSON `state`, never mutates its input) and throws an `Error` on any illegal action.

## Shop and RNG
- `state.shop` is an array of length `economy.shopSlots`, where each entry is either a `unit.id` from `content.units` or `null` (if already bought this phase).
- Whenever the shop is populated (`newRun`, `reroll`, or post-battle refresh when the run continues), each of the `economy.shopSlots` slots is drawn independently and uniformly at random (with replacement) from `content.units` using a deterministic 32-bit PRNG whose full internal state is stored inside `state` (for example `state.rng` initialized from `seed >>> 0`).
- No `Math.random`, `Date`, `performance`, or external I/O may be used. Identical `seed` and identical action sequence always produce identical states.

## Units and stats
- Each player unit in `content.units` has `{ id, name, tag, cost, hp, atk, ability }`, where `tag` is `"bramble"`, `"brass"`, or `null`, and `ability` is either `null` or `{ trigger, effect, value, text }`.
- **Combatant stats during a battle:**
  - `hp`: current health; a unit is defeated when `hp <= 0`.
  - `maxHp`: maximum health for healing effects (initialized to `unit.hp`, and increased by any `+maxHp` bonuses).
  - `atk`: clash attack damage dealt to the opposing frontmost unit.
  - `shield`: temporary damage buffer (initialized to `0`); incoming damage reduces `shield` before `hp`.
  - `thorns`: passive retaliation damage (initialized to `0`, plus any `passive` `thorns` ability `value` and any active Bramble synergy `thorns`).
  - `hasAttacked`: boolean initialized to `false` for `firstAttack` abilities.
  - `fainted`: boolean initialized to `false` so `onDefeat` triggers at most once per combatant.
- Refer to `game/content.json` for all 12 units and their exact stats, costs, and abilities.

## Synergies
Synergy bonuses apply to the **player's team** at the start of battle (enemy teams have no tags). For each tag `T` in `content.tags`:
- Count `c` = total number of combatants on the player's team whose `tag === T.id` (duplicate copies each count).
- Select the single highest entry in `T.bonuses` with `bonus.threshold <= c` (bonuses across thresholds on the same tag do **not** stack; if `c` is below the lowest threshold, no bonus applies).
- **Bramble (`bramble`):** Thresholds in `tags[0].thresholds`. Applies `+bonus.maxHp` to both `maxHp` and `hp`, `+bonus.thorns` to `thorns`, and `+bonus.atk` to `atk` for every Bramble combatant on the player's team.
- **Brass (`brass`):** Thresholds in `tags[1].thresholds`. Applies `+bonus.atk` to `atk` and `+bonus.shield` to `shield` for every Brass combatant on the player's team. If `bonus.overclockAtk > 0`, enables **Overclock**: whenever a Brass combatant defeats the opposing frontmost enemy in a clash (step 3b below), the Brass unit itself (if still alive, `hp > 0`) or otherwise the next living ally behind it gains `+bonus.overclockAtk` to `atk`.

## Battle resolution
Battles resolve deterministically inside `step(state, { type: "fight" })`, returning `state.lastBattle = { enemy: enemy.id, result, turns, log }`.

### 1. Initialization
- Instantiate player combatants in `state.team` order (`0 .. team.length - 1`) and enemy combatants in `enemy.team` order (`0 .. enemy.team.length - 1`). Any unit with `ability?.trigger === "passive"` and `ability.effect === "thorns"` adds `ability.value` to its `thorns`.
- If the player team is empty (`0` units), the battle ends immediately at `turns = 0` with `result = "loss"` and a `result` log event.
- Apply active player **tag synergies** (`synergy` log events).

### 2. Start-of-battle abilities (`turn = 0`)
- Iterate player combatants front-to-back, then enemy combatants front-to-back. Any unit with `ability?.trigger === "startOfBattle"` executes its effect and logs an `ability` event (team-wide buffs include the source unit itself and emit **one** `ability` event with `target: null`):
  - `gainShield`: adds `ability.value` to its own `shield`.
  - `buffAllTagHp`: adds `ability.value` to `maxHp` and `hp` of every living ally on its side sharing its `tag` (including the source unit); logs one `ability` event with `target: null`.
  - `buffAllTagShield`: adds `ability.value` to `shield` of every living ally on its side sharing its `tag` (including the source unit); logs one `ability` event with `target: null`.
  - `buffAllAlliesShield`: adds `ability.value` to `shield` of every living ally on its side (including the source unit); logs one `ability` event with `target: null`.

### 3. Turn loop (`turn = 1` to `battle.turnCap`)
Before starting a turn, check if either side has `0` living units (`hp > 0`). If so, end the battle without running another turn (`turns = turn - 1`).

Otherwise, let `pFront` be the frontmost living player unit and `eFront` be the frontmost living enemy unit, and execute Steps 3a–3d:

- **Damage helper `applyDamage(target, amount)`:**
  - If `amount <= 0`, deals `0`.
  - `absorbed = min(target.shield, amount)`; `target.shield -= absorbed`; `hpLoss = amount - absorbed`; `target.hp -= hpLoss`.

- **Step 3a — Simultaneous Clash & Thorns:**
  - `pDmg = pFront.atk + (pFront.ability?.trigger === "firstAttack" && !pFront.hasAttacked ? pFront.ability.value : 0)`; set `pFront.hasAttacked = true`.
  - `eDmg = eFront.atk + (eFront.ability?.trigger === "firstAttack" && !eFront.hasAttacked ? eFront.ability.value : 0)`; set `eFront.hasAttacked = true`.
  - Call `applyDamage(eFront, pDmg)` and `applyDamage(pFront, eDmg)` simultaneously. Log a `clash` event.
  - **Thorns:** If `eFront.thorns > 0` and `pDmg > 0`, call `applyDamage(pFront, eFront.thorns)` and log a `thorns` event. If `pFront.thorns > 0` and `eDmg > 0`, call `applyDamage(eFront, pFront.thorns)` and log a `thorns` event.

- **Step 3b — Overclock & On-Survive-Clash:**
  - If `eFront.hp <= 0` and the player has an active Brass `overclockAtk > 0` synergy and `pFront.tag === "brass"`:
    - Target = `pFront` if `pFront.hp > 0`, else the first living player unit behind `pFront`. If a target exists, add `overclockAtk` to `target.atk` and log an `ability` event (`effect: "overclockAtk"`).
  - For each of `pFront` then `eFront` that is still alive (`hp > 0`) and has `ability?.trigger === "onSurviveClash"`:
    - `healSelf`: `unit.hp = min(unit.maxHp, unit.hp + ability.value)`; log `ability`.
    - `buffSelfAtk`: `unit.atk += ability.value`; log `ability`.

- **Step 3c — Defeats & On-Defeat Queue:**
  - Collect newly defeated units (`hp <= 0 && !fainted`) in order: `pFront` (if defeated), then `eFront` (if defeated).
  - Process a queue until empty: pop `u`, set `u.fainted = true`, log a `defeat` event. If `u.ability?.trigger === "onDefeat"`:
    - `damageFrontEnemy`: find the first living unit (`hp > 0`) on the opposing side; if found, call `applyDamage(opp, u.ability.value)`, log an `ability` event, and if `opp.hp <= 0 && !opp.fainted`, enqueue `opp`.
    - `buffNextAllyAtk`: find the first living unit (`hp > 0`) on `u`'s side at an index strictly greater than `u`'s index; if found, add `u.ability.value` to its `atk` and log an `ability` event.

- **Step 3d — End-of-Turn Backline Abilities:**
  - Only if **both** sides still have at least 1 living unit (`hp > 0`):
    - Iterate over living player units in order, **skipping the frontmost living player unit** (only units behind a living ally trigger `endOfTurn`), and execute any `ability?.trigger === "endOfTurn"`:
      - `buffFrontAllyHp`: adds `ability.value` to `maxHp` and `hp` of the frontmost living player unit; logs `ability`.
      - `buffFrontAllyAtk`: adds `ability.value` to `atk` of the frontmost living player unit; logs `ability`.
    - Do the same for living enemy units (skipping the frontmost living enemy unit).

- **Step 3e — End-of-Turn Victory Check & Turn Cap:**
  - If no enemy unit has `hp > 0` and at least one player unit has `hp > 0`: battle ends with `result = "win"`, `turns = turn`; log `result` (`reason: "eliminated"`).
  - Else if no player unit has `hp > 0` (including mutual knockout when both sides hit `<= 0` on the same turn): battle ends with `result = "loss"`, `turns = turn`; log `result` (`reason: "eliminated"`).
  - Else if `turn === battle.turnCap`: battle ends with `result = "loss"`, `turns = turn`; log `result` (`reason: "turn-cap"`).

### 4. Battle log events (`lastBattle.log`)
Every entry in `lastBattle.log` is a plain JSON object with a `type` field:
- `{ "type": "synergy", "side": "player", "tag": "<tagId>", "count": n, "threshold": t, "text": "..." }`
- `{ "type": "ability", "turn": n, "side": "player"|"enemy", "source": "<unitName>", "target": "<unitName>"|null, "effect": "<effect>", "value": v, "text": "..." }`
- `{ "type": "clash", "turn": n, "playerUnit": "<name>", "enemyUnit": "<name>", "playerDamage": d1, "enemyDamage": d2, "playerHpAfter": hp1, "playerShieldAfter": s1, "enemyHpAfter": hp2, "enemyShieldAfter": s2 }` where `playerDamage` (`d1`) is the clash damage dealt **by** the player unit (`pDmg`) and `enemyDamage` (`d2`) is the clash damage dealt **by** the enemy unit (`eDmg`).
- `{ "type": "thorns", "turn": n, "side": "player"|"enemy", "source": "<name>", "target": "<name>", "damage": d, "targetHpAfter": hp }`
- `{ "type": "defeat", "turn": n, "side": "player"|"enemy", "unit": "<name>" }`
- `{ "type": "result", "turn": n, "result": "win"|"loss", "reason": "eliminated"|"turn-cap" }`

## Enemies and floors
- `content.enemies` contains 6 non-boss enemy teams (`boss: false`) and 1 boss team (`boss: true`).
- Each enemy team entry in `enemies[].team` is self-contained with `{ id, name, hp, atk, ability }` (where `ability` uses the exact same `trigger`/`effect`/`value` vocabulary as player units, or `null`).
- `content.floors` has 10 entries mapping floors `1..10` to enemy IDs:
  - Floor 1: `ash-beetles`
  - Floor 2: `thorn-patrol`
  - Floors 3–4: `cinder-crew`
  - Floors 5–6: `mire-stalkers`
  - Floors 7–8: `iron-phalanx`
  - Floor 9: `bramble-conclave`
  - Floor 10 (Boss): `furnace-sovereign` (`boss: true`)
- Losing on Floor 10 costs 1 life; if `lives > 0`, the player shops and retries Floor 10. Reaching `lives === 0` ends the run in `"loss"`. Defeating `furnace-sovereign` wins the run.
