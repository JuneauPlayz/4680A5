// Rebuilds the round-1 content.json (it was never committed) from the current one by reversing every change
// found in round 2. The rebuild is proven by compare-round1.js: it must reproduce round 1 run for run.
import { writeFile } from 'node:fs/promises';

export function round1Content(now) {
  const c = structuredClone(now);
  c.economy.startLives = 3;
  delete c.economy.sellOnlyWhenFull;
  const knight = c.units.find((u) => u.id === 'boiler-knight').ability;
  Object.assign(knight, { value: 3, text: 'Start of battle: gives all Brass allies +3 Shield.' });
  const set = (enemy, stats) => c.enemies.find((e) => e.id === enemy).team.forEach((m, i) => Object.assign(m, stats[i]));
  set('cinder-crew', [{}, {}, { id: 'spark-gnat', name: 'Spark Gnat' }]);
  set('iron-phalanx', [{ hp: 8, atk: 3 }, { hp: 7, atk: 3 }, { id: 'piston-guard', name: 'Piston Guard', hp: 6, atk: 4 }, { hp: 5, atk: 3 }]);
  set('bramble-conclave', [{ hp: 10, atk: 3 }, { hp: 7, atk: 4 }, { id: 'thorn-stalker', name: 'Thorn Stalker', hp: 7, atk: 4 }, { hp: 6, atk: 3 }]);
  set('furnace-sovereign', [{ hp: 9, atk: 3 }, { hp: 7, atk: 4 }, { hp: 6, atk: 3 }, { hp: 11, atk: 4 }]);
  return c;
}

if (process.argv[2]) {
  const { readFile } = await import('node:fs/promises');
  const now = JSON.parse(await readFile(new URL('../game/content.json', import.meta.url), 'utf8'));
  await writeFile(process.argv[2], JSON.stringify(round1Content(now), null, 2) + '\n');
}
