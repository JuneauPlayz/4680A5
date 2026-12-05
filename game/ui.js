// ui.js: renders engine state and sends actions. No game rules live here.
import { activeBonus, createGame, describeBonus } from './engine.js';

const PLAYBACK_MS = 350;

const $ = (id) => document.getElementById(id);
const missingArt = new Set();

let content;
let game;
let state;
let battleFloor = null; // floor on which state.lastBattle was fought
let playbackTimer = null;
let outcomeHeld = false; // true while a new battle's first playback is running
let livesBeforeBattle = null;

start().catch((error) => {
  $('outcome').textContent = `Could not start the game: ${error.message}`;
  throw error;
});

async function start() {
  const response = await fetch('./content.json');
  if (!response.ok) throw new Error(`content.json returned ${response.status}`);
  content = await response.json();
  game = createGame(content);

  $('new-run').addEventListener('click', () => newRun(randomSeed()));
  $('reroll').addEventListener('click', () => send({ type: 'reroll' }));
  $('fight').addEventListener('click', () => send({ type: 'fight' }));
  $('replay').addEventListener('click', playBattle);
  $('skip').addEventListener('click', skipPlayback);

  newRun(seedFromUrl() ?? randomSeed());
}

function seedFromUrl() {
  const text = new URLSearchParams(location.search).get('seed');
  const seed = Number(text);
  return /^-?\d+$/.test(text ?? '') && Number.isSafeInteger(seed) ? seed : null;
}

// Only picks which run to start; the run itself is fully determined by the seed.
function randomSeed() {
  return 1 + Math.floor(Math.random() * 999999);
}

function newRun(seed) {
  const url = new URL(location.href);
  url.searchParams.set('seed', seed);
  history.replaceState(null, '', url);
  state = game.newRun(seed);
  battleFloor = null;
  outcomeHeld = false;
  playBattle();
  render();
}

function send(action) {
  if (!isLegal(action)) {
    // only reachable while the run-ending battle plays: its controls look live, and using one ends the playback
    if (outcomeHeld) skipPlayback();
    return;
  }
  const { floor, lives } = state;
  state = game.step(state, action);
  if (action.type === 'fight') {
    battleFloor = floor;
    livesBeforeBattle = lives;
    outcomeHeld = true;
    playBattle();
  }
  render();
}

function isLegal(action, from = state) {
  return game
    .legalActions(from)
    .some((a) => a.type === action.type && a.slot === action.slot && a.index === action.index);
}

// The state the shop and team controls are drawn from. While the run-ending battle plays they must
// look as they do after any other fight, so they are drawn as if the run were still going.
function controlState() {
  return outcomeHeld ? { ...state, status: 'playing' } : state;
}

// ---- rendering ----

function render() {
  $('seed').textContent = state.seed;
  $('floor').textContent = state.floor;
  $('floor-count').textContent = `of ${content.floors.length}`;
  renderLives();
  $('gold').textContent = state.gold;
  $('reroll').textContent = `Reroll (${content.economy.rerollCost} gold)`;
  $('reroll').disabled = !isLegal({ type: 'reroll' }, controlState());
  $('fight').disabled = !isLegal({ type: 'fight' }, controlState());
  renderOutcome();
  renderEnemy();
  renderTeam();
  renderShop();
  renderSynergyHelp();
}

// In the run-ending battle the new lives count would give the result away, so it waits for the reveal.
function renderLives() {
  const held = outcomeHeld && game.isOver(state) !== null;
  $('lives').textContent = held ? livesBeforeBattle : state.lives;
}

function renderOutcome() {
  const over = game.isOver(state);
  $('outcome').replaceChildren();
  if (outcomeHeld) {
    $('outcome').append(
      el('span', 'The battle is playing in the log below.'),
      el('span', 'Watch it through, or press "Skip to end".', 'muted'),
    );
    return;
  }
  if (over === null) {
    $('outcome').append(el('span', 'Build your team, then press Fight.', 'muted'));
    return;
  }
  const result = el('span', over, over);
  result.dataset.testid = 'result';
  const message = over === 'win'
    ? 'The spire is yours.'
    : `Out of lives on floor ${state.floor}.`;
  $('outcome').append(result, el('span', `${message} Press "New run" to play again.`));
}

