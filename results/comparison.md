# Baseline vs team

Both builds got the same brief (`brief/request.md`) and ran Claude on the same model (`claude-sonnet-5-5`).
- **Baseline:** one Claude Code session, one prompt (`baseline/prompt.md`), run outside the repo.
- **Team:** five agents in one Herdr workspace. The producer, programmer and playtester ran on Claude Code. The
  designer and artist started on Antigravity CLI and moved to Codex CLI mid-run, when Antigravity's weekly quota
  ran out.

All numbers below come from the measurements listed under "How each number was measured". Seeds are 1-1000 throughout.

## Summary
| | Team: **Bramble & Brass** | Baseline: **Lanternfen** |
|---|---|---|
| Game | 12 units, 7 enemies, 10 floors, 24 SVGs | 12 units, 7 enemies, 10 floors, 23 SVGs |
| Crashes / softlocks | 0 / 0 | 0 / 0 |
| Deterministic replay (T9) | 0 / 300 mismatches | 0 / 300 mismatches |
| UI smoke test (T10), the team's test on both games | pass | pass |
| Targets met, measured with **its own** bots | 9 of 10 (T3 fails, accepted by the boss) | 10 of 10 |
| **No-skill bot** (always plays the first legal action) | **0.0%** wins | **80.8%** wins |
| Random bot, the team's bot on both games | 7.9% | 9.1% |
| Bot tiers, own bots: random / greedy / smart | 7.9% / 33.9% / 100% | 8.6% / 47.9% / 81.3% |
| Independent review rounds | 4 (playtester, same seeds each time) | 0 (it checked its own work) |
| Findings routed back to an owner | round 1: 13 (12 routed, 1 already fixed by the playtester); round 2: 4; round 3: 2; round 4: 1 (accepted) | n/a |
| Boss decisions asked for | 7 | 0 |
| Wall time | ~3 h 01 min (19:51-22:52), incl. ~1 h of stalls (see point 5) | 55 min |
| Claude tokens: output | 250,269 (producer 44,922, programmer 63,212, playtester 142,135) | 104,817 |
| Claude tokens: cache read / cache write | 23.63 M / 1.02 M | 4.25 M / 0.17 M |
| Other tools | Antigravity: 100% of the weekly quota (designer + artist); Codex: see `/status` screenshots | none |
| Cost (API-equivalent) | see the `/cost` screenshots in `results/` | $2.14 |

## What the numbers say
1. **The baseline passes its own tests, but its game doesn't reward skill.** A bot that just takes the first legal
   action (always buy, never think) wins 80.8% of runs. That's higher than the baseline's own "greedy" bot (47.9%) and
   almost the same as its "smart" bot (81.3%). Its T1-T4 tier targets pass because of how its bots were written,
   not because better play wins more. Nobody independent checked it, so this went unnoticed.
2. **The team's game has a real skill gradient.** No-skill 0% < random 7.9% < greedy 33.9% < smart 100%. The one
   failed target, T3 (smart bot wins 100%, target 60-85%), means the hand-written smart bot is better than the
   target assumed. The designer tested content-only fixes that would bring it down, but each one broke T2 or T7. The
   producer asked the boss, and the boss accepted T3 as a known failure. It is reported, not hidden.
3. **The review loop did the work.** Round 1 failed 5 of 10 targets (greedy 86.5%, smart 100%, tier gap 13.5,
   one enemy causing 61.5% of losses). The findings went to the designer (balance), the programmer (UI bugs,
   then the sell-only-when-full rule) and the artist (stroke widths, icons). Round 2 on the same seeds:
   greedy 33.9%, gap 26.0 / 66.1, top enemy 34.2%. Rounds 3-4 closed the smaller findings.
4. **Both are robust.** 0 crashes, 0 softlocks, deterministic replays and a clean browser smoke test, on both.
5. **The team costs more.** It took about 3.3x the wall time, 2.4x the Claude output tokens and 5.6x the cache
   reads, plus a whole week of Antigravity quota and some Codex usage. It also needed 7 decisions from the boss.
   About an hour of the wall time was stalls. The designer pane waited ~30 min at an approval prompt that the
   producer didn't flag (it said "nothing needed from you"). Then ~27 min passed between Antigravity's quota cutoff
   and the swap to Codex.

**Verdict:** the single prompt was faster and cheaper, and it *looks* better on paper (10/10). The team's game is the
better game, because playing well matters. The difference comes from the independent reviewer and the send-back
loop, which caught the balance problems and routed them to the agents who could fix them.

## How each number was measured
| Number | Command (from the repo root) | Output |
|---|---|---|
| Team: own bots, T1-T9 | `node sim/run.js --game game --bot all --seeds 1-1000 --out results/team` | `results/team/report.md` |
| Baseline: own bots, T1-T9 | `cd baseline/output && node sim/run.js --no-save` (its own simulator) | console, same as its `docs/SIM_REPORT.md` |
| Random bot on both | `node sim/run.js --game baseline/output/game --bot all --seeds 1-1000 --out results/baseline` | `results/baseline/report.md` (random row) |
| No-skill bot on both | `node results/probe-first-action.mjs game baseline/output/game` | console |
| Smoke test on both | `cd sim && GAME_DIR=../baseline/output/game SEED=1 SMOKE_OUT=../results/baseline/smoke.png npx playwright test smoke.spec.js` (and `GAME_DIR=../game`) | `results/*/smoke.png` |
| Team history | `STATUS.md` timeline, `reviews/round-1.md` … `round-4.md` | |
| Claude tokens, team | Summed `usage` from the producer, programmer and playtester session logs (`~/.claude/projects/…/<session>.jsonl`), one count per API message | |
| Claude tokens, baseline | `baseline/run.json` | |

**Limitations**
- The team's greedy and smart bots crash on the baseline (`content.economy.teamSize` is undefined). They read the
  team's own `content.json` layout, which the brief didn't fix. The baseline game isn't broken. For that reason the
  cross-game rows only use bots that work through the engine contract alone: random and no-skill. The rows marked
  "own bots" use each game's own bots against the same thresholds.
- Wall time includes time waiting for the boss's answers. The baseline never waited for anyone.
- The token counts cover Claude only. Antigravity reports only a weekly quota percentage, and Codex usage comes from
  its `/status` screen.
