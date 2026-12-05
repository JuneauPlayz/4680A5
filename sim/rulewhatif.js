// What-if RULE changes, applied by wrapping the real engine (game/ is not edited). node sim/rulewhatif.js
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame, playRun } from './play.js';
import { applyPatch } from './evaluate.js';
import { createGame } from '../game/engine.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const loaded = await loadGame(path.join(here, '..', 'game'));
const latePlus = JSON.parse(await readFile(path.join(here, '..', 'results', 'round-1', 'whatif', 'late-plus.json'), 'utf8'));

const lateHard = { enemies: Object.fromEntries(Object.keys(latePlus.enemies).map((id) => [id, { hp: 6, atk: 2 }])) };

// legalActions filter: returns false to forbid an action
function wrap(content, allow) {
  const g = createGame(content);
  return { ...g, legalActions: (s) => g.legalActions(s).filter((a) => allow(a, s)) };
}
const rules = [
  ['shipped rules', () => true],
  ['cannot sell the last unit', (a, s) => !(a.type === 'sell' && s.team.length <= 1)],
  ['cannot sell below 3 units', (a, s) => !(a.type === 'sell' && s.team.length <= 3)],
  ['sell only when team is full', (a, s) => !(a.type === 'sell' && s.team.length < 5)],
  ['at most 2 copies of a unit', (a, s) => !(a.type === 'buy' && s.team.filter((t) => t.id === s.shop[a.slot]).length >= 2)],
  ['at most 1 copy of a unit', (a, s) => !(a.type === 'buy' && s.team.some((t) => t.id === s.shop[a.slot]))],
];
console.log('| Rule | Content | random | greedy | smart (1 attempt) |\n|---|---|---|---|---|');
for (const [name, allow] of rules) {
  for (const [label, patch] of [['shipped', {}], ['late-plus', latePlus], ['late +6 hp +2 atk', lateHard]]) {
    const content = applyPatch(loaded.content, patch);
    const run = { game: wrap(content, allow), content };
    const rate = (bot) => { let w = 0; for (let s = 1; s <= 1000; s++) w += playRun(run, bot, s, 1).result === 'win'; return `${(w / 10).toFixed(1)}%`; };
    console.log(`| ${name} | ${label} | ${rate('random')} | ${rate('greedy')} | ${rate('smart')} |`);
  }
}
