// How long a battle takes to play back at 350 ms per log line, over all bot runs on seeds 1-1000. node sim/playback-length.js
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame, playRun } from './play.js';

const loaded = await loadGame(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'game'));
console.log('| bot | final battle: median lines | longest lines | longest wait | seed | final battles over 15 s |\n|---|---|---|---|---|---|');
for (const bot of ['random', 'greedy', 'smart']) {
  const finals = [];
  for (let seed = 1; seed <= 1000; seed++) {
    let last;
    playRun(loaded, bot, seed, 1, { onStep: (a, s) => { if (a.type === 'fight') last = s.lastBattle.log.length; } });
    finals.push({ seed, lines: last });
  }
  finals.sort((a, b) => a.lines - b.lines);
  const top = finals.at(-1);
  console.log(`| ${bot} | ${finals[500].lines} | ${top.lines} | ${((top.lines - 1) * 0.35).toFixed(1)} s | ${top.seed} | ${finals.filter((f) => (f.lines - 1) * 0.35 > 15).length} of 1000 |`);
}
