// Balancing aid: what do the bots' teams look like at fight time, floor by floor?
import { readFileSync } from 'node:fs';
import { createGame } from '../game/engine.js';
import { BOT_NAMES, createBot } from './bots.js';

const c = JSON.parse(readFileSync(new URL('../game/content.json', import.meta.url), 'utf8'));
new Function('c', process.argv[2] ?? '')(c);
const engine = createGame(c);

for (const name of BOT_NAMES) {
  const rows = {};
  for (let seed = 1; seed <= 300; seed++) {
    const bot = createBot(name, c, engine, seed);
    let state = engine.newRun(seed);
    while (!engine.isOver(state)) {
      const action = bot(state);
      const before = state;
      state = engine.step(state, action);
      if (action.type === 'fight') {
        const r = (rows[before.floor] ??= { n: 0, size: 0, levels: 0, gold: 0, wins: 0, playback: 0 });
        r.playback += state.lastBattle.log.reduce((s, e) => s + (e.type === 'round' ? 300 : 180), 0); // delays used by ui.js
        r.n++;
        r.size += before.team.length;
        r.levels += before.team.reduce((s, m) => s + m.level, 0);
        r.gold += before.gold;
        r.wins += state.lastBattle.result === 'win';
      }
    }
  }
  const total = Object.values(rows).reduce((s, r) => s + r.playback, 0);
  console.log(`${name}: average playback per run at 1x speed ${(total / 300000).toFixed(0)} s`);
  for (const [floor, r] of Object.entries(rows)) {
    console.log(`  floor ${floor.padStart(2)}  fights ${String(r.n).padStart(4)}  size ${(r.size / r.n).toFixed(1)}  levels ${(r.levels / r.n).toFixed(1)}  gold ${(r.gold / r.n).toFixed(1)}  win ${((100 * r.wins) / r.n).toFixed(0)}%`);
  }
}
