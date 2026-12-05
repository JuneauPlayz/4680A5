// Engine contract checks. node --test sim/engine.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame } from '../game/engine.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const content = JSON.parse(read('../game/content.json'));
const game = createGame(content);

function freeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    Object.values(o).forEach(freeze);
  }
  return o;
}

// Walks a run, picking actions by a simple arithmetic pattern.
function walk(g, seed, visit) {
  let state = g.newRun(seed);
  for (let i = 0; g.isOver(state) === null; i++) {
    assert.ok(i < 2000, 'run did not terminate');
    const actions = g.legalActions(state);
    assert.ok(actions.length > 0);
    const action = actions[(seed * 31 + i * 17) % actions.length];
    state = visit(state, action);
  }
  return state;
}

test('content has the required shape', () => {
  assert.equal(content.units.length, 12);
  assert.equal(content.tags.length, 2);
  assert.equal(content.enemies.filter((e) => !e.boss).length, 6);
  assert.equal(content.enemies.filter((e) => e.boss).length, 1);
  assert.equal(content.floors.length, 10);
  assert.ok(content.enemies.find((e) => e.id === content.floors[9].enemy).boss);
  const tagIds = new Set(content.tags.map((t) => t.id));
  for (const u of content.units) {
    assert.ok(u.id && u.name && u.cost >= 1);
    assert.ok(u.tag === null || tagIds.has(u.tag));
  }
  for (const e of content.enemies) assert.ok(content.floors.some((f) => f.enemy === e.id), `${e.id} unused`);
});

test('engine source uses no hidden inputs', () => {
  const source = read('../game/engine.js').replace(/\/\/.*$/gm, ''); // code only, not comments
  for (const banned of [/Math\.random/, /\bDate\b/, /\bperformance\b/, /\bdocument\b/, /\bwindow\b/, /\bfetch\b/, /\breadFile/]) {
    assert.doesNotMatch(source, banned);
  }
});

test('step is pure, state is plain JSON, runs are deterministic and end', () => {
  const before = JSON.stringify(content);
  for (let seed = -3; seed < 60; seed++) {
    const history = [];
    const end = walk(game, Math.abs(seed), (state, action) => {
      freeze(state);
      const next = game.step(state, action);
      assert.deepEqual(JSON.parse(JSON.stringify(next)), next);
      history.push(action);
      return next;
    });
    let again = game.newRun(Math.abs(seed));
    for (const action of history) again = game.step(JSON.parse(JSON.stringify(again)), action);
    assert.equal(JSON.stringify(again), JSON.stringify(end));
    assert.ok(['win', 'loss'].includes(game.isOver(end)));
    assert.deepEqual(game.legalActions(end), []);
  }
  assert.equal(JSON.stringify(content), before, 'content was mutated');
});

test('illegal actions throw', () => {
  const state = game.newRun(5);
  for (const bad of [null, {}, { type: 'dance' }, { type: 'buy', slot: -1 }, { type: 'buy', slot: 99 }, { type: 'sell', index: 9 }]) {
    assert.throws(() => game.step(state, bad));
  }
  assert.throws(() => game.step({ ...state, gold: 0 }, { type: 'reroll' }));
  assert.throws(() => game.step({ ...state, over: 'win' }, { type: 'fight' }));
  assert.throws(() => game.step({ ...state, sold: content.rules.sellsPerFight }, { type: 'sell', index: 0 }));
});

test('buying a duplicate levels the unit; selling refunds less than was paid', () => {
  const base = game.newRun(1);
  const state = { ...base, gold: 20, team: [{ id: 'wickling', level: 1, paid: 2 }], shop: ['wickling', null] };
  const up = game.step(state, { type: 'buy', slot: 0 });
  assert.deepEqual(up.team, [{ id: 'wickling', level: 2, paid: 4 }]);
  assert.equal(up.shop[0], null);
  const sold = game.step(up, { type: 'sell', index: 0 });
  assert.ok(sold.gold - up.gold < 4);
});

test('a battle that reaches the turn cap ends in a loss', () => {
  const short = structuredClone(content);
  short.rules.turnCap = 1;
  const g = createGame(short);
  const state = g.step(g.newRun(3), { type: 'fight' });
  assert.equal(state.lastBattle.turns, 1);
  assert.equal(state.lastBattle.result, 'loss');
  assert.equal(state.lastBattle.capped, true);
  assert.equal(state.lives, short.rules.startLives - 1);
});

test('an empty team loses, and enough losses end the run', () => {
  let state = { ...game.newRun(9), team: [] };
  for (let i = 0; i < content.rules.startLives; i++) state = game.step(state, { type: 'fight' });
  assert.equal(game.isOver(state), 'loss');
});
