# STATUS (owned by producer)
| Role | Task | Status | Round | Updated |
|---|---|---|---|---|
| designer | tasks/designer.md | done | 4 | 2026-12-04 22:44 |
| programmer | tasks/programmer.md | done | 5 | 2026-12-04 22:52 |
| artist | tasks/artist.md | done | 3 | 2026-12-04 22:29 |
| playtester | tasks/playtester.md | done | 4 | 2026-12-04 22:51 |

## Boss decisions
- 2026-12-04: What happens on a lost battle? → B: a few lives, retry the same floor after shopping
- 2026-12-04: What do duplicate units do? → A: each copy takes its own team slot
- 2026-12-04: Does the player control team order? → A: no, units fight in the order bought
- 2026-12-04: R1-F1, limit `sell` to when the team is full? → Approved
- 2026-12-04: R1-F3, how to handle T3 (smart bot wins too often)? → A: accept as a known failure
- 2026-12-04: Fix R3-F1 and R3-F2 before shipping? → A: fix both, then re-check
- 2026-12-04: Accept R4-F1 or fix it? → ship, no more fix rounds (R4-F1 accepted)

## Review rounds
| Round | File | Result | Findings routed |
|---|---|---|---|
| 1 | reviews/round-1.md | FAIL (5 of 10 pass; T1, T2, T3, T4, T7 fail) | F1-F5, F11, F12 → designer ; F6-F9 → programmer; F10 → artist; F13 already fixed by playtester |
| 2 | reviews/round-2.md | FAIL (9 of 10 pass; T3 fails, accepted by boss) | R1-F3 closed as accepted; R2-F1 → designer; R2-F2, R2-F4 → artist; R2-F3 → programmer |
| 3 | reviews/round-3.md | FAIL only on T3 (accepted); R2-F1 to F4 fixed | R3-F1 → programmer; R3-F2 → designer (boss: fix both) |
| 4 | reviews/round-4.md | FAIL only on T3 (accepted); R3-F1, R3-F2 fixed | R4-F1 → programmer; accepted by boss, not fixed |

## Timeline
- 2026-12-04 19:56 planned round 1; dispatching designer and playtester (programmer and artist wait for designer)
- 2026-12-04 20:00 designer done (content counts checked); dispatching programmer and artist
- 2026-12-04 20:01 playtester tooling done (not yet run on the real game); programmer and artist in progress
- 2026-12-04 20:03 programmer done; notes for round 1 review in tasks/programmer.md Log; waiting on artist
- 2026-12-04 20:09 artist done (24 SVGs listed); dispatching playtester for round 1 review
- 2026-12-04 20:46 round 1 review in; dispatching programmer and artist fixes; asked boss about R1-F1
- 2026-12-04 20:51 programmer fixed R1-F6 to F9; artist in progress; designer held for boss on R1-F1
- 2026-12-04 21:02 artist returned R1-F10 as done; designer still held for boss on R1-F1
- 2026-12-04 21:07 boss approved R1-F1; dispatching designer (programmer implements the sell rule afterwards)
- 2026-12-04 22:13 designer and artist now run on Codex (Antigravity quota ran out); designer had stopped mid-revision; re-dispatching
- 2026-12-04 22:18 designer blocked on R1-F3 (T3 smart 100% in what-if; T1, T2, T4, T7 within target); asked boss; programmer dispatched for the R1-F1 sell rule
- 2026-12-04 22:20 programmer returned the sell rule task as done; waiting for boss on T3 before round 2
- 2026-12-04 22:20 dispatching playtester round 2 (same seeds); T3 decision still pending
- 2026-12-04 22:27 boss accepted T3 as a known failure; designer closed; round 2 review running
- 2026-12-04 22:27 round 2 review in (same seeds); dispatching fixes for R2-F1 to F4
- 2026-12-04 22:29 designer (R2-F1) and artist (R2-F2, R2-F4) done; waiting on programmer (R2-F3)
- 2026-12-04 22:32 programmer done (R2-F3); dispatching playtester round 3 re-check
- 2026-12-04 22:37 round 3 re-check in; release notes written; asked boss whether to fix R3-F1 and R3-F2 before shipping
- 2026-12-04 22:39 boss chose to fix both; dispatching programmer and designer
- 2026-12-04 22:44 R3-F1 and R3-F2 fixes done; dispatching playtester round 4 re-check
- 2026-12-04 22:51 round 4 re-check in; release notes updated; asked boss whether to accept R4-F1
- 2026-12-04 22:52 boss said ship; R4-F1 accepted; release notes final; project closed
