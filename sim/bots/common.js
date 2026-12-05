// Shared helpers. Bots see only the observable state, content.json and legalActions.
export const unitById = (content, id) => content.units.find((u) => u.id === id);

// greedyStrength(u), exactly as in out/design/targets.md
export const strength = (u) => u.hp + 2 * u.atk + (u.ability ? 2 : 0);

export const byType = (actions, type) => actions.filter((a) => a.type === type);

// Highest key wins (keys compare left to right); exact ties are broken by the bot rng.
export function best(items, key, rng) {
  const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  let top = null;
  let ties = [];
  for (const item of items) {
    const k = [key(item)].flat();
    const c = top === null ? 1 : cmp(k, top);
    if (c > 0) { top = k; ties = [item]; } else if (c === 0) ties.push(item);
  }
  return ties.length > 1 ? rng.pick(ties) : ties[0] ?? null;
}
