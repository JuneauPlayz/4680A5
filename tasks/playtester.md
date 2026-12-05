# Task: playtester, round 4
status: done
owner: playtester
depends-on: tasks/programmer.md, tasks/designer.md (round 4, done)

## Inputs (read only these)
- brief/request.md, reviews/round-3.md, results/round-3/
- out/design/changelog.md, out/design/rules.md, out/design/targets.md, game/content.json
- game/, out/art/style.md
- tasks/programmer.md, tasks/designer.md (Logs)
- sim/

## Outputs (write only these)
- reviews/round-4.md
- sim/
- results/ (round 4 data in results/round-4/; keep earlier rounds unchanged)
- tasks/playtester.md (status line and Log only)

## Do
1. Set status to in-progress and log your start time; set done and log your finish time at the end.
2. Short re-check on the **same seeds** as rounds 1-3: rerun T1-T10 and verify R3-F1 and R3-F2.
3. Boss decision (T3): "A", meaning accept T3 as a known failure. Report its measured value and mark it as accepted.
4. Write reviews/round-4.md with the commands used. Do not edit anything under game/ or out/.

## Done when
- [ ] reviews/round-4.md gives PASS/FAIL and the value for each of T1-T10
- [ ] R3-F1 and R3-F2 are each marked fixed or not, with evidence
- [ ] Any new finding has an id, evidence, suggested fix and exactly one owner

## Revision notes
<empty until a review routes findings here: finding id, evidence, required fix>

## Log
- (tooling phase) playtester started: 2026-12-04 19:57
- (tooling phase) playtester finished: 2026-12-04 20:01 (tooling in sim/, see sim/README.md)
- (round 1 review) playtester started: 2026-12-04 20:10
- (round 1 review) playtester finished: 2026-12-04 20:46 (reviews/round-1.md: FAIL, 5 of 10 targets pass; raw data in results/round-1/)
- (round 2 review) playtester started: 2026-12-04 22:21
- (round 2 review) playtester finished: 2026-12-04 22:27 (reviews/round-2.md: FAIL, 9 of 10 targets pass, T3 pending Boss; raw data in results/round-2/)
- (round 3 re-check) playtester started: 2026-12-04 22:32
- (round 3 re-check) playtester finished: 2026-12-04 22:37 (reviews/round-3.md: 9 of 10 targets pass, T3 accepted known failure; R2-F1 to F4 fixed; raw data in results/round-3/)
- (round 4 re-check) playtester started: 2026-12-04 22:45
- (round 4 re-check) playtester finished: 2026-12-04 22:50 (reviews/round-4.md: 9 of 10 targets pass, T3 accepted known failure; R3-F1 and R3-F2 fixed; new minor R4-F1; raw data in results/round-4/)
