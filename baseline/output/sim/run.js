// Simulator: three bots over a seed range using worker threads, measured against docs/TARGETS.md.
//   node sim/run.js [--seeds 1000] [--from 1] [--label name] [--content path] [--out dir] [--no-save]
import { Worker } from 'node:worker_threads';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { createGame } from '../game/engine.js';
import { BOT_NAMES } from './bots.js';
import { playRun } from './play.js';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);

const SEEDS = Number(option('seeds', 1000));
const ATTEMPTS = 5;
const WATCHDOG_MS = 60_000;
const contentPath = resolve(option('content', join(here, '../game/content.json')));
const contentText = readFileSync(contentPath, 'utf8');
const content = JSON.parse(contentText);

function runPool(jobs) {
  const size = Math.min(availableParallelism(), jobs.length);
  return new Promise((done) => {
    const results = new Array(jobs.length);
    let nextJob = 0;
    let finished = 0;
    if (!jobs.length) return done(results);
    const workers = new Set();
    const spawn = () => {
      const worker = new Worker(new URL('./worker.js', import.meta.url), { workerData: { content } });
      workers.add(worker);
      let current = -1;
      let timer = null;
      let retired = false;
      const settle = (record) => {
        clearTimeout(timer);
        results[current] = record;
        current = -1;
        if (++finished === jobs.length) {
          for (const w of workers) w.postMessage(null);
          done(results);
        }
      };
      const give = () => {
        if (nextJob >= jobs.length) return;
        current = nextJob++;
        timer = setTimeout(() => fail({ nonTerminating: true, crash: null }), WATCHDOG_MS);
        worker.postMessage(jobs[current]);
      };
      const fail = (problem) => {
        if (retired || current < 0) return;
        retired = true;
        workers.delete(worker);
        worker.terminate();
        const more = nextJob < jobs.length;
        settle({ ...jobs[current], result: null, battles: [], team: [], actions: 0, replayOk: false, ...problem });
        if (more) spawn();
      };
      worker.on('message', (record) => {
        settle(record);
        give();
      });
      worker.on('error', (error) => fail({ crash: String(error.stack ?? error), nonTerminating: false }));
      give();
    };
    for (let i = 0; i < size; i++) spawn();
  });
}

const pct = (n, d) => (d ? (100 * n) / d : 0);
const fmt = (x) => `${x.toFixed(1)}%`;
const count = (list, key) => list.reduce((m, x) => m.set(key(x), (m.get(key(x)) ?? 0) + 1), new Map());

const started = Date.now();
const FROM = Number(option('from', 1)); // the targets use 1; other ranges are hold-out checks
const seeds = Array.from({ length: SEEDS }, (_, i) => FROM + i);
const main = await runPool(BOT_NAMES.flatMap((bot) => seeds.map((seed) => ({ bot, seed, attempt: 0, verifyReplay: true }))));

// T6: extra attempts only for seeds the smart bot has not yet won.
const retries = [];
let unwon = main.filter((r) => r.bot === 'smart' && r.result !== 'win').map((r) => r.seed);
const winnableByAttempt = [SEEDS - unwon.length];
for (let attempt = 1; attempt < ATTEMPTS; attempt++) {
  const records = await runPool(unwon.map((seed) => ({ bot: 'smart', seed, attempt, verifyReplay: false })));
  retries.push(...records);
  unwon = records.filter((r) => r.result !== 'win').map((r) => r.seed);
  winnableByAttempt.push(SEEDS - unwon.length);
}

// T9 across threads: the main thread must reproduce what the workers produced.
const engine = createGame(content);
const crossSample = main.filter((r) => (r.seed - FROM) % 20 === 0);
const crossOk = crossSample.filter((r) => {
  const again = playRun(content, engine, r.bot, r.seed, r.attempt, { verifyReplay: false });
  return again.finalState && createHash('sha256').update(again.finalState).digest('hex') === r.hash;
}).length;

const everything = [...main, ...retries];
const bots = {};
for (const bot of BOT_NAMES) {
  const runs = main.filter((r) => r.bot === bot);
  const battles = runs.flatMap((r) => r.battles);
  bots[bot] = {
    runs: runs.length,
    wins: runs.filter((r) => r.result === 'win').length,
    winRate: pct(runs.filter((r) => r.result === 'win').length, runs.length),
    avgActions: runs.reduce((s, r) => s + r.actions, 0) / runs.length,
    battles: battles.length,
    cappedBattles: battles.filter((b) => b.capped).length,
    avgTurns: battles.reduce((s, b) => s + b.turns, 0) / (battles.length || 1),
    lossFloors: Object.fromEntries([...count(runs.filter((r) => r.result === 'loss'), (r) => r.floor)].sort((a, b) => a[0] - b[0])),
  };
}

const rated = main.filter((r) => r.bot !== 'random');
const lostRuns = rated.filter((r) => r.result === 'loss');
const runEnders = count(lostRuns, (r) => r.battles.at(-1).enemy);
const lostBattles = rated.flatMap((r) => r.battles).filter((b) => b.result === 'loss');
const allLosses = count(lostBattles, (b) => b.enemy);
const enemyShare = content.enemies.map((e) => ({
  id: e.id,
  name: e.name,
  runLosses: runEnders.get(e.id) ?? 0,
  runShare: pct(runEnders.get(e.id) ?? 0, lostRuns.length),
  battleShare: pct(allLosses.get(e.id) ?? 0, lostBattles.length),
}));

