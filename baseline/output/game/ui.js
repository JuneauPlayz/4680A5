// Presentation only: renders engine state and sends actions. No game rules live here.
import { createGame } from './engine.js';

const content = await (await fetch('./content.json')).json();
const game = createGame(content);
const units = new Map(content.units.map((u) => [u.id, u]));
const foes = new Map(content.foes.map((f) => [f.id, f]));
const enemies = new Map(content.enemies.map((e) => [e.id, e]));
const tags = new Map(content.tags.map((t) => [t.id, t]));

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const randomSeed = () => Math.floor(Math.random() * 1_000_000); // choosing a seed is the only randomness out here
const asked = params.get('seed');
let seed = asked !== null && Number.isInteger(Number(asked)) ? Number(asked) : randomSeed();
let state = game.newRun(seed);

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key === 'onclick') node.addEventListener('click', value);
    else node.setAttribute(key, value);
  }
  node.append(...children.filter((c) => c !== null && c !== ''));
  return node;
}
const img = (id, cls = 'art') => el('img', { src: `assets/${id}.svg`, alt: '', class: cls });

function effectLines(def, mult) {
  const lines = Object.entries(def.effects ?? {}).map(([key, value]) => {
    const n = key === 'splashPct' ? value : Math.max(1, Math.round(value * mult));
    return (content.effectText[key] ?? key).replace('{n}', n).replace('{pct}', Math.round(value * 100));
  });
  if (def.target && content.targetText[def.target]) lines.unshift(content.targetText[def.target]);
  return lines.join('. ');
}

// Built from the numbers themselves, so a balance change can never leave stale text.
function tierText(tag, tier) {
  const parts = Object.entries(tier)
    .filter(([key]) => key !== 'count' && key !== 'scope')
    .map(([key, value]) => (content.tierText[key] ?? `${key} {n}`).replace('{n}', value).replace('{pct}', Math.round(value * 100)));
  return `${content.tierText.scope[tier.scope].replace('{tag}', tag.name)} ${parts.join(', ')}`;
}

function cardBody(def, mult) {
  const tag = tags.get(def.tag);
  return [
    img(def.id),
    el('b', {}, def.name),
    el('span', { class: 'tag' }, tag ? img(`tag-${tag.id}`, '') : null, tag ? tag.name : foes.has(def.id) ? 'Fen foe' : 'Unaligned'),
    el('span', { class: 'nums' }, `⚔ ${Math.round(def.atk * mult)}  ♥ ${Math.round(def.hp * mult)}`),
    el('span', { class: 'effect' }, effectLines(def, mult)),
  ];
}

function send(action) {
  const legal = game.legalActions(state).some((a) => a.type === action.type && a.slot === action.slot && a.index === action.index);
  if (!legal) return;
  state = game.step(state, action);
  if (action.type === 'fight') startPlayback();
  else finishPlayback();
  render();
}

function render() {
  const over = game.isOver(state);
  const legal = game.legalActions(state);
  const can = (type, key, value) => legal.some((a) => a.type === type && (key === undefined || a[key] === value));

  $('floor').textContent = state.floor;
  $('floor-max').textContent = ` / ${content.floors.length}`;
  $('gold').textContent = state.gold;
  $('lives').textContent = '◆'.repeat(state.lives) + '◇'.repeat(Math.max(0, content.rules.startLives - state.lives));
  $('seed').textContent = state.seed;

  $('track').replaceChildren(
    ...content.floors.map((f, i) => {
      const enemy = enemies.get(f.enemy);
      const face = enemy.boss ? 'beacon' : enemy.squad.at(-1);
      const cls = i + 1 < state.floor || over === 'win' ? 'cleared' : i + 1 === state.floor ? 'current' : '';
      return el('li', { class: cls, title: enemy.name }, img(face, ''), enemy.boss ? 'Boss' : String(i + 1));
    }),
  );

  const banner = $('over');
  banner.hidden = !over;
  banner.className = over ?? '';
  banner.replaceChildren();
  if (over) {
    banner.append(
      el('strong', { 'data-testid': 'result' }, over),
      el('p', {}, over === 'win' ? 'The Hollow Beacon goes dark. The fen is yours.' : `Your last lantern gutters out on floor ${state.floor}.`),
      el('p', {}, `Seed ${state.seed} · ${state.fights} battles`),
    );
  }

  $('shop').replaceChildren(
    ...state.shop.map((id, slot) => {
      const props = { 'data-testid': 'shop-slot', type: 'button', onclick: () => send({ type: 'buy', slot }), 'aria-disabled': String(!can('buy', 'slot', slot)) };
      if (!id) return el('button', { ...props, class: 'card empty' }, 'sold');
      const def = units.get(id);
      const owned = state.team.some((m) => m.id === id && m.level < content.rules.maxLevel);
      return el('button', { ...props, class: `card ${def.tag ?? ''}` }, ...cardBody(def, 1), el('span', { class: 'price' }, `${def.cost} gold${owned ? ' · level up' : ''}`));
    }),
  );

  const empties = Math.max(0, content.rules.teamSize - state.team.length);
  $('team').replaceChildren(
    ...state.team.map((m, index) => {
      const def = units.get(m.id);
      return el(
        'button',
        { 'data-testid': 'team-slot', type: 'button', class: `card ${def.tag ?? ''}`, onclick: () => send({ type: 'sell', index }), 'aria-disabled': String(!can('sell', 'index', index)) },
        ...cardBody(def, content.rules.levelMult[m.level - 1]),
        el('span', { class: 'price' }, `Lv ${m.level} · sell ${game.sellValue(m)}`),
      );
    }),
    ...Array.from({ length: empties }, () => el('div', { class: 'card empty' }, 'open place')),
  );
  const left = Math.max(0, content.rules.sellsPerFight - state.sold);
  $('team-note').textContent = `click to sell · ${left} sale${left === 1 ? '' : 's'} left before the next fight`;

  const active = game.activeTiers(state);
  $('synergies').replaceChildren(
    ...content.tags.map((t) => {
      const have = new Set(state.team.filter((m) => units.get(m.id).tag === t.id).map((m) => m.id)).size;
      const on = active.find((a) => a.tag === t.id);
      const next = t.tiers.find((x) => x.count > have);
      const text = `${t.name} ${have}: ${on ? tierText(t, on.tier) : 'inactive'}${next ? ` · at ${next.count}: ${tierText(t, next)}` : ''}`;
      return el('div', { class: `synergy ${on ? 'on' : ''}`, title: t.text }, img(`tag-${t.id}`, ''), text);
    }),
  );

  const floor = content.floors[state.floor - 1];
  const enemy = enemies.get(floor.enemy);
  $('foe-name').textContent = `${enemy.name}${enemy.boss ? ' (boss)' : ''}`;
  $('foes').replaceChildren(...enemy.squad.map((id) => el('div', { class: 'card foe' }, ...cardBody(foes.get(id), floor.scale))));

  $('reroll').textContent = `Reroll (${content.rules.rerollCost} gold)`;
  $('reroll').disabled = !can('reroll');
  $('fight').disabled = !can('fight');
}

