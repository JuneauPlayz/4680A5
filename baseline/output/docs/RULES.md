# Lanternfen — rules

You lead a small party of fen creatures up ten floors of a drowned lighthouse. Between fights you recruit in a
shop; fights resolve on their own. Floor 10 is the Hollow Beacon.

All numbers below are the values in `game/content.json`, which is the authority if the two ever differ.

## A run

- You start with **7 gold**, **4 lanterns** (lives) and **2 companions**: two different random 2-gold units.
- Win a fight: climb one floor, gain **7 gold** (6 income + 1 win bonus). Winning floor 10 wins the run.
- Lose a fight: lose one lantern, stay on the floor, gain **6 gold**. At 0 lanterns the run is lost.
- Unspent gold carries over. The shop is restocked free after every fight.
- A run has at most 13 fights (9 floor clears, the final fight, and up to 3 earlier losses).

## Between fights

| Action | Rule |
|---|---|
| Buy | Pay the unit's cost (2, 3 or 4). The slot empties. |
| Level up | Buying a unit you already own below level 3 levels that member instead of adding one. Level 1/2/3 multiplies health, attack and ability amounts by ×1.0 / ×1.4 / ×1.8. A copy bought after level 3 joins as a separate member. |
| Party size | 5. With a full party you may only buy level-ups. |
| Sell | **One sale between two fights.** Refund = gold paid into that member minus 1. |
| Reroll | 1 gold for 6 new offers. |
| Fight | Always available, even with an empty party (which loses). |

The shop has 6 slots, drawn independently. Weight by cost rises with the floor:

| Floor | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|--|--|--|--|--|--|--|--|--|--|
| 2-gold weight | 10 | 10 | 9 | 8 | 7 | 6 | 6 | 5 | 5 | 5 |
| 3-gold weight | 4 | 5 | 6 | 7 | 7 | 8 | 8 | 8 | 8 | 8 |
| 4-gold weight | 0 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 6 | 7 |

Weights are per unit. The Tin Sentry's is further multiplied by 0.75.

## Units (level 1)

| Unit | Tag | Cost | Health | Attack | Speed | Ability |
|---|---|--|--|--|--|---|
| Wickling | Ember | 2 | 16 | 4 | 6 | Hits add 2 burn |
| Cinder Newt | Ember | 2 | 28 | 4 | 4 | Deals 2 back when hit |
| Bellows Toad | Ember | 3 | 22 | 6 | 3 | Other allies get +2 attack |
| Flare Moth | Ember | 3 | 17 | 7 | 8 | Attacks the back line |
| Kiln Tortoise | Ember | 4 | 38 | 8 | 2 | Starts with 10 shield |
| Sprig Imp | Mire | 2 | 17 | 4 | 5 | Heals the most hurt ally 3 each turn |
| Puffcap | Mire | 2 | 21 | 3 | 4 | Hits add 1 poison |
| Bramble Hog | Mire | 3 | 27 | 5 | 3 | Deals 3 back when hit |
| Reed Heron | Mire | 3 | 22 | 5 | 7 | Attacks the weakest foe |
| Elder Stump | Mire | 4 | 52 | 8 | 1 | Gives all allies 5 shield at start |
| Tin Sentry | — | 2 | 25 | 5 | 3 | Takes 1 less from each hit |
| Gale Ferret | — | 4 | 40 | 12 | 9 | Also hits a second foe for 50% |

## Synergies

Counted by **different** units of a tag in the party. Only the highest tier reached applies.

| Tag | 2 units | 4 units |
|---|---|---|
| Ember | Ember units +20% attack | Ember units +45% attack and +5 burn on hit |
| Mire | All allies regain 1 each round | All allies +45% health and regain 6 each round |

## Battles

No input during a battle.

1. **Formation.** Each side lines up by the unit's fixed `line` value (0 = frontmost); ties keep recruiting order.
2. **Start.** Synergies apply, then shields and attack rallies (party first, then foes, front to back).
3. **Turn order** is set once: higher speed first; equal speeds by a seeded coin toss.
4. **A turn.** A healer first mends the ally with the lowest health fraction (itself included). Then the unit
   attacks the front foe, unless its ability says back line or lowest health. Splash also hits the frontmost
   other foe.
5. **Hits.** Armor reduces a hit (to no less than 1), then shields absorb it. A surviving target receives burn
   or poison. Lifesteal heals the attacker if health was removed. A target with thorns strikes back, even with
   its dying breath; armor and shields apply to that too.
6. **End of round**, unit by unit in turn order: burn deals its amount and then halves (rounded down); poison
   deals its amount and stays; regrowth heals; growth adds attack. Burn, poison and gloom ignore armor and
   shields.
7. **Gloom.** From round 15 every unit takes damage at the end of each round: 2, then 4, 6, … .
8. **End.** The battle stops the moment one side has nobody standing. You win only if the foes are gone and
   someone of yours is alive. A mutual wipe is a loss.
9. **Turn cap.** If both sides still stand after **round 30**, the fight is a **loss**.

## Floors

Each floor scales its enemy team's health, attack and ability amounts.

| Floor | Enemy team | Members, front to back is set by `line` | Scale |
|--|---|---|--|
| 1 | Silt Scuttlers | 3 Silt Crabs | 0.64 |
| 2 | Drowned Lamps | Silt Crab, 3 Drowned Wisps | 0.71 |
| 3 | Thorn Choir | 2 Thornlings, 2 Mud Cantors | 1.67 |
| 4 | Silt Scuttlers | as floor 1 | 1.80 |
| 5 | Rust Wardens | 2 Rust Wardens, Drowned Wisp, Mud Cantor | 2.27 |
| 6 | Drowned Lamps | as floor 2 | 2.07 |
| 7 | Leech Court | Thornling, 3 Bog Leeches, Mud Cantor | 1.97 |
| 8 | Thorn Choir | as floor 3 | 1.77 |
| 9 | Gloam Stalkers | Rust Warden, Thornling, 3 Gloam Stalkers | 1.57 |
| 10 | **The Hollow Beacon** (boss) | Rust Warden, The Hollow Beacon, Mud Cantor | 1.81 |

| Foe (scale 1) | Health | Attack | Speed | Ability |
|---|--|--|--|---|
| Silt Crab | 18 | 4 | 3 | Armor 1 |
| Drowned Wisp | 12 | 4 | 7 | 1 burn on hit |
| Thornling | 20 | 4 | 4 | Thorns 2 |
| Mud Cantor | 18 | 3 | 5 | Heals 3 |
| Rust Warden | 34 | 5 | 2 | 8 shield |
| Bog Leech | 22 | 5 | 5 | Lifesteal 3 |
| Gloam Stalker | 20 | 7 | 8 | Attacks the weakest |
| The Hollow Beacon | 120 | 9 | 4 | Splash 50%, +1 attack each round |

## Engine notes

`createGame(content)` provides `newRun`, `legalActions`, `step` and `isOver` as in the contract, plus read-only
helpers `sellValue`, `canSell` and `activeTiers`. Randomness is a mulberry32 generator whose state is
`state.rng`. Extra state fields: `lives`, `sold` (sales since the last fight), `fights`, `over`, `rng`, `seed`.
`sell` is only legal while a sale is left. Every run ends: buys, rerolls and sales are bounded by gold and the
sale limit, and every fight either clears a floor or costs a lantern.
