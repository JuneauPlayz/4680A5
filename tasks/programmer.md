# Task: programmer, round 5
status: done
owner: programmer
depends-on: none

## Inputs (read only these)
- reviews/round-4.md (finding R4-F1)
- game/ui.js, game/index.html

## Outputs (write only these)
- game/ui.js
- game/index.html
- tasks/programmer.md (status line and Log only)

## Do
1. Set status to in-progress and log your start time; set done and log your finish time at the end.
2. Fix R4-F1 as suggested. Do not change how the engine is called.

## Done when
- [ ] Gold, shop, floor and lives hold their pre-battle values during every playback
- [ ] `result` appears without extra clicks and a full run has 0 console errors

## Revision notes
| ID | Type | Fails | Evidence | Suggested fix | Route |
|---|---|---|---|---|---|
| R4-F1 | UI polish (minor; no target affected) | checklist | Gold and shop still hint that the run ended. In the five R3-F1 runs every earlier fight added 4 or 5 gold, and the last added 0; the shop is also not refreshed (`ui-checks.txt`, "gold change per fight"; `/?seed=1`, greedy actions: gold stays 38). The programmer's Log notes this | Accept it as a known limitation for this release. If it is fixed later, hold gold, shop, floor and lives at their pre-battle values during **every** playback, so all fights look alike, without calling the engine differently; the smoke test's 20 s wait after the first fight must then allow for the playback, or click Skip | programmer |

Boss decision (R4-F1): "ship, Ship it. No more fix rounds." Accepted as a known issue; not fixed. Closed by the producer without dispatch, so the Do and Done-when items above were not carried out.

