// STUB engine: only for testing the tooling. Never used for a review.
export function createGame(content) {
  const unit = (id) => content.units.find((u) => u.id === id);
  const roll = (s) => {
    s.shop = [0, 1, 2].map(() => {
      s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
      return content.units[(s.rng >>> 16) % content.units.length].id;
    });
  };
  const isOver = (s) => s.over;
  const legalActions = (s) => {
    if (s.over) return [];
    const a = [{ type: 'fight' }];
    s.shop.forEach((id, slot) => { if (id && s.gold >= unit(id).cost && s.team.length < 5) a.push({ type: 'buy', slot }); });
    s.team.forEach((_, index) => a.push({ type: 'sell', index }));
    if (s.gold >= content.economy.rerollCost) a.push({ type: 'reroll' });
    return a;
  };
  return {
    newRun(seed) {
      const s = { rng: (seed * 2654435761) >>> 0, floor: 1, gold: 6, lives: 3, shop: [], team: [], lastBattle: null, over: null };
      roll(s);
      return s;
    },
    legalActions,
    isOver,
    step(state, action) {
      if (!legalActions(state).some((x) => x.type === action.type && x.slot === action.slot && x.index === action.index)) throw new Error('illegal action');
      const s = structuredClone(state);
      if (action.type === 'buy') { const id = s.shop[action.slot]; s.gold -= unit(id).cost; s.team.push({ id }); s.shop[action.slot] = null; }
      else if (action.type === 'sell') { const [t] = s.team.splice(action.index, 1); s.gold += unit(t.id).cost - 1; }
      else if (action.type === 'reroll') { s.gold -= content.economy.rerollCost; roll(s); }
      else {
        const enemy = content.enemies.find((e) => e.id === content.floors[s.floor - 1]);
        const tagBonus = (tag) => (s.team.filter((t) => unit(t.id).tag === tag).length >= 2 ? 2 : 0);
        const mine = s.team.map((t) => { const u = unit(t.id); return { atk: u.atk + (u.tag ? tagBonus(u.tag) : 0), hp: u.hp }; });
        let hp = enemy.hp; let turns = 0;
        while (mine.length && hp > 0 && turns < content.battle.turnCap) {
          turns++;
          hp -= mine.reduce((n, u) => n + u.atk, 0) / 2;
          if (hp > 0) { mine[0].hp -= enemy.atk; if (mine[0].hp <= 0) mine.shift(); }
        }
        const result = hp <= 0 ? 'win' : 'loss';
        s.lastBattle = { enemy: enemy.id, result, turns, log: [`${result} after ${turns} turns`] };
        if (result === 'win') { if (s.floor === 10) s.over = 'win'; else s.floor++; }
        else if (--s.lives === 0) s.over = 'loss';
        if (!s.over) { s.gold += 5; roll(s); }
      }
      return s;
    },
  };
}
