// Hand-computed checks of the engine against out/design/rules.md. node --test sim/rules.test.js
// Battles use made-up units so each expected number can be worked out from the rules text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.resolve(process.env.GAME_DIR ?? path.join(root, 'game'));
const { createGame } = await import(pathToFileURL(path.join(dir, 'engine.js')).href);
const real = JSON.parse(await readFile(path.join(dir, 'content.json'), 'utf8'));

const U = (id, hp, atk, trigger, effect, value, tag = null) => ({ id, name: id, tag, cost: 2, hp, atk, ability: trigger ? { trigger, effect, value, text: id } : null });
function fight(team, enemy, patch = {}) {
  const content = structuredClone(real);
  content.units = team.length ? team : content.units;
  content.enemies = [{ id: 'x', name: 'x', boss: false, team: enemy }];
  content.floors = Array(10).fill('x');
  Object.assign(content, patch);
  const game = createGame(content);
  const s = game.newRun(1);
  s.team = team.map((u) => ({ id: u.id }));
  return game.step(s, { type: 'fight' }).lastBattle;
}
const clashes = (b) => b.log.filter((e) => e.type === 'clash');

test('economy: buy, sell refund, reroll, team limit', () => {
  // since round 2 (R1-F1) a sell needs a full team
  const game = createGame(real);
  const eco = real.economy;
  let s = game.newRun(1);
  assert.deepEqual([s.floor, s.lives, s.gold, s.team.length, s.shop.length, s.lastBattle], [1, eco.startLives, eco.startGold, 0, eco.shopSlots, null]);
  const cost = real.units.find((u) => u.id === s.shop[0]).cost;
  const bought = game.step(s, { type: 'buy', slot: 0 });
  assert.equal(bought.gold, s.gold - cost);
  assert.equal(bought.shop[0], null);
  assert.deepEqual(bought.team.map((t) => t.id), [s.shop[0]]);
  assert.throws(() => game.step(bought, { type: 'buy', slot: 0 }));
  assert.equal(game.step(s, { type: 'reroll' }).gold, s.gold - eco.rerollCost);
  const full = { ...s, gold: 99, team: Array(eco.teamSize).fill({ id: 'moss-shell' }) };
  assert.equal(game.legalActions(full).filter((a) => a.type === 'buy').length, 0);
  for (const u of real.units) {
    const team = Array(eco.teamSize).fill({ id: u.id });
    assert.equal(game.step({ ...full, team }, { type: 'sell', index: 0 }).gold, full.gold + Math.max(eco.minSellRefund, u.cost - eco.sellPenalty));
  }
  assert.equal(game.legalActions({ ...s, gold: 0 }).some((a) => a.type === 'reroll'), false);
});

test('team order: duplicates take own slots, bought order kept, sell shifts forward', () => {
  const game = createGame(real);
  const s = { ...game.newRun(1), gold: 99, shop: ['tin-beetle', 'moss-shell', 'tin-beetle', null] };
  let t = s;
  for (const slot of [0, 1, 2]) t = game.step(t, { type: 'buy', slot });
  assert.deepEqual(t.team.map((m) => m.id), ['tin-beetle', 'moss-shell', 'tin-beetle']);
  const full = { ...t, team: [...t.team, { id: 'flint-rover' }, { id: 'spore-puff' }] };
  assert.deepEqual(game.step(full, { type: 'sell', index: 0 }).team.map((m) => m.id), ['moss-shell', 'tin-beetle', 'flint-rover', 'spore-puff']);
});

test('sell is legal only when the team is full (Boss decision on R1-F1)', () => {
  assert.equal(real.economy.sellOnlyWhenFull, true);
  const game = createGame(real);
  const s = game.newRun(1);
  for (let size = 0; size <= real.economy.teamSize; size++) {
    const t = { ...s, team: Array(size).fill({ id: 'moss-shell' }) };
    const sells = game.legalActions(t).filter((a) => a.type === 'sell').length;
    assert.equal(sells, size === real.economy.teamSize ? size : 0, `team of ${size}`);
    if (size && size < real.economy.teamSize) assert.throws(() => game.step(t, { type: 'sell', index: 0 }));
  }
  const free = createGame({ ...real, economy: { ...real.economy, sellOnlyWhenFull: false } });
  assert.ok(free.legalActions({ ...s, team: [{ id: 'moss-shell' }] }).some((a) => a.type === 'sell'));
});

test('lives: loss retries the floor with loss income; last life ends the run; win income', () => {
  const game = createGame(real);
  const eco = real.economy;
  const s = game.newRun(5);
  const lost = game.step(s, { type: 'fight' }); // empty team
  assert.deepEqual([lost.lastBattle.result, lost.lastBattle.turns, lost.floor, lost.lives, lost.gold], ['loss', 0, 1, eco.startLives - 1, s.gold + eco.lossIncome]);
  const dead = game.step({ ...s, lives: 1 }, { type: 'fight' });
  assert.equal(game.isOver(dead), 'loss');
  assert.deepEqual(game.legalActions(dead), []);
  assert.throws(() => game.step(dead, { type: 'fight' }));
  const strong = { ...s, team: Array(5).fill({ id: 'boiler-knight' }) };
  const won = game.step(strong, { type: 'fight' });
  assert.deepEqual([won.floor, won.gold, won.lives], [2, s.gold + eco.incomePerFloor, s.lives]);
  assert.equal(game.isOver(game.step({ ...strong, floor: 10 }, { type: 'fight' })), 'win');
});

