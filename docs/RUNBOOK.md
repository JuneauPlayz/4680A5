# Runbook: baseline, then the team

Tool versions used: herdr 0.9.5, Claude Code 2.1.335, Antigravity CLI (agy) 1.5.23, Node 22.20.
Claude runs on `sonnet` in both the baseline and the team, so the comparison is like-for-like.

## 0. Sign in once (no keys in chat)
```bash
claude
```
```bash
agy
```
Finish each browser sign-in, then exit. (Gemini CLI's Google sign-in no longer works for individual accounts,
so the designer and artist run on the Antigravity CLI.)

## 1. Baseline: one AI, one prompt (do this BEFORE the team run)
It runs in a folder **outside** the repo, so it can't see the role files.
```bash
mkdir -p ~/4680A5-baseline-run && cd ~/4680A5-baseline-run
```
```bash
claude -p "$(cat ~/4680A5/baseline/prompt.md)" --model sonnet --permission-mode acceptEdits --output-format json --allowedTools "Bash(node:*)" "Bash(npm:*)" "Bash(npx:*)" "Bash(mkdir:*)" > ~/4680A5/baseline/run.json
```
It prints nothing until it finishes, which can take a while. `run.json` records the time, turns, tokens and cost.
Copy the output into the repo as-is (without node_modules):
```bash
rsync -a --exclude node_modules --exclude test-results ~/4680A5-baseline-run/ ~/4680A5/baseline/output/
```
```bash
jq '{duration_ms, num_turns, total_cost_usd, usage}' ~/4680A5/baseline/run.json
```

## 2. Start the team in Herdr
```bash
cd ~/4680A5 && herdr
```
In the first pane:
```bash
bash scripts/team-up.sh
```
The script splits the tab into 5 panes, starts and names the 4 workers (`designer` and `artist` on Antigravity CLI,
`programmer` and `playtester` on Claude), then turns your pane into the producer. If a pane shows a
"trust this folder" or sign-in prompt, answer it in that pane. The workers sit idle until the producer
dispatches them.

Herdr keys: the prefix is `ctrl+b`. `prefix+?` lists keys, `prefix+q` detaches, and `herdr` reattaches.

## 3. Run the company (you talk only to the producer pane)
1. Type: `New request: brief/request.md. Plan it.`
2. The producer asks up to 3 questions (Flipped Interaction). Answer them.
3. It writes `tasks/*.md` and dispatches agents with `herdr agent prompt … --wait`. You can watch the panes work.
4. If the producer says a pane is waiting for an approval, click that pane and answer it there.
5. After `reviews/round-1.md`, the producer routes the findings. After round 2 it writes `out/release-notes.md`.

Good moments to record for the demo: the producer's questions, all 5 panes working at once, the round-1
FAIL table, a re-dispatch, and the round-2 before → after table.

## If a tool runs out of quota mid-run
This happened with Antigravity. Exit the agent in its pane (`Ctrl+C` until you see a shell prompt). Then, **from a terminal
outside that pane** (running it inside the pane makes the pane look busy), start a replacement under the same name:
```bash
herdr agent start designer --kind codex --pane <pane-id> --timeout 60000 -- --sandbox workspace-write --ask-for-approval on-request
```
`herdr agent list` shows the pane ids. Tell the producer about the swap so it re-dispatches the unfinished task.

## 4. Record cost before closing panes
- In each Claude pane: `/cost` (screenshot it)
- Antigravity: run `agy usage` in a plain terminal **before** starting the team and again after; the drop in
  weekly quota % is the team's Antigravity cost
- Times come from the task-file Log lines and STATUS.md

Then come back to the setup assistant to score team vs baseline.
