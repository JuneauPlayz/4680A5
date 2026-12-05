#!/usr/bin/env node
// CLI. See sim/README.md.
import { Worker } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { BOTS, loadGame, playRun, replay, findTurnCap } from './play.js';
import { summarize, markdown, targetRows } from './report.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const { values: a } = parseArgs({
  options: {
    game: { type: 'string', default: path.join(here, '..', 'game') },
    bot: { type: 'string', default: 'all' },
    seeds: { type: 'string', default: '1-1000' },
    attempts: { type: 'string' },
    out: { type: 'string', default: path.join(here, '..', 'results', 'latest') },
    replay: { type: 'string' },
    attempt: { type: 'string', default: '1' },
    'turn-cap': { type: 'string' },
    timeout: { type: 'string', default: '30' },
    workers: { type: 'string' },
  },
});
const die = (msg) => { console.error(msg); process.exit(2); };
const bots = a.bot === 'all' ? Object.keys(BOTS) : [a.bot];
if (bots.some((b) => !BOTS[b])) die(`unknown bot ${a.bot} (random | greedy | smart | all)`);
const gameDir = path.resolve(a.game);
const loaded = await loadGame(gameDir).catch((e) => die(`cannot load game: ${e.message}`));
const turnCap = findTurnCap(loaded.content, Number(a['turn-cap']) || null);

if (a.replay !== undefined) {
  if (bots.length !== 1) die('--replay needs --bot random|greedy|smart');
  const seed = Number(a.replay);
  let n = 0;
  const rec = playRun(loaded, bots[0], seed, Number(a.attempt), {
    turnCap,
    onStep: (action, s) => {
      const b = action.type === 'fight' ? ` | vs ${s.lastBattle.enemy}: ${s.lastBattle.result} in ${s.lastBattle.turns} turns` : '';
      console.log(`${String(++n).padStart(4)} ${JSON.stringify(action)} -> floor ${s.floor} gold ${s.gold} team [${s.team.map((t) => t.id)}] shop [${s.shop}]${b}`);
    },
  });
  console.log(`\nseed ${seed} bot ${rec.bot} attempt ${rec.attempt}: ${rec.result}, floor ${rec.floor}, ${rec.actions} actions${rec.lossEnemy ? `, lost to ${rec.lossEnemy}` : ''}`);
  if (rec.error) console.log(`error: ${rec.error}`);
  const r = replay(loaded, rec);
  console.log(`replay of recorded actions gives identical final state: ${r.same ? 'yes' : 'NO'}`);
  process.exit(r.same && rec.result !== 'crash' && rec.result !== 'softlock' ? 0 : 1);
}

const m = /^(\d+)(?:-(\d+))?$/.exec(a.seeds) ?? die('--seeds must be N or A-B');
const first = Number(m[1]);
const last = Number(m[2] ?? m[1]);
if (last < first) die('--seeds range is empty');
const seeds = Array.from({ length: last - first + 1 }, (_, i) => first + i);
const targets = JSON.parse(await readFile(path.join(here, 'targets.json'), 'utf8'));
const replayUpTo = seeds[Math.min(targets.T9.seeds, seeds.length) - 1];
const nWorkers = Number(a.workers) || Math.max(1, availableParallelism() - 1);
const timeoutMs = Number(a.timeout) * 1000;

