#!/usr/bin/env node
// Measures a candidate balance patch without editing game/: node sim/whatif.js --patch file.json [--sell-only-when-full] [--seeds 1-1000] [--out dir]
// Patch: { "economy": { absolute values }, "enemies": { "<enemy id>": { "hp": +n, "atk": +n } },
//          "tags": { "<tag id>": { "<threshold>": { "atk": -n } } } }  (enemy deltas apply to every member)
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { loadGame } from './play.js';
import { evaluate, applyPatch } from './evaluate.js';
import { markdown } from './report.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const { values: a } = parseArgs({ options: { game: { type: 'string', default: path.join(here, '..', 'game') }, patch: { type: 'string' }, seeds: { type: 'string', default: '1-1000' }, 'sell-only-when-full': { type: 'boolean' }, out: { type: 'string' } } });
const loaded = await loadGame(a.game);
const patch = a.patch ? JSON.parse(await readFile(a.patch, 'utf8')) : {};
const [first, last] = a.seeds.split('-').map(Number);
const targets = JSON.parse(await readFile(path.join(here, 'targets.json'), 'utf8'));
const started = Date.now();
const summaries = evaluate(loaded, applyPatch(loaded.content, patch), first, last, targets, { sellOnlyWhenFull: a['sell-only-when-full'] });
const text = markdown(summaries, targets, { gameDir: `game + patch ${a.patch ?? '(none)'} (WHAT-IF, not the shipped game)`, stub: false, seeds: a.seeds, fullRange: a.seeds === '1-1000', runtime: ((Date.now() - started) / 1000).toFixed(1), command: `node sim/whatif.js ${process.argv.slice(2).join(' ')}` });
console.log(text.split('\n## random')[0]);
if (a.out) { await mkdir(a.out, { recursive: true }); await writeFile(path.join(a.out, 'report.md'), text); }
