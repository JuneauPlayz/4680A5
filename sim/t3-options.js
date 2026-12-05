// Information for the pending T3 decision. In-memory copies of the current content; nothing is changed. node sim/t3-options.js
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame, playRun } from './play.js';
import { applyPatch } from './evaluate.js';
import { createGame } from '../game/engine.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const loaded = await loadGame(path.join(here, '..', 'game'));
const late = ['iron-phalanx', 'bramble-conclave', 'furnace-sovereign'];

const runs = async (r) => gunzipSync(await readFile(path.join(here, '..', 'results', r, 'runs', 'smart.jsonl.gz'))).toString().trim().split('\n').map((l) => JSON.parse(l));
const [one, two] = [await runs('round-1'), await runs('round-2')];
const same = two.filter((r, i) => r.seed === one[i].seed && JSON.stringify(r.actionList) === JSON.stringify(one[i].actionList)).length;
console.log(`smart runs with the same actions in round 1 and round 2: ${same} of ${two.length}\n`);

console.log('| Extra on floors 7-10, per member | Rule | random | greedy | smart (1 attempt) |\n|---|---|---|---|---|');
const copies = (n) => (a, s) => !(a.type === 'buy' && s.team.filter((t) => t.id === s.shop[a.slot]).length >= n);
for (const [rule, allow] of [['shipped', () => true], ['at most 2 copies (needs Boss)', copies(2)], ['at most 1 copy (needs Boss)', copies(1)]]) {
  for (const [h, a] of [[0, 0], [2, 1], [4, 1], [6, 2], [8, 3]]) {
    const content = applyPatch(loaded.content, { enemies: Object.fromEntries(late.map((id) => [id, { hp: h, atk: a }])) });
    const g = createGame(content);
    const run = { content, game: { ...g, legalActions: (s) => g.legalActions(s).filter((x) => allow(x, s)) } };
    const rate = (bot) => { let w = 0; for (let s = 1; s <= 1000; s++) w += playRun(run, bot, s, 1).result === 'win'; return `${(w / 10).toFixed(1)}%`; };
    console.log(`| +${h} hp +${a} atk | ${rule} | ${rate('random')} | ${rate('greedy')} | ${rate('smart')} |`);
  }
}
