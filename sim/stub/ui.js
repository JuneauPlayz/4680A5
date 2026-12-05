// STUB UI: only for testing the smoke test.
import { createGame } from './engine.js';
const content = await (await fetch('content.json')).json();
const game = createGame(content);
const seed = Number(new URLSearchParams(location.search).get('seed') ?? 1);
let s = game.newRun(seed);
const $ = (id) => document.querySelector(`[data-testid="${id}"]`);
const act = (a) => { s = game.step(s, a); render(); };
const button = (testid, label, action) => {
  const b = document.createElement('button');
  b.dataset.testid = testid; b.textContent = label;
  b.disabled = !game.legalActions(s).some((x) => x.type === action.type && x.slot === action.slot && x.index === action.index);
  b.onclick = () => act(action);
  return b;
};
function render() {
  $('floor').textContent = s.floor; $('gold').textContent = s.gold;
  document.getElementById('shop').replaceChildren(...s.shop.map((id, slot) => button('shop-slot', id ?? '-', { type: 'buy', slot })));
  document.getElementById('team').replaceChildren(...s.team.map((t, index) => button('team-slot', t.id, { type: 'sell', index })));
  for (const type of ['fight', 'reroll']) $(type).disabled = !game.legalActions(s).some((x) => x.type === type);
  document.getElementById('log').textContent = `seed ${seed}\n${s.lastBattle?.log.join('\n') ?? ''}`;
  if (s.over) { const r = document.createElement('b'); r.dataset.testid = 'result'; r.textContent = s.over; document.getElementById('over').replaceChildren(r); }
}
$('fight').onclick = () => act({ type: 'fight' });
$('reroll').onclick = () => act({ type: 'reroll' });
$('new-run').onclick = () => { location.search = `?seed=${seed + 1}`; };
render();
