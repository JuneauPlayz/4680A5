// Balancing aid: tries variants of content.json in memory and prints the headline numbers.
//   node sim/sweep.js '<js statements that edit `c`>' [more variants...]
// Example: node sim/sweep.js 'c.floors.forEach(f => f.scale *= 1.2)'
import { readFileSync } from 'node:fs';
import { createGame } from '../game/engine.js';
import { BOT_NAMES } from './bots.js';
import { playRun } from './play.js';

const SEEDS = Number(process.env.SEEDS ?? 1000);
const base = readFileSync(new URL('../game/content.json', import.meta.url), 'utf8');

for (const patch of process.argv.slice(2).length ? process.argv.slice(2) : ['']) {
  const c = JSON.parse(base);
  new Function('c', patch)(c);
  const engine = createGame(c);
  const rate = {};
  const lost = {};
  const unit = {};
  let smartWins = 0;
  let lostRuns = 0;
  let capped = 0;
  for (const bot of BOT_NAMES) {
    let wins = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = playRun(c, engine, bot, seed, 0, { verifyReplay: false });
      if (r.crash) throw new Error(r.crash);
      capped += r.battles.filter((b) => b.capped).length;
      if (r.result === 'win') {
        wins++;
        if (bot === 'smart') {
          smartWins++;
          for (const id of new Set(r.team)) unit[id] = (unit[id] ?? 0) + 1;
        }
      } else if (bot !== 'random') {
        lostRuns++;
        const e = r.battles.at(-1).enemy;
        lost[e] = (lost[e] ?? 0) + 1;
      }
    }
    rate[bot] = ((100 * wins) / SEEDS).toFixed(1);
  }
  const share = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((100 * v) / n)}`).join(', ');
  console.log(`[${patch}]\n  random ${rate.random}  greedy ${rate.greedy}  smart ${rate.smart}  capped ${capped}\n  losses: ${share(lost, lostRuns)}\n  units: ${share(unit, smartWins)}`);
}
