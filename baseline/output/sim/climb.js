// Balancing aid: hill-climbs economy numbers and the ten floor scales, scored against docs/TARGETS.md.
//   node sim/climb.js <start.json> [generations]     (start.json = a full content file)
// Writes the best content found to sim/results/climb-best.json; content.json is not touched.
import { readFileSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createGame } from '../game/engine.js';
import { BOT_NAMES } from './bots.js';
import { playRun } from './play.js';

const SEEDS = 1000; // the same seeds the targets are measured on

function evaluate(c) {
  const engine = createGame(c);
  const rate = {};
  const lost = {};
  const unit = {};
  let lostRuns = 0;
  let smartWins = 0;
  let unwinnable = 0;
  for (const bot of BOT_NAMES) {
    let wins = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = playRun(c, engine, bot, seed, 0, { verifyReplay: false });
      if (bot === 'smart' && r.result !== 'win' && ![1, 2, 3, 4].some((k) => playRun(c, engine, bot, seed, k, { verifyReplay: false }).result === 'win')) unwinnable++;
      if (r.result === 'win') {
        wins++;
        if (bot === 'smart') {
          smartWins++;
          for (const id of new Set(r.team)) unit[id] = (unit[id] ?? 0) + 1;
        }
      } else if (bot !== 'random') {
        lostRuns++;
        const e = r.battles.at(-1).enemy;
        lost[e] = (lost[e] ?? 0) + 1;
      }
    }
    rate[bot] = (100 * wins) / SEEDS;
  }
  const maxEnemy = (100 * Math.max(0, ...Object.values(lost))) / (lostRuns || 1);
  const maxUnit = (100 * Math.max(0, ...Object.values(unit))) / (smartWins || 1);
  const minUnit = (100 * Math.min(...c.units.map((u) => unit[u.id] ?? 0))) / (smartWins || 1);
  // Aim at the middle of each band, and keep a margin on the one-sided limits.
  const off = (x, mid, slack) => Math.max(0, Math.abs(x - mid) - slack);
  const winnable = 100 - (100 * unwinnable) / SEEDS;
  const score =
    off(rate.random, 9.5, 2.5) * 3 +
    off(rate.greedy, 40, 5) * 1.5 +
    off(rate.smart, 78, 4.5) * 1.5 +
    Math.max(0, 96.3 - winnable) * 2 +
    Math.max(0, 22 - (rate.smart - rate.greedy)) +
    Math.max(0, maxEnemy - 28) * 1.2 +
    Math.max(0, maxUnit - 60) +
    Math.max(0, 15 - minUnit) * 0.4;
  const r1 = (x) => Math.round(x * 10) / 10;
  return { score: r1(score), rate, winnable, maxEnemy: r1(maxEnemy), maxUnit: r1(maxUnit), minUnit: r1(minUnit) };
}

if (!isMainThread) {
  parentPort.on('message', (c) => parentPort.postMessage(evaluate(c)));
} else {
  let s = Number(process.argv[4] ?? 12345);
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const round = (x) => Math.round(x * 100) / 100;

  function mutate(c) {
    const m = structuredClone(c);
    const r = m.rules;
    const changes = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < changes; k++) {
      const what = rnd();
      const sign = rnd() < 0.5 ? -1 : 1;
      if (what < 0.62) {
        const i = Math.floor(rnd() * 10);
        m.floors[i].scale = round(clamp(m.floors[i].scale + sign * (0.03 + rnd() * 0.2), 0.15, 3));
      } else if (what < 0.68) {
        const d = sign * (0.03 + rnd() * 0.08);
        for (const f of m.floors) f.scale = round(clamp(f.scale * (1 + d), 0.15, 3));
      } else if (what < 0.72) r.income = clamp(r.income + sign, 3, 12);
      else if (what < 0.75) r.startGold = clamp(r.startGold + sign, 4, 12);
      else if (what < 0.77) r.startLives = clamp(r.startLives + sign, 3, 5);
      else if (what < 0.79) r.startUnits = clamp(r.startUnits + sign, 1, 3);
      else if (what < 0.81) r.shopSize = clamp(r.shopSize + sign, 4, 6);
      else if (what < 0.84) {
        const step = round(clamp(r.levelMult[1] - 1 + sign * 0.05, 0.25, 0.8));
        r.levelMult = [1, round(1 + step), round(1 + 2 * step)];
      } else if (what < 0.9) {
        const tier = m.tags[Math.floor(rnd() * 2)].tiers[Math.floor(rnd() * 2)];
        const keys = Object.keys(tier).filter((key) => !['count', 'scope', 'text'].includes(key));
        const key = keys[Math.floor(rnd() * keys.length)];
        tier[key] = key.endsWith('Pct') ? round(clamp(tier[key] + sign * 0.05, 0.05, 0.9)) : clamp(tier[key] + sign, 1, 6);
      } else {
        const u = m.units[Math.floor(rnd() * m.units.length)];
        if (rnd() < 0.5) u.hp = clamp(u.hp + sign * 2, 8, 60);
        else u.atk = clamp(u.atk + sign, 1, 16);
      }
    }
    // The climb should read as a climb: floors 1-9 never ease off by more than a little.
    for (let i = 1; i < 9; i++) m.floors[i].scale = Math.max(m.floors[i].scale, round(m.floors[i - 1].scale - 0.2));
    return m;
  }

  const size = availableParallelism();
  const workers = Array.from({ length: size }, () => new Worker(fileURLToPath(import.meta.url)));
  const ask = (w, c) =>
    new Promise((done) => {
      w.once('message', done);
      w.postMessage(c);
    });
  let best = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  let bestEval = await ask(workers[0], best);
  const generations = Number(process.argv[3] ?? 150);
  const started = Date.now();
  let g = 0;
  for (; g < generations && bestEval.score > 0 && Date.now() - started < 540_000; g++) {
    const children = workers.map(() => mutate(best));
    const evals = await Promise.all(workers.map((w, i) => ask(w, children[i])));
    evals.forEach((e, i) => {
      if (e.score <= bestEval.score) {
        best = children[i];
        bestEval = e;
      }
    });
    if (g % 20 === 0) console.log(g, JSON.stringify(bestEval));
  }
  console.log('final', g, JSON.stringify(bestEval));
  console.log(JSON.stringify(best.rules));
  console.log(best.floors.map((f) => f.scale).join(' '));
  writeFileSync(new URL('./results/climb-best.json', import.meta.url), JSON.stringify(best, null, 2));
  workers.forEach((w) => w.terminate());
}
