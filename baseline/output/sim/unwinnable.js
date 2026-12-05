// Balancing aid: how different are the smart bot's attempts, and where do hopeless seeds die?
import { readFileSync } from 'node:fs';
import { createGame } from '../game/engine.js';
import { playRun } from './play.js';

const c = JSON.parse(readFileSync(new URL('../game/content.json', import.meta.url), 'utf8'));
new Function('c', process.argv[2] ?? '')(c);
const engine = createGame(c);
const distinct = {};
const floors = {};
const bestTry = [];
let unwon = 0;
let first = 0;
for (let seed = 1; seed <= 1000; seed++) {
  const runs = [0, 1, 2, 3, 4].map((k) => playRun(c, engine, 'smart', seed, k, { verifyReplay: false }));
  const paths = new Set(runs.map((r) => r.team.join() + r.battles.length)).size;
  distinct[paths] = (distinct[paths] ?? 0) + 1;
  if (runs[0].result === 'win') first++;
  if (runs.every((r) => r.result === 'loss')) {
    unwon++;
    const f = Math.max(...runs.map((r) => r.floor));
    floors[f] = (floors[f] ?? 0) + 1;
    if (bestTry.length < 6) bestTry.push(`seed ${seed}: ${runs.map((r) => `f${r.floor}[${r.team.join(' ')}]`).join('\n      ')}`);
  }
}
console.log(`first-attempt win ${first / 10}%, winnable ${(1000 - unwon) / 10}%`);
console.log('distinct paths per seed:', distinct);
console.log('best floor reached on hopeless seeds:', floors);
console.log(bestTry.join('\n'));