const smartWins = main.filter((r) => r.bot === 'smart' && r.result === 'win');
const unitShare = content.units.map((u) => ({ id: u.id, name: u.name, tag: u.tag, share: pct(smartWins.filter((r) => r.team.includes(u.id)).length, smartWins.length) }));
const tagWins = Object.fromEntries(
  count(smartWins, (r) => {
    const n = content.tags.map((t) => [t.id, new Set(r.team.filter((id) => content.units.find((u) => u.id === id).tag === t.id)).size]);
    return n.sort((a, b) => b[1] - a[1])[0][0];
  }),
);

const crashes = everything.filter((r) => r.crash);
const stuck = everything.filter((r) => r.nonTerminating);
const replayMismatch = main.filter((r) => r.replayOk !== true).length;
const winnability = pct(winnableByAttempt.at(-1), SEEDS);
const maxEnemy = enemyShare.reduce((a, b) => (b.runShare > a.runShare ? b : a));
const maxUnit = unitShare.reduce((a, b) => (b.share > a.share ? b : a));
const [r, g, s] = [bots.random.winRate, bots.greedy.winRate, bots.smart.winRate];
const within = (x, lo, hi) => x >= lo && x <= hi;

const targets = [
  ['T1', 'random win rate 5-15%', fmt(r), within(r, 5, 15)],
  ['T2', 'greedy win rate 30-50%', fmt(g), within(g, 30, 50)],
  ['T3', 'smart win rate 60-85%', fmt(s), within(s, 60, 85)],
  ['T4', 'each tier ≥ 15 points above', `greedy-random ${(g - r).toFixed(1)}, smart-greedy ${(s - g).toFixed(1)}`, g - r >= 15 && s - g >= 15],
  ['T5', '0 crashes, 0 non-terminating', `${crashes.length} crashes, ${stuck.length} non-terminating (${everything.length} runs incl. T6 retries)`, !crashes.length && !stuck.length],
  ['T6', 'winnability ≥ 95%', fmt(winnability), winnability >= 95],
  ['T7', 'max enemy share of lost runs ≤ 35%', `${maxEnemy.name} ${fmt(maxEnemy.runShare)}`, maxEnemy.runShare <= 35],
  ['T8', 'max unit share of smart wins ≤ 70%', `${maxUnit.name} ${fmt(maxUnit.share)}`, maxUnit.share <= 70],
  ['T9', 'replay gives identical final state', `${main.length - replayMismatch}/${main.length} replays, ${crossOk}/${crossSample.length} cross-thread`, replayMismatch === 0 && crossOk === crossSample.length],
].map(([id, target, measured, pass]) => ({ id, target, measured, pass }));

const summary = {
  label: option('label', 'unlabelled'),
  seeds: `${FROM}-${FROM + SEEDS - 1}`,
  contentSha: createHash('sha256').update(contentText).digest('hex').slice(0, 12),
  engineSha: createHash('sha256').update(readFileSync(join(here, '../game/engine.js'))).digest('hex').slice(0, 12),
  seconds: (Date.now() - started) / 1000,
  bots,
  winnableByAttempt,
  unwonSeeds: unwon,
  enemyShare,
  unitShare,
  smartWinsByMainTag: tagWins,
  crashes: crashes.slice(0, 5),
  targets,
};

console.log(`\n${summary.label} · seeds ${summary.seeds} · content ${summary.contentSha} · ${summary.seconds.toFixed(1)} s`);
for (const [name, b] of Object.entries(bots)) {
  console.log(`  ${name.padEnd(7)} win ${fmt(b.winRate).padStart(6)}  battles ${b.battles}  capped ${b.cappedBattles}  avg rounds ${b.avgTurns.toFixed(1)}  avg actions ${b.avgActions.toFixed(1)}  lost on floor ${JSON.stringify(b.lossFloors)}`);
}
console.log(`  winnable after attempts 1..5: ${winnableByAttempt.join(', ')}`);
console.log('  enemy share (lost runs / lost battles):');
for (const e of enemyShare) console.log(`    ${e.name.padEnd(20)} ${fmt(e.runShare).padStart(6)} ${fmt(e.battleShare).padStart(6)}`);
console.log(`  unit share in smart wins: ${unitShare.map((u) => `${u.id} ${u.share.toFixed(0)}`).join(', ')}`);
console.log(`  smart wins by main tag: ${JSON.stringify(tagWins)}`);
for (const t of targets) console.log(`  ${t.pass ? 'PASS' : 'FAIL'} ${t.id} ${t.target}: ${t.measured}`);
if (crashes.length) console.log(crashes[0].crash);

if (!args.includes('--no-save')) {
  const out = resolve(option('out', join(here, 'results')));
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'latest.json'), JSON.stringify(summary, null, 2));
  writeFileSync(join(out, `${summary.label}.json`), JSON.stringify(summary, null, 2));
  writeFileSync(join(out, `${summary.label}.content.json`), contentText);
  appendFileSync(
    join(out, 'history.jsonl'),
    `${JSON.stringify({ label: summary.label, contentSha: summary.contentSha, engineSha: summary.engineSha, random: r, greedy: g, smart: s, winnability, maxEnemy: maxEnemy.runShare, maxUnit: maxUnit.share, passed: targets.filter((t) => t.pass).length })}\n`,
  );
}
