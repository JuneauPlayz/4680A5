#!/usr/bin/env node
// Static and contract cross-checks (role checklist). node sim/check.js --game game [--art]
import { readFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, isDeepStrictEqual } from 'node:util';
import { loadGame, findTurnCap } from './play.js';
import { createRng } from './rng.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const { values: a } = parseArgs({ options: { game: { type: 'string', default: path.join(here, '..', 'game') } } });
const dir = path.resolve(a.game);
let failed = 0;
const check = (name, ok, note = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note ? `  (${note})` : ''}`); };
const read = async (f) => (existsSync(path.join(dir, f)) ? readFile(path.join(dir, f), 'utf8') : null);

const { game, content: c } = await loadGame(dir).catch((e) => { console.log(`FAIL  load engine + content  (${e.message})`); process.exit(1); });

// content
check('12 units', c.units?.length === 12, `${c.units?.length}`);
check('2 tags', c.tags?.length === 2, `${c.tags?.length}`);
check('6 enemies + 1 boss', c.enemies?.filter((e) => !e.boss).length === 6 && c.enemies?.filter((e) => e.boss).length === 1);
check('10 floors', c.floors?.length === 10, `${c.floors?.length}`);
const ids = [...c.units, ...c.tags, ...c.enemies].map((x) => x.id);
check('ids unique', new Set(ids).size === ids.length);
const tagIds = new Set(c.tags.map((t) => t.id));
check('unit tags valid', c.units.every((u) => u.tag === null || tagIds.has(u.tag)));
const enemyIds = new Set(c.enemies.map((e) => e.id));
const floorEnemy = (f) => (typeof f === 'string' ? f : f.enemy ?? f.enemyId ?? f.id);
check('floor enemies exist', c.floors.every((f) => enemyIds.has(floorEnemy(f))));
check('floor 10 is the boss', c.enemies.find((e) => e.id === floorEnemy(c.floors[9] ?? ''))?.boss === true);
const members = new Map();
for (const m of c.enemies.flatMap((e) => e.team ?? [])) members.set(m.id, (members.get(m.id) ?? new Set()).add(JSON.stringify([m.name, m.hp, m.atk, m.ability?.trigger, m.ability?.effect, m.ability?.value])));
const mixed = [...members].filter(([, v]) => v.size > 1).map(([id]) => id);
check('each enemy member id has one definition', mixed.length === 0, mixed.join(', '));
const stale = [...c.units, ...c.enemies.flatMap((e) => e.team ?? [])].filter((u) => u.ability && !new RegExp(`\\b${u.ability.value}\\b`).test(u.ability.text) && u.ability.effect !== 'x').map((u) => u.id);
check('ability text states the ability value', stale.length === 0, [...new Set(stale)].join(', '));
check('turn cap found in content', findTurnCap(c) !== null, 'if FAIL, confirm it in rules.md');

// engine
check('contract functions', ['newRun', 'legalActions', 'step', 'isOver'].every((k) => typeof game[k] === 'function'));
const src = await read('engine.js');
const banned = src.match(/Math\.random|\bDate\b|\bperformance\b|\bdocument\b|\bwindow\b/g);
check('no Math.random / Date / DOM in engine.js (grep)', !banned, banned ? [...new Set(banned)].join(', ') : '');
const rng = createRng(1);
let mutated = null; let notJson = null; let illegal = null; let n = 0;
try {
  for (let seed = 1; n < 20 && seed <= 100; seed++) {
    let s = game.newRun(seed);
    for (let i = 0; i < 5 && n < 20 && game.isOver(s) === null; i++, n++) {
      const before = structuredClone(s);
      const next = game.step(s, rng.pick(game.legalActions(s)));
      if (!isDeepStrictEqual(before, s)) mutated ??= seed;
      if (!isDeepStrictEqual(JSON.parse(JSON.stringify(next)), next)) notJson ??= seed;
      try { game.step(next, { type: 'buy', slot: 999 }); illegal ??= seed; } catch { /* expected */ }
      s = next;
    }
  }
  check('step does not mutate its input (20 states)', mutated === null, mutated === null ? `${n} states` : `seed ${mutated}`);
  check('state is plain JSON', notJson === null, notJson === null ? '' : `seed ${notJson}`);
  check('step throws on an illegal action', illegal === null, illegal === null ? '' : `seed ${illegal}`);
} catch (e) { check('engine runs 20 steps', false, e.message); }

// UI
const ui = `${(await read('index.html')) ?? ''}\n${(await read('ui.js')) ?? ''}`;
for (const id of ['shop-slot', 'team-slot', 'reroll', 'fight', 'new-run', 'gold', 'floor', 'result']) {
  check(`data-testid ${id} in index.html/ui.js (grep)`, new RegExp(`["'\`]${id}["'\`]`).test(ui));
}

// art
// naming agreed in the task files: assets/<unit|enemy|tag>-<id>.svg
const wanted = [['unit', c.units], ['enemy', c.enemies], ['tag', c.tags]].flatMap(([kind, list]) => list.map((x) => `${kind}-${x.id}`));
const stylePath = path.join(here, '..', 'out', 'art', 'style.md');
const palette = existsSync(stylePath) ? new Set((await readFile(stylePath, 'utf8')).match(/#[0-9a-f]{6}/gi)?.map((x) => x.toUpperCase())) : null;
const present = existsSync(path.join(dir, 'assets')) ? (await readdir(path.join(dir, 'assets'))).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)) : [];
for (const name of [...new Set([...wanted, ...present])]) {
  const svg = await read(`assets/${name}.svg`);
  if (svg === null) { check(`svg ${name}`, false, `assets/${name}.svg missing`); continue; }
  const problems = [];
  const xml = spawnSync('xmllint', ['--noout', path.join(dir, 'assets', `${name}.svg`)]);
  if (xml.status !== 0) problems.push(xml.error ? 'xmllint unavailable' : 'invalid XML');
  const off = [...new Set(svg.match(/#[0-9a-f]{3,8}\b/gi) ?? [])].filter((x) => palette && !palette.has(x.toUpperCase()));
  if (off.length) problems.push(`off palette: ${off.join(' ')}`);
  if (/(fill|stroke|stop-color)\s*[=:]\s*["']?(?!#|none|url\(#|currentColor)[a-z]/i.test(svg)) problems.push('named or functional colour');
  if (/<(text|image)\b|@font-face/.test(svg)) problems.push('text/image/font');
  // style.md: outline 3 (enemies) or 2.5 (everything else); details 1.5-2
  const outline = name.startsWith('enemy-') ? 3 : 2.5;
  const widths = [...svg.matchAll(/stroke-width\s*[=:]\s*["']?\s*([\d.]+)/g)].map((x) => Number(x[1]));
  const wrong = [...new Set(widths.filter((w) => w !== outline && !(w >= 1.5 && w <= 2)))];
  if (wrong.length) problems.push(`stroke width ${wrong.join(', ')}`);
  if (!/<title>/.test(svg) || !/role="img"/.test(svg) || !/aria-label=/.test(svg)) problems.push('title/role/aria-label');
  if (Buffer.byteLength(svg) > 4096) problems.push('> 4 KB');
  if (!/viewBox="0 0 64 64"/.test(svg)) problems.push('viewBox');
  if (/(href|src)\s*=\s*["'](?!#)|url\(\s*["']?(?!#)|@import/.test(svg)) problems.push('external ref');
  check(`svg ${name}`, problems.length === 0, problems.join(', '));
}
console.log('Not automated: look at the icons, original names, targets.md thresholds.');
process.exit(failed ? 1 : 0);