test('mutual knockout is a loss', () => {
  const b = fight([U('a', 3, 3)], [U('e', 3, 3)]);
  assert.deepEqual([b.result, b.turns], ['loss', 1]);
});

test('turn cap: loss with reason turn-cap', () => {
  const b = fight([U('a', 5, 0)], [U('e', 5, 0)]);
  assert.deepEqual([b.result, b.turns, b.log.at(-1).reason], ['loss', real.battle.turnCap, 'turn-cap']);
});

test('shield absorbs first; firstAttack only once', () => {
  const b = fight([U('a', 20, 2, 'firstAttack', 'bonusDamage', 3)], [U('e', 20, 1, 'startOfBattle', 'gainShield', 4)]);
  assert.deepEqual(clashes(b).slice(0, 2).map((c) => [c.playerDamage, c.enemyHpAfter, c.enemyShieldAfter]), [[5, 19, 0], [2, 17, 0]]);
});

test('thorns hit back after the clash', () => {
  const b = fight([U('a', 10, 2)], [U('e', 10, 1, 'passive', 'thorns', 2)]);
  assert.equal(b.log.find((e) => e.type === 'thorns').targetHpAfter, 7);
});

test('healSelf is capped at max HP', () => {
  const b = fight([U('a', 10, 1, 'onSurviveClash', 'healSelf', 5)], [U('e', 3, 2)]);
  assert.deepEqual(clashes(b).map((c) => c.playerHpAfter), [8, 8, 8]);
});

test('onDefeat damage can kill the next enemy', () => {
  const b = fight([U('a', 1, 1, 'onDefeat', 'damageFrontEnemy', 3)], [U('e', 1, 5), U('f', 3, 1)]);
  assert.deepEqual(b.log.filter((e) => e.type === 'defeat').map((e) => e.unit), ['a', 'e', 'f']);
  assert.equal(b.result, 'loss'); // nobody left on either side
});

test('buffNextAllyAtk goes to the unit behind', () => {
  const b = fight([U('a', 1, 0, 'onDefeat', 'buffNextAllyAtk', 2), U('c', 9, 1)], [U('e', 9, 5)]);
  assert.equal(clashes(b)[1].playerDamage, 3);
});

test('endOfTurn works only from behind a living ally', () => {
  const alone = fight([U('a', 9, 1, 'endOfTurn', 'buffFrontAllyAtk', 1)], [U('e', 3, 1)]);
  assert.deepEqual(clashes(alone).map((c) => c.playerDamage), [1, 1, 1]);
  const backed = fight([U('a', 9, 1), U('b', 9, 1, 'endOfTurn', 'buffFrontAllyAtk', 1)], [U('e', 6, 1)]);
  assert.deepEqual(clashes(backed).map((c) => c.playerDamage), [1, 2, 3]);
});

test('synergy: highest bonus only, duplicates count, overclock at 4 brass', () => {
  const brass = U('a', 30, 1, null, null, null, 'brass');
  const two = fight([brass, brass], [U('e', 99, 0)]);
  assert.deepEqual([two.log[0].threshold, clashes(two)[0].playerDamage], [2, 2]); // +1 atk
  const four = fight([brass, brass, brass, brass], [U('e', 3, 0), U('f', 9, 0)]);
  assert.deepEqual(clashes(four).slice(0, 2).map((c) => c.playerDamage), [3, 4]); // +2 (not +3), then +1 overclock
  const bramble = U('b', 10, 1, null, null, null, 'bramble');
  const four2 = fight([bramble, bramble, bramble, bramble], [U('e', 99, 3)]);
  assert.deepEqual([clashes(four2)[0].playerDamage, clashes(four2)[0].playerHpAfter], [2, 11]); // +1 atk, 10+4-3
});

test('start-of-battle team buffs include the source and only its tag', () => {
  const src = U('a', 10, 1, 'startOfBattle', 'buffAllTagShield', 3, 'brass');
  const b = fight([src], [U('e', 5, 2)]);
  assert.equal(clashes(b)[0].playerShieldAfter, 1);
  const events = b.log.filter((e) => e.type === 'ability' && e.effect === 'buffAllTagShield');
  assert.deepEqual(events.map((e) => e.target), [null]);
});

test('an unfinished run is never over and fight is always legal', () => {
  const game = createGame(real);
  const s = { ...game.newRun(1), gold: 0 };
  assert.ok(game.legalActions(s).some((a) => a.type === 'fight'));
  assert.equal(game.isOver(s), null);
});
