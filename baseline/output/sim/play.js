// Plays one complete run headlessly and returns a compact record of it.
import { createBot } from './bots.js';

export const ACTION_LIMIT = 2000;

export function playRun(content, engine, botName, seed, attempt = 0, { verifyReplay = true } = {}) {
  const record = { bot: botName, seed, attempt, result: null, crash: null, nonTerminating: false, actions: 0, battles: [], team: [], replayOk: null };
  const history = [];
  try {
    const bot = createBot(botName, content, engine, seed, attempt);
    let state = engine.newRun(seed);
    while (engine.isOver(state) === null) {
      if (history.length >= ACTION_LIMIT || engine.legalActions(state).length === 0) {
        record.nonTerminating = true;
        break;
      }
      const action = bot(state);
      state = engine.step(state, action);
      history.push(action);
      if (action.type === 'fight') {
        const b = state.lastBattle;
        record.battles.push({ floor: b.floor, enemy: b.enemy, result: b.result, turns: b.turns, capped: b.capped });
      }
    }
    record.result = engine.isOver(state);
    record.actions = history.length;
    record.team = state.team.map((m) => m.id);
    record.floor = state.floor;
    if (verifyReplay) {
      let again = engine.newRun(seed);
      // Round-trip through JSON midway as well, so state must be plain data.
      for (let i = 0; i < history.length; i++) {
        again = engine.step(again, history[i]);
        if (i === history.length >> 1) again = JSON.parse(JSON.stringify(again));
      }
      record.replayOk = JSON.stringify(again) === JSON.stringify(state);
    }
    record.finalState = JSON.stringify(state);
  } catch (error) {
    record.crash = String(error?.stack ?? error);
  }
  return record;
}
