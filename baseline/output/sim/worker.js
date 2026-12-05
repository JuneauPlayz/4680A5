import { parentPort, workerData } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { createGame } from '../game/engine.js';
import { playRun } from './play.js';

const { content } = workerData;
const engine = createGame(content);

parentPort.on('message', (job) => {
  if (job === null) {
    parentPort.close();
    return;
  }
  const record = playRun(content, engine, job.bot, job.seed, job.attempt, { verifyReplay: job.verifyReplay });
  record.hash = record.finalState ? createHash('sha256').update(record.finalState).digest('hex') : null;
  delete record.finalState;
  parentPort.postMessage(record);
});
