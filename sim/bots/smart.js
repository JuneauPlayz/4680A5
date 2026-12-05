// Smart bot as defined in out/design/targets.md. The rng is used only for ties, so T6 attempts vary nothing else.
// Round 1 read three loose points (off-tag, sell preference, reroll cap) itself; since round 2 targets.md states
// those same readings, so the code is unchanged.
import { unitById, strength, byType, best } from './common.js';

const MAX_REROLLS = 6;
const memo = new WeakMap(); // per-run rng -> { tag, rerolls }

function commit(state, content, rng) {
  const shop = state.shop.filter(Boolean).map((id) => unitById(content, id));
  const key = (tag) => { const us = shop.filter((u) => u.tag === tag); return [us.length, us.reduce((n, u) => n + strength(u), 0)]; };
  return best(content.tags.map((t) => t.id), key, rng);
}

export function smartScore(u, pos, tag) {
  const tagFit = u.tag === tag ? 6 : u.tag === null ? 0 : -4;
  let role = 0;
  if (u.ability?.trigger === 'endOfTurn') role += pos >= 2 ? 3 : pos === 0 ? -3 : 0;
  if (pos <= 1 && (u.hp >= 6 || u.ability?.trigger === 'onDefeat' || u.ability?.effect === 'gainShield')) role += 2;
  return strength(u) + tagFit + role;
}

export function choose(game, state, content, rng) {
  let m = memo.get(rng);
  if (!m) { m = { tag: commit(state, content, rng), rerolls: 0 }; memo.set(rng, m); }
  const eco = content.economy;
  const actions = game.legalActions(state);
  const unit = (id) => unitById(content, id);
  const reroll = actions.find((a) => a.type === 'reroll');
  const doReroll = () => { m.rerolls++; return reroll; };
  const fight = () => { m.rerolls = 0; return actions.find((a) => a.type === 'fight'); };
  const size = state.team.length;

  if (size < eco.teamSize) {
    const buys = byType(actions, 'buy');
    const score = (a) => smartScore(unit(state.shop[a.slot]), size, m.tag);
    const pick = buys.length ? best(buys, score, rng) : null;
    if (pick && (score(pick) >= 11 || (state.floor <= 2 && size < 2) || state.gold < eco.rerollCost + 2)) return pick;
    if (reroll && state.gold >= eco.rerollCost + 2 && m.rerolls < MAX_REROLLS) return doReroll();
    if (pick && size < 3) return pick;
    return fight();
  }

  const members = state.team.map((t, i) => ({ i, u: unit(t.id) }));
  const preferred = members.filter(({ i, u }) => (u.tag !== null && u.tag !== m.tag) || (i === 0 && u.ability?.trigger === 'endOfTurn'));
  const weakest = best(preferred.length ? preferred : members, ({ i, u }) => [-smartScore(u, i, m.tag), -u.cost, i], rng);
  const refund = Math.max(eco.minSellRefund, weakest.u.cost - eco.sellPenalty);
  const offers = state.shop.filter((id) => id && state.gold + refund >= unit(id).cost);
  const gain = offers.length
    ? Math.max(...offers.map((id) => smartScore(unit(id), size - 1, m.tag))) - smartScore(weakest.u, weakest.i, m.tag)
    : -Infinity;
  const sell = actions.find((a) => a.type === 'sell' && a.index === weakest.i);
  if (sell && gain >= 3) return sell;
  const onTag = members.filter(({ u }) => u.tag === m.tag).length;
  const minCost = Math.min(...members.map(({ u }) => u.cost));
  if (reroll && state.gold >= eco.rerollCost + 3 && m.rerolls < MAX_REROLLS && (onTag < 4 || minCost <= 2)) return doReroll();
  return fight();
}
