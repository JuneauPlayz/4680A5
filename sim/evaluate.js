// Single-threaded evaluation of one content variant with the same bots, seeds and summaries as run.js.
import { createGame } from '../game/engine.js';
import { playRun, replay, findTurnCap } from './play.js';
import { summarize } from './report.js';

export function applyPatch(content, patch) {
  const c = structuredClone(content);
  Object.assign(c.economy, patch.economy);
  for (const [id, d] of Object.entries(patch.enemies ?? {})) {
    const enemy = c.enemies.find((e) => e.id === id);
    if (!enemy) throw new Error(`unknown enemy ${id}`);
    for (const m of enemy.team) for (const k of ['hp', 'atk']) m[k] = Math.max(1, m[k] + (d[k] ?? 0));
  }
  for (const [id, byThreshold] of Object.entries(patch.tags ?? {})) {
    const tag = c.tags.find((t) => t.id === id);
    if (!tag) throw new Error(`unknown tag ${id}`);
    for (const [threshold, d] of Object.entries(byThreshold)) {
      const bonus = tag.bonuses.find((b) => b.threshold === Number(threshold));
      for (const [k, v] of Object.entries(d)) bonus[k] = Math.max(0, (bonus[k] ?? 0) + v);
    }
  }
  return c;
}

export function evaluate(_loaded, content, first, last, targets, { bots = ['random', 'greedy', 'smart'], sellOnlyWhenFull = false } = {}) {
  const make = (c) => {
    const g = createGame(c);
    if (!sellOnlyWhenFull) return g;
    // what-if rule: filter the real engine's legal actions
    return { ...g, legalActions: (s) => g.legalActions(s).filter((x) => x.type !== 'sell' || s.team.length >= c.economy.teamSize) };
  };
  const fresh = () => { const c = structuredClone(content); return { game: make(c), content: c }; };
  const run = { ...fresh(), fresh };
  const turnCap = findTurnCap(content);
  const out = {};
  for (const bot of bots) {
    const attempts = bot === 'smart' ? targets.T6.attempts : 1;
    const primary = []; const retries = []; const replays = [];
    for (let seed = first; seed <= last; seed++) {
      for (let attempt = 1; attempt <= attempts; attempt++) {
        const rec = playRun(run, bot, seed, attempt, { turnCap });
        (attempt === 1 ? primary : retries).push(rec);
        if (attempt === 1 && seed < first + targets.T9.seeds) replays.push({ seed, ...replay(run, rec) });
        rec.finalState = null; rec.actionList = [];
        if (rec.result === 'win') break;
      }
    }
    out[bot] = summarize(bot, primary, retries, replays, { seeds: `${first}-${last}`, attempts, turnCap, capKnown: true });
  }
  return out;
}