function renderEnemy() {
  const enemy = findEnemy(content.floors[state.floor - 1]);
  const heading = game.isOver(state) === null || outcomeHeld ? 'Next fight' : 'Last floor';
  $('enemy-title').textContent = `${heading}: ${enemy.name}${enemy.boss ? ' (boss)' : ''}`;
  const portrait = el('div', null, 'card');
  portrait.append(art(`enemy-${enemy.id}`, enemy.name), el('strong', enemy.name));
  const members = enemy.team.map((member, i) => {
    const card = el('div', null, 'card');
    card.append(
      el('span', position(i), 'muted'),
      el('strong', member.name),
      el('span', `ATK ${member.atk} · HP ${member.hp}`),
      el('span', member.ability?.text ?? '', 'muted'),
    );
    return card;
  });
  $('enemy').replaceChildren(portrait, ...members);
}

function renderTeam() {
  const size = content.economy.teamSize;
  $('team-count').textContent = `${state.team.length} / ${size}`;
  const shown = controlState();
  const cards = state.team.map((member, index) => {
    const action = { type: 'sell', index };
    const legal = isLegal(action, shown);
    // ask the engine what selling would pay, without changing the current state
    const label = legal ? `Sell for ${game.step(shown, action).gold - shown.gold} gold` : sellLockLabel();
    const card = unitCard(findUnit(member.id), label, position(index));
    card.dataset.testid = 'team-slot';
    // a locked unit stays clickable so that a click can explain why it cannot be sold
    card.classList.toggle('locked', !legal);
    card.addEventListener('click', () => (legal ? send(action) : explainSellLock()));
    return card;
  });
  $('team-help').textContent = `Units fight left to right, in the order bought. ${sellHelp()}`;
  $('team-notice').textContent = '';
  for (let i = state.team.length; i < size; i++) cards.push(el('div', 'empty', 'card empty'));
  $('team').replaceChildren(...cards);
}

// ---- why selling is unavailable (legality itself comes from the engine) ----

function sellLockLabel() {
  if (outcomeHeld) return 'Battle playing';
  return game.isOver(state) === null ? 'Cannot sell yet' : 'Run over';
}

function sellHelp() {
  const { sellOnlyWhenFull, teamSize } = content.economy;
  if (outcomeHeld) return 'Battle playing.';
  if (game.isOver(state) !== null) return 'The run is over, so units cannot be sold.';
  if (!sellOnlyWhenFull) return 'Click a unit to sell it.';
  if (state.team.length < teamSize) {
    return `You can sell only when your team is full (${state.team.length} of ${teamSize}).`;
  }
  return 'Your team is full: click a unit to sell it.';
}

function explainSellLock() {
  $('team-notice').textContent = `Not sold. ${sellHelp()}`;
}

function renderShop() {
  const cards = state.shop.map((id, slot) => {
    const action = { type: 'buy', slot };
    let card;
    if (id === null) {
      card = el('button', 'sold', 'card empty');
    } else {
      const unit = findUnit(id);
      card = unitCard(unit, `Buy: ${unit.cost} gold`);
    }
    card.type = 'button';
    card.dataset.testid = 'shop-slot';
    card.disabled = !isLegal(action, controlState());
    card.addEventListener('click', () => send(action));
    return card;
  });
  $('shop').replaceChildren(...cards);
}

function unitCard(unit, actionLabel, positionLabel) {
  const card = el('button', null, 'card');
  card.type = 'button';
  if (positionLabel) card.append(el('span', positionLabel, 'muted'));
  card.append(art(`unit-${unit.id}`, unit.name), el('strong', unit.name));
  if (unit.tag) {
    const tag = findTag(unit.tag);
    const line = el('span', null, 'tag');
    line.append(art(`tag-${tag.id}`, tag.name), el('span', tag.name));
    card.append(line);
  }
  card.append(
    el('span', `ATK ${unit.atk} · HP ${unit.hp}`),
    el('span', unit.ability?.text ?? '', 'muted'),
    el('span', actionLabel, 'action'),
  );
  return card;
}

