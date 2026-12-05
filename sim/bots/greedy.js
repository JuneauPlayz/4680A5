// Greedy bot as defined in out/design/targets.md: buy the strongest legal unit while the team has room,
// then fight. No tags, no sell, no reroll. Ties: higher hp, then lower slot.
import { unitById, strength, byType, best } from './common.js';

export function choose(game, state, content, rng) {
  const actions = game.legalActions(state);
  const buys = byType(actions, 'buy');
  if (buys.length && state.team.length < content.economy.teamSize) {
    return best(buys, (a) => { const u = unitById(content, state.shop[a.slot]); return [strength(u), u.hp, -a.slot]; }, rng);
  }
  return actions.find((a) => a.type === 'fight');
}
