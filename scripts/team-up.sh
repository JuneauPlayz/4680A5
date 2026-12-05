#!/usr/bin/env bash
# Starts the agent team inside the current Herdr tab:
#
#   +-------------------+-----------+-----------+
#   |                   | designer  |  artist   |   <- Antigravity CLI (agy)
#   |  producer (you    |-----------+-----------+
#   |  talk only here)  | programmer| playtester|   <- Claude Code
#   +-------------------+-----------+-----------+
#
# Run it from a Herdr pane at the repo root:  bash scripts/team-up.sh
# The workers start idle; the producer dispatches them with `herdr agent prompt`.
set -uo pipefail

if [ "${HERDR_ENV:-}" != 1 ]; then
  echo "Run this inside a Herdr pane: cd to the repo, run 'herdr', then 'bash scripts/team-up.sh'." >&2
  exit 1
fi
cd "$(dirname "$0")/.." || exit 1
ROOT="$PWD"
MODEL="${CLAUDE_MODEL:-sonnet}"   # same model as the baseline run

split() { # split <pane> <direction> -> prints new pane id
  herdr pane split "$1" --direction "$2" --cwd "$ROOT" --no-focus | jq -r '.result.pane.pane_id'
}

ME="$HERDR_PANE_ID"
TOP=$(split "$ME" right)          # right half
BOTTOM=$(split "$TOP" down)       # right half, bottom row
TOP_R=$(split "$TOP" right)
BOTTOM_R=$(split "$BOTTOM" right)
sleep 2                           # let the new shells reach their prompt

herdr pane rename "$ME"       producer   >/dev/null
herdr pane rename "$TOP"      designer   >/dev/null
herdr pane rename "$TOP_R"    artist     >/dev/null
herdr pane rename "$BOTTOM"   programmer >/dev/null
herdr pane rename "$BOTTOM_R" playtester >/dev/null

start() { # start <name> <kind> <pane> [native args...]
  local name=$1 kind=$2 pane=$3; shift 3
  if herdr agent start "$name" --kind "$kind" --pane "$pane" --timeout 60000 -- "$@" >/dev/null; then
    echo "started $name ($kind)"
  else
    echo "!! $name did not report ready. Look at its pane (a trust/sign-in prompt?) and answer it there."
  fi
}

# Antigravity CLI: auto-accept file edits; shell commands still ask in the pane.
start designer   agy    "$TOP"      --mode accept-edits
start artist     agy    "$TOP_R"    --mode accept-edits
# Claude: auto-accept edits; only node/npm/npx run without asking.
start programmer claude "$BOTTOM"   --model "$MODEL" --permission-mode acceptEdits \
  --allowedTools "Bash(node:*)"
start playtester claude "$BOTTOM_R" --model "$MODEL" --permission-mode acceptEdits \
  --allowedTools "Bash(node:*)" "Bash(npm:*)" "Bash(npx:*)" "Bash(mkdir:*)"

herdr agent list

echo
echo "Starting the producer in this pane. Give it your request there."
# The prompt goes first: --allowedTools takes a list and would swallow a trailing argument.
exec claude "You are the producer. Read roles/producer.md now, then wait for the boss's request." \
  --model "$MODEL" --permission-mode acceptEdits --allowedTools "Bash(herdr:*)"