// Runs one slice in a worker. If the engine hangs inside a call, the worker is killed,
// the run is recorded as a softlock and the rest of the slice continues in a new worker.
function runSlice(bot, attempts, slice, records) {
  return new Promise((resolve, reject) => {
    if (!slice.length) return resolve();
    const w = new Worker(new URL('./worker.js', import.meta.url), { workerData: { gameDir, bot, seeds: slice, attempts, turnCap, keepUpTo: replayUpTo } });
    let current = null;
    let timer;
    let finished = false;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        finished = true;
        await w.terminate();
        if (!current) return reject(new Error('worker did not start in time'));
        const { seed, attempt } = current;
        records.push({ seed, bot, attempt, result: 'softlock', floor: 0, actions: null, lossEnemy: null, team: [], battles: 0, cappedBattles: 0, battlesLost: {}, error: `hung for ${a.timeout}s`, actionList: [] });
        const i = slice.findIndex((s) => s.seed === seed);
        const rest = slice.slice(i + 1);
        if (attempt < attempts) rest.unshift({ seed, from: attempt + 1 });
        runSlice(bot, attempts, rest, records).then(resolve, reject);
      }, timeoutMs);
    };
    arm();
    w.on('message', (msg) => {
      arm();
      if (msg.type === 'start') current = msg;
      else if (msg.type === 'run') records.push(msg.rec);
      else { finished = true; clearTimeout(timer); w.terminate().then(resolve); }
    });
    w.on('error', (e) => { clearTimeout(timer); reject(e); });
    w.on('exit', (code) => { if (!finished) { clearTimeout(timer); reject(new Error(`worker exited early (${code})`)); } });
  });
}

const outDir = path.resolve(a.out);
const detailDir = path.join(here, 'out', path.basename(outDir));
await mkdir(outDir, { recursive: true });
await mkdir(detailDir, { recursive: true });
const started = Date.now();

for (const bot of bots) {
  const attempts = bot === 'smart' ? Number(a.attempts ?? targets.T6.attempts) : 1;
  const records = [];
  const slices = Array.from({ length: nWorkers }, (_, w) => seeds.filter((_, i) => i % nWorkers === w).map((seed) => ({ seed, from: 1 })));
  await Promise.all(slices.map((s) => runSlice(bot, attempts, s, records)));
  records.sort((x, y) => x.seed - y.seed || x.attempt - y.attempt);
  const primary = records.filter((r) => r.attempt === 1);
  const retries = records.filter((r) => r.attempt > 1);
  const replays = primary.filter((r) => r.seed <= replayUpTo && r.finalState).map((r) => ({ seed: r.seed, ...replay(loaded, r) }));
  const summary = summarize(bot, primary, retries, replays, { seeds: a.seeds, attempts, turnCap, capKnown: turnCap !== null || primary.some((r) => r.cappedBattles > 0) });
  await writeFile(path.join(outDir, `${bot}.json`), JSON.stringify(summary, null, 2) + '\n');
  await writeFile(path.join(detailDir, `${bot}.jsonl`), records.map(({ finalState, ...r }) => JSON.stringify(r)).join('\n') + '\n');
  console.log(`${bot}: ${summary.winRate.toFixed(1)}% wins, ${summary.crashes} crashes, ${summary.softlocks} softlocks`);
}

// Combine with other bots' summaries already in the out dir (same seeds and game only).
const all = {};
for (const bot of Object.keys(BOTS)) {
  const file = path.join(outDir, `${bot}.json`);
  if (!existsSync(file)) continue;
  const s = JSON.parse(await readFile(file, 'utf8'));
  if (s.seeds === a.seeds) all[bot] = s;
}
const stub = gameDir.startsWith(path.join(here, 'stub'));
const meta = {
  gameDir: path.relative(path.join(here, '..'), gameDir) || '.', stub, seeds: a.seeds, fullRange: a.seeds === '1-1000',
  runtime: ((Date.now() - started) / 1000).toFixed(1), command: `node sim/run.js ${process.argv.slice(2).join(' ')}`,
};
await writeFile(path.join(outDir, 'report.md'), markdown(all, targets, meta));
await writeFile(path.join(outDir, 'targets-result.json'), JSON.stringify({ ...meta, ...targetRows(all, targets) }, null, 2) + '\n');
console.table(targetRows(all, targets).rows.map(({ id, threshold, measured, result }) => ({ id, threshold, measured, result })));
if (stub) console.log('STUB ENGINE: these numbers are not valid for a review.');
if (turnCap === null) console.log('Turn cap not found in content.json; pass --turn-cap N (see rules.md).');
console.log(`report: ${path.join(outDir, 'report.md')}  per-run detail: ${detailDir}`);
