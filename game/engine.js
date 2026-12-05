// engine.js: pure rules engine for out/design/rules.md. All balance numbers come from content.

export function createGame(content) {
  const { economy } = content;
  const unitsById = new Map(content.units.map((u) => [u.id, u]));
  const enemiesById = new Map(content.enemies.map((e) => [e.id, e]));

  return { newRun, legalActions, step, isOver };

  function newRun(seed) {
    if (!Number.isInteger(seed)) throw new Error(`seed must be an integer, got ${seed}`);
    const state = {
      seed,
      rng: seed >>> 0,
      status: 'playing',
      floor: 1,
      lives: economy.startLives,
      gold: economy.startGold,
      team: [],
      shop: [],
      lastBattle: null,
    };
    rollShop(state);
    return state;
  }

  function isOver(state) {
    return state.status === 'playing' ? null : state.status;
  }

  function legalActions(state) {
    if (isOver(state) !== null) return [];
    const actions = [];
    state.shop.forEach((id, slot) => {
      if (id !== null && state.team.length < economy.teamSize && state.gold >= unit(id).cost) {
        actions.push({ type: 'buy', slot });
      }
    });
    if (!economy.sellOnlyWhenFull || state.team.length === economy.teamSize) {
      state.team.forEach((_, index) => actions.push({ type: 'sell', index }));
    }
    if (state.gold >= economy.rerollCost) actions.push({ type: 'reroll' });
    actions.push({ type: 'fight' });
    return actions;
  }

  function step(state, action) {
    if (!legalActions(state).some((legal) => sameAction(legal, action))) {
      throw new Error(`illegal action: ${JSON.stringify(action)}`);
    }
    const next = structuredClone(state);
    if (action.type === 'buy') buy(next, action.slot);
    else if (action.type === 'sell') sell(next, action.index);
    else if (action.type === 'reroll') reroll(next);
    else fight(next);
    return next;
  }

  // ---- actions (these mutate the private clone made by step) ----

  function buy(state, slot) {
    const bought = unit(state.shop[slot]);
    state.gold -= bought.cost;
    state.shop[slot] = null;
    state.team.push({ id: bought.id });
  }

  function sell(state, index) {
    const [sold] = state.team.splice(index, 1);
    state.gold += Math.max(economy.minSellRefund, unit(sold.id).cost - economy.sellPenalty);
  }

  function reroll(state) {
    state.gold -= economy.rerollCost;
    rollShop(state);
  }

  function fight(state) {
    const enemy = enemiesById.get(content.floors[state.floor - 1]);
    const outcome = battle(state.team.map((member) => unit(member.id)), enemy.team, content);
    state.lastBattle = { enemy: enemy.id, ...outcome };

    if (outcome.result === 'win') {
      if (state.floor === content.floors.length) {
        state.status = 'win';
        return;
      }
      state.floor += 1;
      state.gold += economy.incomePerFloor;
    } else {
      state.lives -= 1;
      if (state.lives <= 0) {
        state.status = 'loss';
        return;
      }
      state.gold += economy.lossIncome;
    }
    rollShop(state);
  }

  // ---- helpers ----

  function unit(id) {
    return unitsById.get(id);
  }

  function rollShop(state) {
    state.shop = Array.from({ length: economy.shopSlots }, () => {
      const index = Math.floor(nextRandom(state) * content.units.length);
      return content.units[index].id;
    });
  }
}

function sameAction(legal, action) {
  if (!action || legal.type !== action.type) return false;
  if (legal.type === 'buy') return legal.slot === action.slot;
  if (legal.type === 'sell') return legal.index === action.index;
  return true;
}

