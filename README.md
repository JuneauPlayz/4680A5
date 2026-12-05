# One-Person Company: a roguelike autobattler studio run by AI agents

CS4680 Prompt Engineering, Assignment 5. I am the boss. A team of five AI agents with distinct roles, across two
AI tools, runs in one [Herdr](https://herdr.dev) workspace and builds a small, original browser roguelike
autobattler. The same request also goes to a single AI in one prompt as a baseline, and both games are measured
with the same simulator.

> Status: **shipped.** The team built **Bramble & Brass** in four review rounds. It passes 9 of 10 targets; T3 (the
> smart bot wins 100%) was accepted by the boss. The baseline built **Lanternfen**. See [Baseline vs team](#baseline-vs-team).

## Why this scenario
A game studio needs very different skills (rules and balance, code, art, QA), and its output can be **measured**.
A seeded simulator plays thousands of runs, so the claim "the team did better than one prompt" rests on win rates,
crash counts and balance numbers, not on taste.

## The team
| Role | Tool | Instruction file | Owns |
|---|---|---|---|
| Producer (coordinator, the only one I talk to) | Claude Code | [roles/producer.md](roles/producer.md) | `tasks/`, `STATUS.md`, release notes |
| Game designer | Antigravity CLI (`agy`), then Codex CLI* | [roles/designer.md](roles/designer.md) | rules, `game/content.json`, balance targets |
| Programmer | Claude Code | [roles/programmer.md](roles/programmer.md) | `game/engine.js`, `game/ui.js`, `game/index.html` |
| Artist | Antigravity CLI (`agy`), then Codex CLI* | [roles/artist.md](roles/artist.md) | `game/assets/*.svg`, `out/art/style.md` |
| Playtester (reviewer) | Claude Code | [roles/playtester.md](roles/playtester.md) | `sim/`, `reviews/` |

\* Mid-run, during the designer's round 2 fix, Antigravity hit its weekly quota. Both Antigravity panes were
restarted as Codex CLI agents under the same Herdr names (`herdr agent start designer --kind codex …`). The
designer picked up from its `in-progress` task file. Nothing was handed over by hand, because all state lives in files.

## Workflow
```mermaid
flowchart LR
  Boss -->|brief/request.md| Producer
  Producer -->|clarifying questions| Boss
  Producer -->|tasks/designer.md| Designer
  Producer -->|tasks/artist.md| Artist
  Producer -->|tasks/programmer.md| Programmer
  Producer -->|tasks/playtester.md| Playtester
  Designer -->|content.json, rules, targets| Programmer
  Designer -->|unit ids| Artist
  Artist -->|SVGs, style.md| Programmer
  Programmer -->|game/| Playtester
  Playtester -->|reviews/round-N.md| Producer
  Producer -->|needs-revision tasks| Designer & Programmer & Artist
```
**Handoff protocol.** Each task file starts with `status` (todo / in-progress / done / needs-revision / blocked),
inputs, outputs and done-when. An agent reads only its inputs, writes only its outputs, logs start and finish
times, then sets `done`. Work moves between agents only through files on disk, never by copy-paste.
`STATUS.md` is the producer's board.

**Review loop.** The playtester's round 1 review produces PASS/FAIL per target, plus findings that each carry a
seed and a route. The producer turns those into `needs-revision` tasks (balance → designer, bugs → programmer,
art → artist). Round 2 re-runs the **same seeds**, so before/after is exact.

## Prompt engineering patterns
Every role file uses the same named patterns, so they are easy to compare:

| Pattern | Where | What it does here |
|---|---|---|
| **Persona** | `## Persona` in every role | Sets expertise and priorities (e.g. the playtester "trusts numbers over impressions") |
| **Template** | `## Template: …` sections | Fixed formats for task files, STATUS, rules, targets, content.json, SVGs, reviews |
| **Quality checklist** | `## Quality checklist` | Each role self-checks against it; the playtester's cross-check list applies the same items to others' work |
| **Few-shot** | `## Few-shot` | One example task file plus one example review finding with a good and a bad response, taken from an *unrelated* project so the examples show format without doing the work |
| **Flipped Interaction** | `roles/producer.md` | Before planning, the producer asks me at most 3 decisive questions, each with a recommended default |
| **Context control** | `## Context control` | Each role has explicit read-only and write-only lists; no shared CLAUDE.md/GEMINI.md/AGENTS.md, so roles don't leak into each other |
| **Recipe / procedure** | `## Procedure` | Numbered steps including status transitions and runnable self-test commands |
| **Contract-first** | `brief/request.md` | A fixed engine and UI contract, so the playtester builds the simulator in parallel with the programmer |

## Layout
```
docs/          assignment PDF
roles/         five role instruction files
brief/         request.md (the boss brief)
tasks/         one task file per role (written by the producer) + _template.md
STATUS.md      producer's board
out/design/    rules.md, targets.md, changelog.md
out/art/       style.md
out/release-notes.md
game/          index.html, engine.js, ui.js, content.json, assets/
sim/           bots, worker-thread runner, Playwright smoke test
reviews/       round-N.md + data/
baseline/      prompt.md (brief + one header line) and the single-AI output, saved as-is
results/       comparison.md, simulator reports for both games, smoke screenshots, probe script
scripts/       team-up.sh (Herdr layout + agent start)
out/release-notes.md
video/         demo pipeline (pipeline/), shot lists per recording
```

## How to run
Play (then open http://localhost:8080/?seed=1; any seed works):
```bash
npx http-server game -p 8080 -c-1
```
Simulator and tests (install once):
```bash
cd sim && npm install && npx playwright install chromium && cd ..
```
```bash
node sim/run.js --game game --bot all --seeds 1-1000 --out results/team
```
```bash
cd sim && SEED=1 npx playwright test smoke.spec.js && cd ..
```
More commands are in [sim/README.md](sim/README.md) and at the end of [reviews/round-4.md](reviews/round-4.md).

## Herdr setup
All five agents run in one Herdr tab. [scripts/team-up.sh](scripts/team-up.sh) splits the tab into panes and
starts the four workers as named Herdr agents (`herdr agent start <name> --kind agy|claude`), then turns the
first pane into the producer. The producer hands out work only through `herdr agent prompt <name> "…" --wait`,
running in the background so several roles work in parallel, and it checks the task-file status when an agent
settles. Step-by-step instructions are in [docs/RUNBOOK.md](docs/RUNBOOK.md).

## Baseline vs team
Full table, method and limitations: [results/comparison.md](results/comparison.md). Seeds 1-1000:

| | Team | Baseline (one prompt) |
|---|---|---|
| Crashes / softlocks / replay mismatches | 0 / 0 / 0 | 0 / 0 / 0 |
| Targets met, each with its own bots | 9 of 10 (T3 accepted) | 10 of 10 |
| **No-skill bot** (always the first legal action) | **0.0%** | **80.8%** |
| Own bots: random / greedy / smart | 7.9 / 33.9 / 100% | 8.6 / 47.9 / 81.3% |
| Independent review rounds | 4 | 0 |
| Wall time | ~3 h | 55 min |
| Claude output tokens | 250 k | 105 k |

The single prompt was about 3x faster and cheaper, and it passed its own checks. Its game has no real skill curve,
though: a bot that never thinks wins 81% of runs. The team's independent playtester caught the same kind of
problem in round 1 (greedy 86.5%), and the send-back loop fixed it. The team's game rewards better play.

**What went wrong in the team run** (kept honest on purpose):
- The designer sat about 30 min at an approval prompt that the producer didn't notice.
- Antigravity hit its weekly quota mid-revision. The designer and artist were restarted on Codex under the same
  Herdr names. The designer picked up from its `in-progress` task file, because all state is in files.
- T3 stayed failed after four rounds, so the boss accepted it as a known issue.

## Demo video
_YouTube link: add after upload._ Vertical 75 s short built only from the real screen recordings with
[video/pipeline/](video/pipeline/) (`node video/pipeline/build.mjs`).
