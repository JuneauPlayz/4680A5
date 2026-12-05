// Three bots. They see only the observable state, content.json and the engine's public helpers.
// Each owns a tie-break PRNG that is separate from the engine's.

function botRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const tieSeed = (seed, attempt) => (Math.imul(seed, 0x85ebca6b) ^ Math.imul(attempt + 1, 0xc2b2ae35)) >>> 0;

function best(items, score, rnd) {
  let top = -Infinity;
  let ties = [];
  for (const item of items) {
    const s = score(item);
    if (s > top) {
      top = s;
      ties = [item];
    } else if (s === top) ties.push(item);
  }
  return ties.length > 1 ? ties[Math.floor(rnd() * ties.length)] : ties[0];
}

const power = (u) => u.cost * 100 + u.hp + u.atk * 3;

function randomBot(content, engine, rnd) {
  return (state) => {
    const actions = engine.legalActions(state);
    return actions[Math.floor(rnd() * actions.length)];
  };
}

// Buys the strongest affordable unit until nothing can be bought, then fights.
function greedyBot(content, engine, rnd) {
  const units = new Map(content.units.map((u) => [u.id, u]));
  return (state) => {
    const buys = engine.legalActions(state).filter((a) => a.type === 'buy');
    if (!buys.length) return { type: 'fight' };
    return best(buys, (a) => power(units.get(state.shop[a.slot])), rnd);
  };
}

// Commits to a synergy tag, upgrades, replaces off-plan units and rerolls while it can still afford to buy.
function smartBot(content, engine, rnd) {
  const units = new Map(content.units.map((u) => [u.id, u]));
  const { teamSize, maxLevel, rerollCost } = content.rules;
  let tag = null;

  // How much the bot wants a unit to be on its final team.
  const worth = (id) => {
    const u = units.get(id);
    return (u.tag === tag ? 30 : u.tag === null ? 22 : 6) + u.cost * 4;
  };
  const memberWorth = (m) => worth(m.id) + (m.level - 1) * 18;

  // An opening that leans by fewer than TAG_TIE offers is treated as a tie.
  const TAG_TIE = 3;
  function chooseTag(state) {
    const score = (t) =>
      state.team.filter((m) => units.get(m.id).tag === t.id).length + state.shop.filter((id) => id && units.get(id).tag === t.id).length;
    const top = Math.max(...content.tags.map(score));
    return best(content.tags.filter((t) => top - score(t) < TAG_TIE), () => 0, rnd).id;
  }

  return (state) => {
    // Commit on the first shop and stay committed.
    if (tag === null) tag = chooseTag(state);

    const legal = engine.legalActions(state);
    const buys = legal.filter((a) => a.type === 'buy').map((a) => ({ action: a, id: state.shop[a.slot] }));

    // 1. Level up a unit worth keeping.
    const upgrades = buys.filter(
      ({ id }) => state.team.some((m) => m.id === id && m.level < maxLevel) && (units.get(id).tag !== (tag === 'ember' ? 'mire' : 'ember') || state.floor <= 3),
    );
    if (upgrades.length) return best(upgrades, ({ id }) => worth(id), rnd).action;

    // 2. Fill empty places. Early on any body helps; later, only on-plan or neutral units.
    if (state.team.length < teamSize && buys.length) {
      // A second copy of a finished unit adds nothing to the synergy, so wait for something new.
      const wanted = buys.filter(
        ({ id }) =>
          (state.team.length < 3 || !state.team.some((m) => m.id === id)) &&
          (state.team.length < 3 || units.get(id).tag === tag || units.get(id).tag === null || state.floor >= 6),
      );
      if (wanted.length) return best(wanted, ({ id }) => worth(id), rnd).action;
    }

    // 3. Replace the weakest member with a clearly better offer.
    if (state.team.length >= teamSize && engine.canSell(state)) {
      // Extra copies of a unit count for little.
      const value = ({ m, index }) => (state.team.findIndex((x) => x.id === m.id) < index ? memberWorth(m) - 30 : memberWorth(m));
      const weakest = best(state.team.map((m, index) => ({ m, index })), (x) => -value(x), rnd);
      const refund = engine.sellValue(weakest.m);
      const better = state.shop.some(
        (id) => id && !state.team.some((m) => m.id === id) && units.get(id).cost <= state.gold + refund && worth(id) >= value(weakest) + 10,
      );
      if (better) return { type: 'sell', index: weakest.index };
    }

    // 4. Look for something better while there is gold to spend on it.
    const unfinished = state.team.length < teamSize || state.team.some((m) => m.level < maxLevel || units.get(m.id).tag !== tag);
    if (unfinished && state.gold >= rerollCost + 3) return { type: 'reroll' };

    return { type: 'fight' };
  };
}

const makers = { random: randomBot, greedy: greedyBot, smart: smartBot };
export const BOT_NAMES = Object.keys(makers);

export function createBot(name, content, engine, seed, attempt = 0) {
  return makers[name](content, engine, botRandom(tieSeed(seed, attempt)));
}
