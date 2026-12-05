// Why the bots differ: action mix, team size and gold; and how much the T6 attempts differ. node sim/behaviour.js
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame, playRun } from './play.js';

const loaded = await loadGame(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'game'));
console.log('| bot | buys/run | sells/run | rerolls/run | mean team size at fight | mean unspent gold at fight | fights with empty team |\n|---|---|---|---|---|---|---|');
for (const bot of ['random', 'greedy', 'smart']) {
  const n = { buy: 0, sell: 0, reroll: 0, fight: 0, size: 0, gold: 0, empty: 0 };
  for (let seed = 1; seed <= 1000; seed++) {
    let prev = loaded.game.newRun(seed);
    playRun(loaded, bot, seed, 1, { onStep: (a, s) => {
      n[a.type]++;
      if (a.type === 'fight') { n.size += prev.team.length; n.gold += prev.gold; if (!prev.team.length) n.empty++; }
      prev = s;
    } });
  }
  console.log(`| ${bot} | ${(n.buy / 1000).toFixed(1)} | ${(n.sell / 1000).toFixed(1)} | ${(n.reroll / 1000).toFixed(1)} | ${(n.size / n.fight).toFixed(2)} | ${(n.gold / n.fight).toFixed(1)} | ${(100 * n.empty / n.fight).toFixed(1)}% |`);
}
let varied = 0;
for (let seed = 1; seed <= 1000; seed++) {
  const runs = new Set([1, 2, 3, 4, 5].map((k) => JSON.stringify(playRun(loaded, 'smart', seed, k).actionList)));
  if (runs.size > 1) varied++;
}
console.log(`\nsmart seeds where attempts 1-5 do not all play the same actions: ${varied} of 1000`);