function renderSynergyHelp() {
  const blocks = content.tags.map((tag) => {
    const count = state.team.filter((member) => findUnit(member.id).tag === tag.id).length;
    const active = activeBonus(tag, count);
    const title = el('div', null, 'tag');
    title.append(art(`tag-${tag.id}`, tag.name), el('strong', `${tag.name}: ${count} on your team`));
    const tiers = el('ul', null);
    for (const bonus of tag.bonuses) {
      const isActive = bonus === active;
      const text = `${bonus.threshold}+ units: ${describeBonus(bonus)}${isActive ? ' (active)' : ''}`;
      tiers.append(el('li', text, isActive ? 'active' : ''));
    }
    const block = el('div', null, 'synergy-help');
    block.append(title, tiers, el('p', tag.effect, 'muted'));
    return block;
  });
  $('synergies').replaceChildren(...blocks);
}

// An image over its initials; if the file is missing the initials stay visible.
function art(file, name) {
  const box = el('span', name.split(' ').map((word) => word[0]).join('').slice(0, 2), 'art');
  const src = `./assets/${file}.svg`;
  if (!missingArt.has(src)) {
    const img = document.createElement('img');
    img.alt = '';
    img.addEventListener('error', () => {
      missingArt.add(src);
      img.remove();
    });
    img.src = src;
    box.append(img);
  }
  return box;
}

// ---- battle playback ----

function playBattle() {
  stopPlayback();
  const battle = state.lastBattle;
  $('log').replaceChildren();
  $('replay').disabled = !battle;
  $('skip').disabled = !battle;
  if (!battle) {
    $('battle-title').textContent = 'Battle log';
    $('log').append(el('li', 'No battle yet. Build a team and press Fight.'));
    return;
  }
  $('battle-title').textContent = `Battle log: floor ${battleFloor} vs ${findEnemy(battle.enemy).name}`;
  playbackTimer = setInterval(showNextEvent, PLAYBACK_MS);
  showNextEvent();
}

function showNextEvent() {
  const { log } = state.lastBattle;
  const shown = $('log').children.length;
  if (shown < log.length) {
    $('log').append(el('li', describe(log[shown]), `${log[shown].type} ${log[shown].result ?? ''}`));
    $('log').scrollTop = $('log').scrollHeight;
  }
  if ($('log').children.length >= log.length) {
    stopPlayback();
    $('skip').disabled = true;
    revealOutcome();
  }
}

function revealOutcome() {
  if (!outcomeHeld) return;
  outcomeHeld = false;
  render();
}

function skipPlayback() {
  while (!$('skip').disabled) showNextEvent();
}

function stopPlayback() {
  clearInterval(playbackTimer);
  playbackTimer = null;
}

function describe(event) {
  const turn = event.turn > 0 ? `Turn ${event.turn}: ` : 'Start: ';
  switch (event.type) {
    case 'synergy':
      return `Start: ${event.text}`;
    case 'ability':
      return `${turn}${event.text}`;
    case 'clash':
      return `${turn}Your ${event.playerUnit} hits for ${event.playerDamage}, enemy ${event.enemyUnit} hits for ${event.enemyDamage}. `
        + `Yours: ${health(event.playerHpAfter, event.playerShieldAfter)}. Enemy: ${health(event.enemyHpAfter, event.enemyShieldAfter)}.`;
    case 'thorns':
      return `${turn}${owner(event.side)} ${event.source}'s thorns deal ${event.damage} to ${event.target} (${health(event.targetHpAfter)}).`;
    case 'defeat':
      return `${turn}${owner(event.side)} ${event.unit} is defeated.`;
    case 'result': {
      const outcome = event.result === 'win' ? 'Victory' : 'Defeat';
      const reason = event.reason === 'turn-cap' ? ' (turn limit reached)' : '';
      return `${outcome} after ${event.turn} turns${reason}.`;
    }
    default:
      return JSON.stringify(event);
  }
}

// ---- small helpers ----

function health(hp, shield = 0) {
  return `${Math.max(0, hp)} HP${shield > 0 ? ` + ${shield} Shield` : ''}`;
}

const owner = (side) => (side === 'player' ? 'Your' : 'Enemy');
const position = (index) => (index === 0 ? 'Front' : `Position ${index + 1}`);
const findUnit = (id) => content.units.find((u) => u.id === id);
const findEnemy = (id) => content.enemies.find((e) => e.id === id);
const findTag = (id) => content.tags.find((t) => t.id === id);

function el(name, text, className) {
  const node = document.createElement(name);
  if (text !== null && text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
