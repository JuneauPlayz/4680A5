// Runs a slice of seeds for one bot in a worker thread.
import { parentPort, workerData } from 'node:worker_threads';
import { loadGame, playRun } from './play.js';

const { gameDir, bot, seeds, attempts, turnCap } = workerData;
const loaded = await loadGame(gameDir);

for (const { seed, from } of seeds) {
  for (let attempt = from; attempt <= attempts; attempt++) {
    parentPort.postMessage({ type: 'start', seed, attempt });
    const rec = playRun(loaded, bot, seed, attempt, { turnCap });
    if (!(attempt === 1 && seed <= workerData.keepUpTo)) delete rec.finalState;
    parentPort.postMessage({ type: 'run', rec });
    if (rec.result === 'win') break; // retries only for non-won seeds
  }
}
parentPort.postMessage({ type: 'done' });
