// One-lever experiments on in-memory content copies (game/ is not edited). node sim/ablate.js
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame } from './play.js';
import { evaluate, applyPatch } from './evaluate.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const targets = JSON.parse(await readFile(path.join(here, 'targets.json'), 'utf8'));
const loaded = await loadGame(path.join(here, '..', 'game'));
const all = (d) => Object.fromEntries(loaded.content.enemies.map((e) => [e.id, d]));
const some = (ids, d) => Object.fromEntries(ids.map((id) => [id, d]));
const late = ['iron-phalanx', 'bramble-conclave', 'furnace-sovereign'];
const noTags = Object.fromEntries(loaded.content.tags.map((t) => [t.id, { 2: { atk: -9, maxHp: -9, thorns: -9, shield: -9 }, 4: { atk: -9, maxHp: -9, thorns: -9, shield: -9, overclockAtk: -9 } }]));

const cases = [
  ['shipped content', {}],
  ['all synergy bonuses 0', { tags: noTags }],
  ['incomePerFloor 2, lossIncome 2', { economy: { incomePerFloor: 2, lossIncome: 2 } }],
  ['incomePerFloor 10', { economy: { incomePerFloor: 10 } }],
  ['startLives 6', { economy: { startLives: 6 } }],
  ['sellPenalty 0, minSellRefund 2', { economy: { sellPenalty: 0, minSellRefund: 2 } }],
  ['late enemies +4 hp', { enemies: some(late, { hp: 4 }) }],
  ['late enemies +4 hp +1 atk', { enemies: some(late, { hp: 4, atk: 1 }) }],
  ['late enemies +6 hp +2 atk', { enemies: some(late, { hp: 6, atk: 2 }) }],
  ['late enemies +9 hp +3 atk', { enemies: some(late, { hp: 9, atk: 3 }) }],
  ['all enemies -1 atk -1 hp', { enemies: all({ hp: -1, atk: -1 }) }],
  ['all enemies -3 atk -3 hp', { enemies: all({ hp: -3, atk: -3 }) }],
];
console.log('| Change (one at a time) | random | greedy | smart (1 attempt) |\n|---|---|---|---|');
for (const [name, patch] of cases) {
  const s = evaluate(loaded, applyPatch(loaded.content, patch), 1, 1000, { ...targets, T6: { attempts: 1 }, T9: { seeds: 0 } });
  console.log(`| ${name} | ${s.random.winRate.toFixed(1)}% | ${s.greedy.winRate.toFixed(1)}% | ${s.smart.winRate.toFixed(1)}% |`);
}