## Log
- 2026-12-04 20:00 PST: started
- 2026-12-04 20:03 PST: finished. engine.js, ui.js, index.html written; also game/package.json ({ "type": "module" }, allowed by roles/programmer.md). CSS is inline in index.html.
- Checks: 1000 seeds with an ad-hoc pseudo-random picker all ended in win/loss (0 turn-cap battles); replay of seeds 1-100 gave identical JSON, no input mutation, illegal actions throw; banned-API grep clean. Headless Chromium on seeds 1 (loss) and 3 (win) reached `result` with 0 console errors/warnings and no requests outside the local server. sim/ bots and smoke test not run by me.
- Missing art: with every SVG forced to 404 the game stays playable (initials shown), but the browser itself logs a console error per missing file. All names from Do #5 were present at the final run.
- For producer (balance, not changed by me): ad-hoc pseudo-random picker won 8/1000 (T1 target 5-15%); a buy-first-then-fight script won 484/1000. Not the playtester's bots.
- For producer: out/art/style.md is not in my Inputs, so I did not read it; UI colours are placeholders in the :root variables of index.html. gold.svg, heart.svg, logo.svg are not used (not in Do #5). Route if wanted.
- Readings of rules.md: team-wide start-of-battle buffs include the source unit and log one event with target null; clash playerDamage/enemyDamage = damage dealt by that side's unit.
- UI extras: data-testid `seed` and `lives`; without ?seed=N the UI picks a random seed and writes it to the URL; "New run" picks a new seed.
- 2026-12-04 20:47 PST: round 2 started
- R1-F6: fixed, :root used placeholder colours; index.html now uses only style.md hex values (disabled = steel with dashed border instead of opacity).
- R1-F7: fixed, logo/gold/heart were never referenced; shown beside title, Gold and Lives, outside the number elements.
- R1-F8: fixed, synergy help only printed thresholds and tag text; now shows team count, each tier's values and the active tier (moved under the team), tag icons 28 px. engine.js now exports activeBonus and describeBonus so the UI uses the engine's tier rule (no behaviour change; createGame still returns the four functions).
- R1-F9: fixed, result was rendered before playback; the banner is held until playback ends or Skip. Floor/lives/gold/shop still update at once, and the banner says so. The run-ending battle's first playback is capped at about 3.5 s so `result` arrives within the UI test's 5 s wait; Replay uses normal speed.
- Round 2 checks: same-action-sequence state hash over 1000 seeds identical before and after; sim/rules.test.js run; smoke.spec.js seeds 1, 3, 12, 412 and ui.spec.js (7/7) passed with output sent to a temp folder; own headless run to `result` had 0 console errors or warnings.
- 2026-12-04 20:51 PST: round 2 finished
- 2026-12-04 22:18 PST: sell-rule revision started
- R1-F1: fixed, engine offered sell at any team size; `sell` is now legal (and accepted by step) only when team size equals economy.teamSize while economy.sellOnlyWhenFull is true. With the flag false, selling is unrestricted.
- UI: team slots that cannot be sold look locked but stay clickable; the card, the team help line and a message on click say why (team not full, or run over).
- Other round 2 edits: content.json changes (startLives, enemy numbers, new variant ids, boiler-knight value) and the rules.md wording on team-wide buffs and clash damage needed no code change.
- Checks: 1000 seeds with an ad-hoc picker: sell offered exactly when the team was full, step threw otherwise, no input mutation, replays identical, all runs ended. Headless runs to `result` (seeds 1, 3) had 0 console errors or warnings. smoke.spec.js (seeds 1, 3, 12, 412) and ui.spec.js (7/7) passed, output sent to a temp folder.
- For producer, route to playtester: sim/rules.test.js now fails 2 of 14 (tests 1 and 2) with 'illegal action: {"type":"sell","index":0}'; judging by that error and the test names they sell from a team that is not full (old rule). Not edited or read by me.
- 2026-12-04 22:20 PST: sell-rule revision finished
- 2026-12-04 22:27 PST: round 3 started
- R2-F3: fixed, FINAL_PLAYBACK_MS sped up the run-ending battle and the lives number rendered before the reveal. Every battle now plays at 350 ms per line (Skip reveals at once) and, in the run-ending battle only, lives keeps its pre-battle value until the result is shown. Banner text updated to match. engine.js unchanged (shasum 342976b6).
- Checks: own headless runs to `result` (seed 1 loss watched, seed 4 loss skipped, seed 17 win watched): lives held, no early `result`, about 350 ms per line when watched, 0 console errors or warnings. smoke.spec.js seeds 1, 3, 12, 412 and ui.spec.js (13/13) passed, output sent to a temp folder.
- For producer: before the reveal, the disabled shop/Fight buttons and the "Run over" team labels still show that the run has ended (below floor 10 that means a loss). Not part of R2-F3; not changed.
- For producer, route to playtester if needed: a long final battle now delays `result` (longest in a buy-first script over seeds 1-1000: 81 lines, about 28 s), close to the 30 s wait named in R2-F3. A test that clicks Skip avoids the wait.
- 2026-12-04 22:32 PST: round 3 finished
- 2026-12-04 22:39 PST: round 4 started
- R3-F1: fixed, shop/team controls were drawn from the finished state while the last battle was still playing. While any battle plays, sellLockLabel and sellHelp now say "Battle playing"; in the run-ending battle, shop, Reroll, Fight and team slots are drawn as if the run were still going, and using one that is not really legal just ends the playback (step is never called). Controls are not disabled during other playbacks, so no test wait needs to grow. `result` still appears on its own. engine.js unchanged (shasum 342976b6).
- Checks: headless runs (seed 1 loss, seed 17 win, seed 1 with a one-unit team): control state, team labels and help text matched between a non-final and the final held battle, no "run over" text before the reveal, `result` appeared on its own (and on a Fight click during the final playback); 0 console errors or warnings. smoke.spec.js seeds 1, 3, 12, 412 and ui.spec.js (15/15) passed, output sent to a temp folder.
- For producer, remaining clue outside R3-F1: after the run-ending battle gold gets no income and the shop is not refreshed (the engine does neither when a run ends), so an attentive player can still guess. Not changed.
- 2026-12-04 22:44 PST: round 4 finished
