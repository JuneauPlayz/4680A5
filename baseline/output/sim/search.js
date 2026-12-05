// Balancing aid: random search over a few global difficulty and economy numbers, scored against T1-T3.
//   node sim/search.js [iterations] [searchSeed]
import { readFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { createGame } from '../game/engine.js';
import { BOT_NAMES } from './bots.js';
import { playRun } from './play.js';

const SEEDS = 300;

export function apply(c, p) {
  c.rules.startLives = p.lives;
  c.rules.income = p.income;
  c.rules.startGold = p.startGold;
  Object.assign(c.rules, { teamSize: p.teamSize, shopSize: p.shopSize, startUnits: p.startUnits, sellRate: 1, sellsPerFight: 1 });
  c.rules.levelMult = [1, 1 + p.level, 1 + 2 * p.level];
  c.floors.forEach((f, i) => {
    const t = i / 8;
    f.scale = Math.round(100 * (i === 9 ? p.boss : p.first + (p.ninth - p.first) * t ** p.bend)) / 100;
  });
}

function evaluate(base, p) {
  const c = JSON.parse(base);
  apply(c, p);
  const engine = createGame(c);
  const rate = {};
  const lost = {};
  let n = 0;
  for (const bot of BOT_NAMES) {
    let wins = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = playRun(c, engine, bot, seed, 0, { verifyReplay: false });
      if (r.result === 'win') wins++;
      else if (bot !== 'random') {
        n++;
        const e = r.battles.at(-1).enemy;
        lost[e] = (lost[e] ?? 0) + 1;
      }
    }
    rate[bot] = (100 * wins) / SEEDS;
  }
  const maxShare = Math.max(0, ...Object.values(lost)) / (n || 1);
  const score =
    Math.abs(rate.random - 10) * 2 + Math.abs(rate.greedy - 40) + Math.abs(rate.smart - 74) + Math.max(0, maxShare * 100 - 30) * 0.5;
  return { p, rate, maxShare: Math.round(100 * maxShare), score };
}

if (!isMainThread) {
  parentPort.on('message', (p) => parentPort.postMessage(evaluate(workerData, p)));
} else if (process.argv[1]?.endsWith('search.js')) {
  const base = readFileSync(new URL('../game/content.json', import.meta.url), 'utf8');
  let s = Number(process.argv[3] ?? 7);
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const pick = (lo, hi, step) => Math.round((lo + Math.floor(rnd() * ((hi - lo) / step + 1)) * step) * 100) / 100;
  const total = Number(process.argv[2] ?? 400);
  const jobs = Array.from({ length: total }, () => ({
    lives: pick(3, 6, 1),
    income: pick(3, 10, 1),
    startGold: pick(5, 10, 1),
    teamSize: pick(4, 5, 1),
    shopSize: pick(4, 6, 1),
    startUnits: pick(1, 3, 1),
    level: pick(0.25, 0.7, 0.05),
    first: pick(0.15, 0.8, 0.05),
    ninth: pick(0.8, 2.4, 0.05),
    bend: pick(0.3, 1.6, 0.1),
    boss: pick(0.4, 2.0, 0.05),
  }));
  const results = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: availableParallelism() }, () => {
      const worker = new Worker(new URL(import.meta.url), { workerData: base });
      return new Promise((done) => {
        const give = () => (next < jobs.length ? worker.postMessage(jobs[next++]) : worker.terminate().then(done));
        worker.on('message', (r) => {
          results.push(r);
          give();
        });
        give();
      });
    }),
  );
  results.sort((a, b) => a.score - b.score);
  for (const r of results.slice(0, 8)) console.log(JSON.stringify(r));
}
