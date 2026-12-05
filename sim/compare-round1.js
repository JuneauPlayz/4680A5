// Comparability proof and attribution. node sim/compare-round1.js
// 1. Today's engine and bots on the rebuilt round-1 content must reproduce every round-1 run.
// 2. Then each round-2 change is switched on alone, and all-but-one, on the same seeds.
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame, playRun } from './play.js';
import { evaluate } from './evaluate.js';
import { targetRows } from './report.js';
import { round1Content } from './round1-content.js';
import { createGame } from '../game/engine.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const targets = JSON.parse(await readFile(path.join(here, 'targets.json'), 'utf8'));
const now = (await loadGame(path.join(here, '..', 'game'))).content;
const old = round1Content(now);

console.log('## Reproduction of round 1 (current engine + bots, rebuilt round-1 content)');
for (const bot of ['random', 'greedy', 'smart']) {
  const saved = gunzipSync(await readFile(path.join(here, '..', 'results', 'round-1', 'runs', `${bot}.jsonl.gz`))).toString().trim().split('\n').map((l) => JSON.parse(l));
  let same = 0;
  for (const r of saved) {
    const rec = playRun({ game: createGame(old), content: old }, bot, r.seed, r.attempt, { turnCap: old.battle.turnCap });
    if (rec.result === r.result && rec.floor === r.floor && JSON.stringify(rec.actionList) === JSON.stringify(r.actionList) && JSON.stringify(rec.team) === JSON.stringify(r.team)) same++;
  }
  console.log(`- ${bot}: ${same} of ${saved.length} runs identical (result, floor, actions, final team)`);
}

const part = {
  'sell only when full': (c, from) => { if (from.economy.sellOnlyWhenFull) c.economy.sellOnlyWhenFull = true; else delete c.economy.sellOnlyWhenFull; },
  'startLives': (c, from) => { c.economy.startLives = from.economy.startLives; },
  'enemy teams': (c, from) => { c.enemies = structuredClone(from.enemies); },
  'boiler-knight shield': (c, from) => { c.units = structuredClone(from.units); },
};
const build = (base, from, names) => { const c = structuredClone(base); for (const n of names) part[n](c, from); return c; };
const names = Object.keys(part);
const cases = [['round 1', old], ...names.map((n) => [`round 1 + only ${n}`, build(old, now, [n])]), ...names.map((n) => [`round 2 without ${n}`, build(now, old, [n])]), ['round 2', now]];
console.log('\n## Attribution (seeds 1-1000)\n| Content | random | greedy | smart (1 attempt) | greedy+smart worst enemy |\n|---|---|---|---|---|');
for (const [name, content] of cases) {
  const s = evaluate(null, content, 1, 1000, { ...targets, T6: { attempts: 1 }, T9: { seeds: 0 } });
  console.log(`| ${name} | ${s.random.winRate.toFixed(1)}% | ${s.greedy.winRate.toFixed(1)}% | ${s.smart.winRate.toFixed(1)}% | ${targetRows(s, targets).rows[6].measured} |`);
}
