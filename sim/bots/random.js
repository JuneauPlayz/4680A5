// Picks uniformly from legalActions.
export function choose(game, state, content, rng) {
  return rng.pick(game.legalActions(state));
}