// mulberry32; the whole generator state is the 32-bit integer in state.rng
function nextRandom(state) {
  state.rng = (state.rng + 0x6d2b79f5) >>> 0;
  let t = state.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---- battle ----

function battle(playerUnits, enemyUnits, content) {
  const log = [];
  const players = playerUnits.map((u) => combatant(u, 'player'));
  const enemies = enemyUnits.map((u) => combatant(u, 'enemy'));
  const finish = (result, turns, reason) => {
    log.push({ type: 'result', turn: turns, result, reason });
    return { result, turns, log };
  };

  if (players.length === 0) return finish('loss', 0, 'eliminated');

  const overclock = applySynergies(players, content.tags, log);
  startOfBattle(players, log);
  startOfBattle(enemies, log);

  for (let turn = 1; turn <= content.battle.turnCap; turn++) {
    if (!anyAlive(players) || !anyAlive(enemies)) {
      return finish(anyAlive(players) ? 'win' : 'loss', turn - 1, 'eliminated');
    }
    const pFront = players.find(alive);
    const eFront = enemies.find(alive);

    clash(pFront, eFront, turn, log);
    applyOverclock(players, pFront, eFront, overclock, turn, log);
    onSurviveClash(pFront, turn, log);
    onSurviveClash(eFront, turn, log);
    resolveDefeats([pFront, eFront], players, enemies, turn, log);

    if (anyAlive(players) && anyAlive(enemies)) {
      endOfTurn(players, turn, log);
      endOfTurn(enemies, turn, log);
    }

    // a mutual knockout counts as a loss
    if (!anyAlive(players)) return finish('loss', turn, 'eliminated');
    if (!anyAlive(enemies)) return finish('win', turn, 'eliminated');
  }
  return finish('loss', content.battle.turnCap, 'turn-cap');
}

function combatant(source, side) {
  const ability = source.ability ?? null;
  const passiveThorns = ability?.trigger === 'passive' && ability.effect === 'thorns' ? ability.value : 0;
  return {
    side,
    name: source.name,
    tag: source.tag ?? null,
    ability,
    hp: source.hp,
    maxHp: source.hp,
    atk: source.atk,
    shield: 0,
    thorns: passiveThorns,
    hasAttacked: false,
    fainted: false,
  };
}

const alive = (c) => c.hp > 0;
const anyAlive = (side) => side.some(alive);

function applyDamage(target, amount) {
  if (amount <= 0) return;
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  target.hp -= amount - absorbed;
}

function addMaxHp(target, value) {
  target.maxHp += value;
  target.hp += value;
}

// Applies the highest reached bonus of each tag to the player side.
// Returns a Map of tag id -> overclock ATK for tags whose active bonus has it.
function applySynergies(players, tags, log) {
  const overclock = new Map();
  for (const tag of tags) {
    const members = players.filter((c) => c.tag === tag.id);
    const bonus = activeBonus(tag, members.length);
    if (!bonus) continue;
    for (const c of members) {
      addMaxHp(c, bonus.maxHp ?? 0);
      c.thorns += bonus.thorns ?? 0;
      c.atk += bonus.atk ?? 0;
      c.shield += bonus.shield ?? 0;
    }
    if (bonus.overclockAtk > 0) overclock.set(tag.id, bonus.overclockAtk);
    log.push({
      type: 'synergy',
      side: 'player',
      tag: tag.id,
      count: members.length,
      threshold: bonus.threshold,
      text: `${tag.name} synergy (${members.length}): ${describeBonus(bonus)}.`,
    });
  }
  return overclock;
}

// The highest tier of a tag reached by 'count' members, or undefined. Also used by the UI.
export function activeBonus(tag, count) {
  return tag.bonuses.filter((b) => b.threshold <= count).sort((a, b) => b.threshold - a.threshold)[0];
}

export function describeBonus(bonus) {
  const labels = { maxHp: 'max HP', thorns: 'Thorns', atk: 'ATK', shield: 'Shield', overclockAtk: 'Overclock ATK' };
  return Object.entries(labels)
    .filter(([key]) => bonus[key] > 0)
    .map(([key, label]) => `+${bonus[key]} ${label}`)
    .join(', ');
}

function logAbility(log, turn, source, target, effect, value, text) {
  log.push({
    type: 'ability',
    turn,
    side: source.side,
    source: source.name,
    target: target ? target.name : null,
    effect,
    value,
    text: text[0].toUpperCase() + text.slice(1),
  });
}

// "your Moss Shell" / "enemy Ash Grub": tells the sides apart in log text
const label = (c) => `${c.side === 'player' ? 'your' : 'enemy'} ${c.name}`;

function startOfBattle(side, log) {
  for (const c of side) {
    if (c.ability?.trigger !== 'startOfBattle') continue;
    const { effect, value } = c.ability;
    const living = side.filter(alive);
    const sameTag = living.filter((ally) => c.tag !== null && ally.tag === c.tag);
    if (effect === 'gainShield') {
      c.shield += value;
      logAbility(log, 0, c, c, effect, value, `${label(c)} gains ${value} Shield.`);
    } else if (effect === 'buffAllTagHp') {
      sameTag.forEach((ally) => addMaxHp(ally, value));
      logAbility(log, 0, c, null, effect, value, `${label(c)} gives its tag allies +${value} max HP and HP.`);
    } else if (effect === 'buffAllTagShield') {
      sameTag.forEach((ally) => (ally.shield += value));
      logAbility(log, 0, c, null, effect, value, `${label(c)} gives its tag allies +${value} Shield.`);
    } else if (effect === 'buffAllAlliesShield') {
      living.forEach((ally) => (ally.shield += value));
      logAbility(log, 0, c, null, effect, value, `${label(c)} gives all its allies +${value} Shield.`);
    } else {
      throw new Error(`unknown startOfBattle effect: ${effect}`);
    }
  }
}

function attackDamage(c) {
  const bonus = c.ability?.trigger === 'firstAttack' && !c.hasAttacked ? c.ability.value : 0;
  c.hasAttacked = true;
  return c.atk + bonus;
}

function clash(pFront, eFront, turn, log) {
  const pDmg = attackDamage(pFront);
  const eDmg = attackDamage(eFront);
  applyDamage(eFront, pDmg);
  applyDamage(pFront, eDmg);
  log.push({
    type: 'clash',
    turn,
    playerUnit: pFront.name,
    enemyUnit: eFront.name,
    playerDamage: pDmg, // dealt by the player unit
    enemyDamage: eDmg, // dealt by the enemy unit
    playerHpAfter: pFront.hp,
    playerShieldAfter: pFront.shield,
    enemyHpAfter: eFront.hp,
    enemyShieldAfter: eFront.shield,
  });
  if (pDmg > 0) thorns(eFront, pFront, turn, log);
  if (eDmg > 0) thorns(pFront, eFront, turn, log);
}

function thorns(source, target, turn, log) {
  if (source.thorns <= 0) return;
  applyDamage(target, source.thorns);
  log.push({
    type: 'thorns',
    turn,
    side: source.side,
    source: source.name,
    target: target.name,
    damage: source.thorns,
    targetHpAfter: target.hp,
  });
}

function applyOverclock(players, pFront, eFront, overclock, turn, log) {
  const value = overclock.get(pFront.tag);
  if (eFront.hp > 0 || value === undefined) return;
  // pFront itself if alive, else the first living ally behind it
  const target = players.slice(players.indexOf(pFront)).find(alive);
  if (!target) return;
  target.atk += value;
  logAbility(log, turn, pFront, target, 'overclockAtk', value, `Overclock: ${label(target)} gains +${value} ATK.`);
}

function onSurviveClash(c, turn, log) {
  if (!alive(c) || c.ability?.trigger !== 'onSurviveClash') return;
  const { effect, value } = c.ability;
  if (effect === 'healSelf') {
    const before = c.hp;
    c.hp = Math.min(c.maxHp, c.hp + value);
    logAbility(log, turn, c, c, effect, value, `${label(c)} heals ${c.hp - before} HP (now ${c.hp}).`);
  } else if (effect === 'buffSelfAtk') {
    c.atk += value;
    logAbility(log, turn, c, c, effect, value, `${label(c)} gains +${value} ATK (now ${c.atk}).`);
  } else {
    throw new Error(`unknown onSurviveClash effect: ${effect}`);
  }
}

function resolveDefeats(fronts, players, enemies, turn, log) {
  const queue = fronts.filter((c) => !alive(c) && !c.fainted);
  while (queue.length > 0) {
    const u = queue.shift();
    u.fainted = true;
    log.push({ type: 'defeat', turn, side: u.side, unit: u.name });
    if (u.ability?.trigger !== 'onDefeat') continue;

    const { effect, value } = u.ability;
    const own = u.side === 'player' ? players : enemies;
    const other = u.side === 'player' ? enemies : players;
    if (effect === 'damageFrontEnemy') {
      const target = other.find(alive);
      if (!target) continue;
      applyDamage(target, value);
      logAbility(log, turn, u, target, effect, value, `${label(u)} bursts: ${value} damage to ${label(target)}.`);
      if (!alive(target) && !target.fainted) queue.push(target);
    } else if (effect === 'buffNextAllyAtk') {
      const target = own.slice(own.indexOf(u) + 1).find(alive);
      if (!target) continue;
      target.atk += value;
      logAbility(log, turn, u, target, effect, value, `${label(u)} passes +${value} ATK to ${label(target)}.`);
    } else {
      throw new Error(`unknown onDefeat effect: ${effect}`);
    }
  }
}

function endOfTurn(side, turn, log) {
  const [front, ...backline] = side.filter(alive);
  for (const c of backline) {
    if (c.ability?.trigger !== 'endOfTurn') continue;
    const { effect, value } = c.ability;
    if (effect === 'buffFrontAllyHp') {
      addMaxHp(front, value);
      logAbility(log, turn, c, front, effect, value, `${label(c)} gives ${label(front)} +${value} max HP and HP.`);
    } else if (effect === 'buffFrontAllyAtk') {
      front.atk += value;
      logAbility(log, turn, c, front, effect, value, `${label(c)} gives ${label(front)} +${value} ATK.`);
    } else {
      throw new Error(`unknown endOfTurn effect: ${effect}`);
    }
  }
}