// ---------- battle playback ----------

const SPEEDS = [1, 3, 8];
let speed = params.get('speed') === 'instant' ? 0 : 1;
let timer = null;
let cursor = 0;
let battle = null;
let rows = new Map();

function fighterRow(f) {
  const hpText = el('span', {});
  const fill = el('i', {});
  const node = el('li', { class: 'fighter' }, img(f.id, ''), el('div', {}, el('div', {}, `${f.name}${f.level > 1 ? ` Lv ${f.level}` : ''} · ⚔ ${f.atk}`), el('div', { class: 'bar' }, fill), hpText));
  const row = { node, fill, hpText, max: f.maxHp };
  setHp(row, f.hp, 0);
  rows.set(f.uid, row);
  return node;
}

function setHp(row, hp, shield) {
  row.fill.style.width = `${(100 * hp) / row.max}%`;
  row.hpText.textContent = `${hp} / ${row.max}${shield ? ` · shield ${shield}` : ''}`;
  row.node.classList.toggle('dead', hp <= 0);
}

function showEntry(entry) {
  for (const row of rows.values()) row.node.classList.remove('hit', 'healed');
  const row = rows.get(entry.uid);
  if (row) {
    setHp(row, entry.hp, entry.shield);
    if (entry.type === 'damage') row.node.classList.add('hit');
    if (entry.type === 'heal') row.node.classList.add('healed');
  }
  const log = $('log');
  log.append(el('li', { class: entry.type }, entry.text));
  log.scrollTop = log.scrollHeight;
}

function resetBoard() {
  clearTimeout(timer);
  timer = null;
  cursor = 0;
  rows = new Map();
  $('log').replaceChildren();
  $('side-a').replaceChildren(...(battle?.allies ?? []).map(fighterRow));
  $('side-e').replaceChildren(...(battle?.foes ?? []).map(fighterRow));
  $('battle-title').textContent = battle ? `floor ${battle.floor} vs ${enemies.get(battle.enemy).name} · ${battle.turns} rounds` : 'no battle yet';
  $('skip').disabled = true;
  $('replay').disabled = !battle;
}

function tick() {
  if (!battle || cursor >= battle.log.length) {
    timer = null;
    $('skip').disabled = true;
    return;
  }
  const entry = battle.log[cursor++];
  showEntry(entry);
  timer = setTimeout(tick, (entry.type === 'round' ? 300 : 180) / speed);
}

function finishPlayback() {
  if (timer === null) return;
  clearTimeout(timer);
  timer = null;
  while (cursor < battle.log.length) showEntry(battle.log[cursor++]);
  $('skip').disabled = true;
}

function startPlayback() {
  battle = state.lastBattle;
  resetBoard();
  if (!battle) return;
  $('skip').disabled = false;
  timer = setTimeout(tick, 0);
  if (speed === 0) finishPlayback();
}

$('reroll').addEventListener('click', () => send({ type: 'reroll' }));
$('fight').addEventListener('click', () => send({ type: 'fight' }));
$('skip').addEventListener('click', finishPlayback);
$('replay').addEventListener('click', startPlayback);
$('speed').addEventListener('click', () => {
  speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
  $('speed').textContent = `Speed ${speed}×`;
});
if (speed === 0) $('speed').textContent = 'Speed instant';
$('new-run').addEventListener('click', () => {
  seed = randomSeed();
  const url = new URL(location.href);
  url.searchParams.set('seed', seed);
  history.replaceState(null, '', url);
  state = game.newRun(seed);
  battle = null;
  resetBoard();
  render();
});

resetBoard();
render();
