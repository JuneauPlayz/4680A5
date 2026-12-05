// Plays one run and replays one. Used by the workers, the replay option and check.js.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRng, botSeed } from './rng.js';
import * as random from './bots/random.js';
import * as greedy from './bots/greedy.js';
import * as smart from './bots/smart.js';

export const BOTS = { random, greedy, smart };
export const MAX_ACTIONS = 2000;

export async function loadGame(dir) {
  const engine = path.resolve(dir, 'engine.js');
  const contentFile = path.resolve(dir, 'content.json');
  for (const f of [engine, contentFile]) if (!existsSync(f)) throw new Error(`missing ${f}`);
  const { createGame } = await import(pathToFileURL(engine).href);
  const content = JSON.parse(await readFile(contentFile, 'utf8'));
  // fresh() gives an independent content copy and game instance (used for replays)
  const fresh = () => { const c = structuredClone(content); return { game: createGame(c), content: c }; };
  return { ...fresh(), fresh };
}

export function findTurnCap(content, override) {
  if (override) return override;
  const c = content;
  return [c.turnCap, c.rules?.turnCap, c.battle?.turnCap, c.config?.turnCap, c.constants?.turnCap]
    .find((v) => typeof v === 'number') ?? null;
}

const errText = (e) => String(e?.stack ?? e).split('\n').slice(0, 4).join(' | ');

export function playRun({ game, content }, bot, seed, attempt, { turnCap = null, onStep } = {}) {
  const rec = {
    seed, bot, attempt, result: null, floor: 0, actions: 0, lossEnemy: null, team: [],
    battles: 0, cappedBattles: 0, battlesLost: {}, error: null, actionList: [], finalState: null,
  };
  const rng = createRng(botSeed(seed, attempt));
  let state;
  try {
    state = game.newRun(seed);
    rec.floor = state.floor;
    for (;;) {
      const over = game.isOver(state);
      if (over !== null) {
        if (over !== 'win' && over !== 'loss') throw new Error(`isOver returned ${JSON.stringify(over)}`);
        rec.result = over;
        break;
      }
      if (rec.actions >= MAX_ACTIONS) { rec.result = 'softlock'; break; }
      const legal = game.legalActions(state);
      if (!Array.isArray(legal) || legal.length === 0) throw new Error('empty legalActions while isOver is null');
      const action = BOTS[bot].choose(game, state, content, rng);
      if (!action) throw new Error('bot returned no action');
      rec.actionList.push(action);
      state = game.step(state, action);
      rec.actions++;
      rec.floor = Math.max(rec.floor, state.floor);
      if (action.type === 'fight') {
        const b = state.lastBattle;
        if (!b) throw new Error('lastBattle is null after fight');
        rec.battles++;
        // rules.md: the result log event says reason "turn-cap"; fall back to the turn count without one
        const reason = Array.isArray(b.log) ? b.log.find((e) => e?.type === 'result')?.reason : undefined;
        if (reason ? reason === 'turn-cap' : turnCap !== null && b.turns >= turnCap) rec.cappedBattles++;
        if (b.result === 'loss') {
          rec.battlesLost[b.enemy] = (rec.battlesLost[b.enemy] ?? 0) + 1;
          rec.lossEnemy = b.enemy;
        }
      }
      onStep?.(action, state);
    }
  } catch (e) {
    rec.result = 'crash';
    rec.error = errText(e);
  }
  if (rec.result !== 'loss') rec.lossEnemy = null; // only the run-ending enemy counts
  rec.team = state?.team?.map((t) => t.id) ?? [];
  rec.finalState = state ? JSON.stringify(state) : null;
  return rec;
}

// T9: replay the recorded actions on a fresh game instance and compare the final states.
export function replay(loaded, rec) {
  const { game } = loaded.fresh();
  try {
    let state = game.newRun(rec.seed);
    // a crashed run may have a last action that threw; it must throw again
    for (const action of rec.actionList) state = game.step(state, action);
    return { same: JSON.stringify(state) === rec.finalState };
  } catch (e) {
    return { same: rec.result === 'crash', error: errText(e) };
  }
}
