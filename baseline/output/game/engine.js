// Lanternfen engine: pure, deterministic, DOM-free. All numbers come from content.json.
// Rules are documented in docs/RULES.md.

// Effects whose amounts grow with unit level / enemy floor scale.
const SCALED = ['burnOnHit', 'poisonOnHit', 'thorns', 'heal', 'shieldSelf', 'shieldAll', 'rallyAtk', 'armor', 'grow', 'regen', 'lifesteal'];

// mulberry32; the generator state lives in holder.rng so it travels inside the run state.
function random(holder) {
  holder.rng = (holder.rng + 0x6d2b79f5) >>> 0;
  let t = holder.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createGame(content) {
  const rules = content.rules;
  const unitById = new Map(content.units.map((u) => [u.id, u]));
  const foeById = new Map(content.foes.map((f) => [f.id, f]));
  const enemyById = new Map(content.enemies.map((e) => [e.id, e]));

  function rollShop(state) {
    const weights = rules.shopWeightsByFloor[state.floor - 1];
    const pool = content.units.map((u) => [u.id, (weights[String(u.cost)] ?? 0) * (u.shopWeight ?? 1)]);
    const total = pool.reduce((sum, [, w]) => sum + w, 0);
    const shop = [];
    for (let i = 0; i < rules.shopSize; i++) {
      let r = random(state) * total;
      let pick = null;
      for (const [id, w] of pool) {
        if (w <= 0) continue;
        pick = id;
        r -= w;
        if (r < 0) break;
      }
      shop.push(pick);
    }
    state.shop = shop;
  }

  function newRun(seed) {
    if (!Number.isInteger(seed)) throw new Error('seed must be an integer');
    const state = {
      seed,
      rng: (Math.imul(seed | 0, 0x9e3779b1) ^ 0x5f356495) >>> 0,
      floor: 1,
      gold: rules.startGold,
      lives: rules.startLives,
      shop: [],
      team: [],
      fights: 0,
      sold: 0,
      lastBattle: null,
      over: null,
    };
    // Starting companions: distinct units of the cheapest cost.
    const cheapest = Math.min(...content.units.map((u) => u.cost));
    const pool = content.units.filter((u) => u.cost === cheapest);
    for (let i = 0; i < (rules.startUnits ?? 0) && pool.length; i++) {
      const [u] = pool.splice(Math.floor(random(state) * pool.length), 1);
      state.team.push({ id: u.id, level: 1, paid: u.cost });
    }
    rollShop(state);
    return state;
  }

  // Index of the team member a purchase of `id` would level up, or -1.
  function mergeTarget(state, id) {
    return state.team.findIndex((m) => m.id === id && m.level < rules.maxLevel);
  }

  function canBuy(state, slot) {
    const id = state.shop[slot];
    if (!id) return false;
    if (state.gold < unitById.get(id).cost) return false;
    return mergeTarget(state, id) >= 0 || state.team.length < rules.teamSize;
  }

  function sellValue(member) {
    return Math.max(0, Math.min(member.paid - 1, Math.floor(member.paid * rules.sellRate)));
  }

  // Only so many members may be released between two fights.
  const canSell = (state) => state.sold < (rules.sellsPerFight ?? Infinity);

  function legalActions(state) {
    if (state.over !== null) return [];
    const actions = [];
    for (let slot = 0; slot < state.shop.length; slot++) {
      if (canBuy(state, slot)) actions.push({ type: 'buy', slot });
    }
    if (canSell(state)) for (let index = 0; index < state.team.length; index++) actions.push({ type: 'sell', index });
    if (state.gold >= rules.rerollCost) actions.push({ type: 'reroll' });
    actions.push({ type: 'fight' });
    return actions;
  }

  function isLegal(state, action) {
    if (state.over !== null || !action || typeof action !== 'object') return false;
    switch (action.type) {
      case 'buy':
        return Number.isInteger(action.slot) && action.slot >= 0 && action.slot < state.shop.length && canBuy(state, action.slot);
      case 'sell':
        return canSell(state) && Number.isInteger(action.index) && action.index >= 0 && action.index < state.team.length;
      case 'reroll':
        return state.gold >= rules.rerollCost;
      case 'fight':
        return true;
      default:
        return false;
    }
  }

  function step(state, action) {
    if (!isLegal(state, action)) throw new Error(`illegal action: ${JSON.stringify(action)}`);
    // lastBattle is never modified after creation, so it can be shared between states.
    const next = { ...state, shop: [...state.shop], team: state.team.map((m) => ({ ...m })) };
    if (action.type === 'buy') {
      const id = next.shop[action.slot];
      const cost = unitById.get(id).cost;
      const target = mergeTarget(next, id);
      next.gold -= cost;
      next.shop[action.slot] = null;
      if (target >= 0) {
        next.team[target].level += 1;
        next.team[target].paid += cost;
      } else {
        next.team.push({ id, level: 1, paid: cost });
      }
    } else if (action.type === 'sell') {
      const [member] = next.team.splice(action.index, 1);
      next.gold += sellValue(member);
      next.sold += 1;
    } else if (action.type === 'reroll') {
      next.gold -= rules.rerollCost;
      rollShop(next);
    } else {
      fight(next);
    }
    return next;
  }

  function fight(state) {
    const floor = content.floors[state.floor - 1];
    const battle = runBattle(state, floor);
    state.fights += 1;
    state.sold = 0;
    state.lastBattle = battle;
    if (battle.result === 'win') {
      if (state.floor >= content.floors.length) {
        state.over = 'win';
        return;
      }
      state.floor += 1;
      state.gold += rules.income + rules.winBonus;
    } else {
      state.lives -= 1;
      if (state.lives <= 0) {
        state.over = 'loss';
        return;
      }
      state.gold += rules.income;
    }
    rollShop(state);
  }

  // ---------- battle ----------

  function scaleEffects(effects, mult) {
    const out = { ...effects };
    for (const key of SCALED) if (out[key]) out[key] = Math.max(1, Math.round(out[key] * mult));
    return out;
  }

  function makeFighter(def, side, n, mult, level) {
    const hp = Math.max(1, Math.round(def.hp * mult));
    return {
      uid: `${side}${n}`,
      side,
      id: def.id,
      name: def.name,
      tag: def.tag ?? null,
      level,
      line: def.line,
      speed: def.speed,
      target: def.target ?? 'front',
      hp,
      maxHp: hp,
      atk: Math.max(0, Math.round(def.atk * mult)),
      fx: scaleEffects(def.effects ?? {}, mult),
      shield: 0,
      burn: 0,
      poison: 0,
    };
  }

  function activeTiers(team) {
    const result = [];
    for (const tag of content.tags) {
      const ids = new Set(team.filter((m) => unitById.get(m.id).tag === tag.id).map((m) => m.id));
      const met = tag.tiers.filter((t) => ids.size >= t.count);
      if (met.length) result.push({ tag: tag.id, name: tag.name, count: ids.size, tier: met[met.length - 1] });
    }
    return result;
  }

  function applyTiers(fighters, tiers) {
    for (const { tag, tier } of tiers) {
      for (const f of fighters) {
        if (tier.scope === 'tag' && f.tag !== tag) continue;
        if (tier.atkPct) f.atk = Math.round(f.atk * (1 + tier.atkPct));
        if (tier.hpPct) {
          f.maxHp = Math.round(f.maxHp * (1 + tier.hpPct));
          f.hp = f.maxHp;
        }
        for (const key of SCALED) if (tier[key]) f.fx[key] = (f.fx[key] ?? 0) + tier[key];
      }
    }
  }

  // Front to back: lower `line` stands further forward; ties keep their original order.
  const formation = (fighters) => fighters.map((f, i) => [f, i]).sort((a, b) => a[0].line - b[0].line || a[1] - b[1]).map(([f]) => f);

  function runBattle(state, floor) {
    const enemy = enemyById.get(floor.enemy);
    const tiers = activeTiers(state.team);
    const allies = formation(state.team.map((m, i) => makeFighter(unitById.get(m.id), 'a', i, rules.levelMult[m.level - 1], m.level)));
    const foes = formation(enemy.squad.map((id, i) => makeFighter(foeById.get(id), 'e', i, floor.scale, 1)));
    applyTiers(allies, tiers);

    const all = [...allies, ...foes];
    const snapshot = (f) => ({ uid: f.uid, id: f.id, name: f.name, level: f.level, hp: f.hp, maxHp: f.maxHp, atk: f.atk });
    const startAllies = allies.map(snapshot);
    const startFoes = foes.map(snapshot);

    const log = [];
    let round = 0;
    const alive = (list) => list.filter((f) => f.hp > 0);
    const done = () => alive(allies).length === 0 || alive(foes).length === 0;
    const side = (f) => (f.side === 'a' ? allies : foes);
    const other = (f) => (f.side === 'a' ? foes : allies);
    const label = (f) => (f.side === 'a' ? f.name : `foe ${f.name}`);
    const emit = (type, who, text) => {
      const entry = { round, type, text };
      if (who) Object.assign(entry, { uid: who.uid, hp: Math.max(0, who.hp), shield: who.shield });
      log.push(entry);
    };

    // Direct damage: reduced by armor (never below 1), then absorbed by shield.
    function strike(dst, amount, why) {
      if (dst.hp <= 0 || amount <= 0) return 0;
      const dmg = Math.max(1, amount - (dst.fx.armor ?? 0));
      const blocked = Math.min(dst.shield, dmg);
      dst.shield -= blocked;
      const taken = Math.min(dst.hp, dmg - blocked);
      dst.hp -= taken;
      emit('damage', dst, `${why} ${label(dst)} for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
      if (dst.hp <= 0) emit('death', dst, `${label(dst)} falls.`);
      return taken;
    }

    // Indirect damage (burn, poison, gloom): ignores armor and shields.
    function drain(dst, amount, why) {
      if (dst.hp <= 0 || amount <= 0) return;
      dst.hp = Math.max(0, dst.hp - amount);
      emit('damage', dst, `${label(dst)} takes ${amount} ${why}.`);
      if (dst.hp <= 0) emit('death', dst, `${label(dst)} falls.`);
    }

    function mend(dst, amount, why) {
      const healed = Math.min(amount, dst.maxHp - dst.hp);
      if (dst.hp <= 0 || healed <= 0) return;
      dst.hp += healed;
      emit('heal', dst, `${why} restores ${healed} to ${label(dst)}.`);
    }

    function pickTarget(f) {
      const list = alive(other(f));
      if (f.target === 'back') return list[list.length - 1];
      if (f.target === 'weakest') return list.reduce((best, c) => (c.hp < best.hp ? c : best), list[0]);
      return list[0];
    }

    function hit(src, dst, amount, verb) {
      const taken = strike(dst, amount, `${label(src)} ${verb}`);
      if (dst.hp > 0 && src.fx.burnOnHit) {
        dst.burn += src.fx.burnOnHit;
        emit('status', dst, `${label(dst)} is burning (${dst.burn}).`);
      }
      if (dst.hp > 0 && src.fx.poisonOnHit) {
        dst.poison += src.fx.poisonOnHit;
        emit('status', dst, `${label(dst)} is poisoned (${dst.poison}).`);
      }
      if (taken > 0 && src.fx.lifesteal) mend(src, src.fx.lifesteal, 'Draining');
      if (dst.fx.thorns) strike(src, dst.fx.thorns, `${label(dst)} stings back at`);
    }

    emit('info', null, `Floor ${state.floor}: ${enemy.name}.`);
    for (const t of tiers) emit('info', null, `${t.name} synergy (${t.count}) is active.`);
    for (const f of all) {
      if (f.fx.shieldSelf) {
        f.shield += f.fx.shieldSelf;
        emit('shield', f, `${label(f)} raises a ${f.fx.shieldSelf} shield.`);
      }
      if (f.fx.shieldAll) {
        for (const ally of side(f)) {
          ally.shield += f.fx.shieldAll;
          emit('shield', ally, `${label(f)} shields ${label(ally)} (+${f.fx.shieldAll}).`);
        }
      }
      if (f.fx.rallyAtk) {
        for (const ally of side(f)) if (ally !== f) ally.atk += f.fx.rallyAtk;
        emit('info', null, `${label(f)} rallies its side (+${f.fx.rallyAtk} attack).`);
      }
    }

    // Turn order is fixed per battle: speed, then a seeded coin toss.
    const order = all.map((f) => [f, random(state)]).sort((a, b) => b[0].speed - a[0].speed || a[1] - b[1]).map(([f]) => f);

    while (!done() && round < rules.turnCap) {
      round += 1;
      emit('round', null, `— Round ${round} —`);
      for (const f of order) {
        if (done()) break;
        if (f.hp <= 0) continue;
        if (f.fx.heal) {
          const hurt = alive(side(f)).filter((c) => c.hp < c.maxHp);
          if (hurt.length) mend(hurt.reduce((a, c) => (c.hp / c.maxHp < a.hp / a.maxHp ? c : a)), f.fx.heal, label(f));
        }
        if (f.atk <= 0) continue;
        const dst = pickTarget(f);
        const behind = f.fx.splashPct ? alive(other(f)).filter((c) => c !== dst)[0] : null;
        hit(f, dst, f.atk, 'hits');
        if (behind && f.hp > 0) hit(f, behind, Math.max(1, Math.round(f.atk * f.fx.splashPct)), 'splashes');
      }
      for (const f of order) {
        if (done()) break;
        if (f.hp <= 0) continue;
        if (f.burn) {
          drain(f, f.burn, 'burn damage');
          f.burn = Math.floor(f.burn / 2);
        }
        if (f.poison) drain(f, f.poison, 'poison damage');
        if (f.hp > 0 && f.fx.regen) mend(f, f.fx.regen, 'Regrowth');
        if (f.hp > 0 && f.fx.grow) {
          f.atk += f.fx.grow;
          emit('info', null, `${label(f)} grows stronger (+${f.fx.grow} attack).`);
        }
      }
      if (!done() && round >= rules.gloomStart) {
        const gloom = (round - rules.gloomStart + 1) * rules.gloomStep;
        for (const f of order) if (!done()) drain(f, gloom, 'gloom damage');
      }
    }

    // The player wins only by clearing the enemy side while still standing. Cap or mutual wipe = loss.
    const capped = !done();
    const result = alive(foes).length === 0 && alive(allies).length > 0 ? 'win' : 'loss';
    if (capped) emit('info', null, `Turn cap reached (${rules.turnCap}). The fen holds: defeat.`);
    emit('end', null, result === 'win' ? 'Victory!' : 'Defeat.');
    return { enemy: enemy.id, floor: state.floor, result, turns: round, capped, allies: startAllies, foes: startFoes, log };
  }

  return {
    newRun,
    legalActions,
    step,
    isOver: (state) => state.over,
    // Read-only helpers for UI and bots.
    sellValue,
    canSell,
    activeTiers: (state) => activeTiers(state.team),
  };
}
