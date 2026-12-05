// Extra UI checks for reviews (beyond the smoke test). Screenshots go to UI_OUT.
import { test, expect } from '@playwright/test';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame, playRun } from './play.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(process.env.GAME_DIR ?? path.join(here, '..', 'game'));
const out = path.resolve(process.env.UI_OUT ?? path.join(here, '..', 'results', 'ui'));

const watch = (page) => {
  const seen = { errors: [], external: [] };
  page.on('console', (m) => { if (m.type() === 'error') seen.errors.push(m.text()); });
  page.on('pageerror', (e) => seen.errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) seen.errors.push(`${r.status()} ${r.url()}`); });
  page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1|data:)/.test(r.url())) seen.external.push(r.url()); });
  return seen;
};

// the same actions clicked in the browser must reach the same result as in Node
for (const [bot, seed] of [['greedy', 1], ['greedy', 12], ['greedy', 3], ['smart', 412], ['random', 2]]) {
  test(`UI parity with the engine: ${bot} seed ${seed}`, async ({ page }) => {
    test.setTimeout(150_000);
    const seen = watch(page);
    const loaded = await loadGame(gameDir);
    const states = [];
    const rec = playRun(loaded, bot, seed, 1, { onStep: (a, s) => states.push([a, s]) });
    await page.goto(`/?seed=${seed}`);
    await expect(page.getByTestId('seed')).toHaveText(String(seed));
    for (const [a, s] of states) {
      if (a.type === 'buy') await page.getByTestId('shop-slot').nth(a.slot).click();
      else if (a.type === 'sell') await page.getByTestId('team-slot').nth(a.index).click();
      else await page.getByTestId(a.type).click();
      await expect(page.getByTestId('gold')).toHaveText(String(s.gold));
      await expect(page.getByTestId('floor')).toHaveText(String(s.floor));
      await expect(page.getByTestId('team-slot')).toHaveCount(s.team.length);
    }
    await expect(page.getByTestId('result')).toHaveText(rec.result, { timeout: 90_000 });
    await expect(page.getByTestId('fight')).toBeDisabled();
    await page.screenshot({ path: path.join(out, `end-${bot}-${seed}.png`), fullPage: true });
    expect(seen).toEqual({ errors: [], external: [] });
  });
}

test('playback, replay, skip, new run, bad seed', async ({ page }) => {
  const seen = watch(page);
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto('/?seed=1');
  for (const i of [0, 1, 2]) {
    const slot = page.getByTestId('shop-slot').nth(i);
    if (await slot.isEnabled()) await slot.click();
  }
  await page.screenshot({ path: path.join(out, 'shop.png'), fullPage: true });
  await page.getByTestId('fight').click();
  const early = await page.locator('#log li').count();
  await page.waitForTimeout(900);
  expect(await page.locator('#log li').count()).toBeGreaterThan(early);
  await page.getByRole('button', { name: 'Skip to end' }).click();
  await expect(page.locator('#log li').last()).toContainText(/Victory|Defeat/);
  await page.screenshot({ path: path.join(out, 'battle.png'), fullPage: true });
  await page.getByRole('button', { name: 'Replay' }).click();
  expect(await page.locator('#log li').count()).toBeLessThan(3);
  await page.getByTestId('new-run').click();
  await expect(page.getByTestId('floor')).toHaveText('1');
  await expect(page.getByTestId('team-slot')).toHaveCount(0);
  expect(page.url()).not.toMatch(/seed=1$/);
  await page.goto('/?seed=abc');
  await expect(page.getByTestId('seed')).toHaveText(/^\d+$/);
  await page.setViewportSize({ width: 375, height: 800 });
  await page.screenshot({ path: path.join(out, 'narrow.png') });
  expect(seen).toEqual({ errors: [], external: [] });
});

test('R1-F6 and R1-F7: only style.md colours; logo, coin and heart shown', async ({ page }) => {
  const style = await readFile(path.join(here, '..', 'out', 'art', 'style.md'), 'utf8');
  const allowed = new Set(style.match(/#[0-9a-f]{6}/gi).map((x) => x.toUpperCase()));
  const source = await readFile(path.join(gameDir, 'index.html'), 'utf8') + await readFile(path.join(gameDir, 'ui.js'), 'utf8');
  expect((source.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) ?? []).filter((x) => !allowed.has(x.toUpperCase()))).toEqual([]);
  expect(source.match(/\b(rgba?|hsla?)\(/g)).toBeNull();
  await page.goto('/?seed=1');
  for (const f of ['logo', 'gold', 'heart']) {
    const img = page.locator(`img[src$="assets/${f}.svg"]`);
    await expect(img).toBeVisible();
    expect(await img.evaluate((n) => n.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page.getByTestId('gold')).toHaveText(/^\d+$/);
});

test('R1-F8 and sell lock: synergy values, active tier, tag icon size, locked sell explains itself', async ({ page }) => {
  const seen = watch(page);
  const { game, content } = await loadGame(gameDir);
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto('/?seed=1');
  for (const tag of content.tags) {
    for (const b of tag.bonuses) await expect(page.locator('#synergies')).toContainText(`${b.threshold}+ units: `);
  }
  await expect(page.locator('#synergies li').first()).toContainText(/\+\d/);
  await expect(page.locator('#synergies li.active')).toHaveCount(0);
  // seed 1, greedy actions: buy until the team is full
  const states = [];
  playRun({ game, content }, 'greedy', 1, 1, { onStep: (a, s) => states.push([a, s]) });
  let lockedChecked = false;
  for (const [a, s] of states) {
    if (a.type === 'buy') await page.getByTestId('shop-slot').nth(a.slot).click();
    else await page.getByTestId(a.type).click();
    const size = await page.getByTestId('team-slot').count();
    if (!lockedChecked && size === 1) {
      const gold = await page.getByTestId('gold').innerText();
      await page.getByTestId('team-slot').first().click();
      await expect(page.locator('#team-notice')).toContainText('only when your team is full');
      await expect(page.getByTestId('team-slot')).toHaveCount(1);
      await expect(page.getByTestId('gold')).toHaveText(gold);
      await page.screenshot({ path: path.join(out, 'sell-locked.png'), fullPage: true });
      lockedChecked = true;
    }
    if (s.team.length === content.economy.teamSize) break;
  }
  expect(lockedChecked).toBe(true);
  await expect(page.getByTestId('team-slot')).toHaveCount(content.economy.teamSize);
  await expect(page.locator('#synergies li.active').first()).toBeVisible();
  const icon = await page.locator('#team .tag .art').first().boundingBox();
  expect(icon.width).toBeGreaterThanOrEqual(24);
  await page.screenshot({ path: path.join(out, 'team-full.png'), fullPage: true });
  const gold = Number(await page.getByTestId('gold').innerText());
  await page.getByTestId('team-slot').first().click();
  await expect(page.getByTestId('team-slot')).toHaveCount(content.economy.teamSize - 1);
  expect(Number(await page.getByTestId('gold').innerText())).toBeGreaterThan(gold);
  expect(seen).toEqual({ errors: [], external: [] });
});

// R1-F9 and R2-F3: the result and the new lives count wait for a normal-speed playback; Skip reveals at once.
for (const [bot, seed, how] of [['greedy', 1, 'watch'], ['greedy', 12, 'watch'], ['greedy', 4, 'watch'], ['random', 1, 'watch'], ['greedy', 1, 'skip'], ['greedy', 4, 'replay-then-skip']]) {
  test(`run-ending battle: ${bot} seed ${seed} (${how})`, async ({ page }) => {
    test.setTimeout(120_000);
    const seen = watch(page);
    const loaded = await loadGame(gameDir);
    const states = [];
    const rec = playRun(loaded, bot, seed, 1, { onStep: (a, s) => states.push([a, s]) });
    await page.setViewportSize({ width: 1000, height: 900 });
    await page.goto(`/?seed=${seed}`);
    for (const [a] of states.slice(0, -1)) {
      if (a.type === 'buy') await page.getByTestId('shop-slot').nth(a.slot).click();
      else if (a.type === 'sell') await page.getByTestId('team-slot').nth(a.index).click();
      else await page.getByTestId(a.type).click();
    }
    const before = states.at(-2)[1].lives;
    const end = states.at(-1)[1];
    const events = end.lastBattle.log.length;
    const started = Date.now();
    await page.getByTestId('fight').click();
    await expect(page.getByTestId('result')).toHaveCount(0);
    await expect(page.getByTestId('lives')).toHaveText(String(before));
    if (how === 'watch') {
      await page.screenshot({ path: path.join(out, `final-held-${bot}-${seed}.png`), fullPage: true });
      // half way through, still held
      await expect.poll(() => page.locator('#log li').count(), { timeout: 60_000 }).toBeGreaterThanOrEqual(Math.floor(events / 2));
      await expect(page.getByTestId('result')).toHaveCount(0);
      await expect(page.getByTestId('lives')).toHaveText(String(before));
    } else {
      if (how === 'replay-then-skip') {
        await page.getByRole('button', { name: 'Replay' }).click();
        await expect(page.getByTestId('result')).toHaveCount(0);
        await expect(page.getByTestId('lives')).toHaveText(String(before));
      }
      await page.getByRole('button', { name: 'Skip to end' }).click();
    }
    await expect(page.getByTestId('result')).toHaveText(rec.result, { timeout: 90_000 });
    const ms = Date.now() - started;
    await expect(page.getByTestId('lives')).toHaveText(String(end.lives));
    expect(await page.locator('#log li').count()).toBe(events);
    const perLine = ms / (events - 1);
    console.log(`${bot} seed ${seed} ${how}: ${rec.result}; ${events} lines; lives ${before} held, ${end.lives} after; result after ${ms} ms${how === 'watch' ? ` (${perLine.toFixed(0)} ms per line)` : ''}`);
    if (how === 'watch') { expect(perLine).toBeGreaterThan(330); expect(perLine).toBeLessThan(420); } else expect(ms).toBeLessThan(3000);
    expect(seen).toEqual({ errors: [], external: [] });
  });
}

// R3-F1: while the run-ending battle plays, nothing on the controls may say the run is over.
// Seeds cover a loss with a full team, a win, and a run that ends with a team that is not full.
const loadedForSeeds = await loadGame(gameDir);
const shortTeamSeed = (() => {
  for (let seed = 1; seed <= 1000; seed++) {
    const r = playRun(loadedForSeeds, 'random', seed, 1);
    if (r.result === 'loss' && r.team.length > 0 && r.team.length < loadedForSeeds.content.economy.teamSize) return seed;
  }
  return null;
})();

// everything about the controls that a player could see, worked out from the engine as if the run went on
const expectedControls = ({ game, content }, s) => {
  const legal = game.legalActions({ ...s, status: 'playing' });
  const can = (type, key, i) => legal.some((a) => a.type === type && (key === undefined || a[key] === i));
  return { fight: can('fight'), reroll: can('reroll'), shop: s.shop.map((_, i) => can('buy', 'slot', i)), locked: s.team.map((_, i) => !can('sell', 'index', i)) };
};
const seenControls = async (page) => ({
  fight: await page.getByTestId('fight').isEnabled(),
  reroll: await page.getByTestId('reroll').isEnabled(),
  shop: await page.getByTestId('shop-slot').evaluateAll((n) => n.map((x) => !x.disabled)),
  locked: await page.getByTestId('team-slot').evaluateAll((n) => n.map((x) => x.classList.contains('locked'))),
});

for (const [bot, seed] of [['greedy', 1], ['greedy', 4], ['random', 1], ['smart', 1], ['random', shortTeamSeed]]) {
  test(`R3-F1: no run-over clue on controls while the last battle plays (${bot} seed ${seed})`, async ({ page }) => {
    test.setTimeout(150_000);
    const seen = watch(page);
    const loaded = await loadGame(gameDir);
    const states = [];
    const rec = playRun(loaded, bot, seed, 1, { onStep: (a, s) => states.push([a, s]) });
    const end = states.at(-1)[1];
    const clickTo = async () => {
      await page.goto(`/?seed=${seed}`);
      for (const [a] of states.slice(0, -1)) {
        if (a.type === 'buy') await page.getByTestId('shop-slot').nth(a.slot).click();
        else if (a.type === 'sell') await page.getByTestId('team-slot').nth(a.index).click();
        else await page.getByTestId(a.type).click();
      }
      await page.getByTestId('fight').click();
      await expect(page.getByTestId('result')).toHaveCount(0);
    };
    const expected = expectedControls(loaded, end);
    const ways = ['fight', ...(expected.reroll ? ['reroll'] : []), ...(expected.shop.includes(true) ? ['shop'] : []), ...(expected.locked.includes(false) ? ['team'] : [])];
    for (const way of ways) {
      await clickTo();
      expect(await seenControls(page)).toEqual(expected);
      expect(await page.locator('body').innerText()).not.toMatch(/run over|run is over|out of lives/i);
      await expect(page.locator('#team-help')).toContainText(/Battle playing|Your team is full/);
      const gold = await page.getByTestId('gold').innerText();
      if (way === 'shop') await page.getByTestId('shop-slot').nth(expected.shop.indexOf(true)).click();
      else if (way === 'team') await page.getByTestId('team-slot').nth(expected.locked.indexOf(false)).click();
      else await page.getByTestId(way).click();
      // using a live-looking control only ends the playback
      await expect(page.getByTestId('result')).toHaveText(rec.result, { timeout: 2000 });
      await expect(page.getByTestId('gold')).toHaveText(gold);
      await expect(page.getByTestId('team-slot')).toHaveCount(end.team.length);
      await expect(page.getByTestId('fight')).toBeDisabled();
    }
    await clickTo();
    if (end.team.length && expected.locked[0]) {
      await page.getByTestId('team-slot').first().click();
      await expect(page.locator('#team-notice')).toContainText('Battle playing');
    }
    await page.screenshot({ path: path.join(out, `held-controls-${bot}-${seed}.png`), fullPage: true });
    // and with no click at all the result still appears
    await expect(page.getByTestId('result')).toHaveText(rec.result, { timeout: 90_000 });
    // R4 check: what still differs between an ordinary fight and the last one
    const gains = [];
    states.forEach(([a, s], i) => { if (a.type === 'fight') gains.push(s.gold - states[i - 1]?.[1].gold); });
    console.log(`${bot} seed ${seed}: ${rec.result}, team ${end.team.length}, ways tried [${ways}], gold change per fight ${JSON.stringify(gains)}`);
    expect(seen).toEqual({ errors: [], external: [] });
  });
}

test('icon sheet at 64 px and 32 px', async ({ page }) => {
  await mkdir(out, { recursive: true });
  const dir = path.join(gameDir, 'assets');
  const cells = [];
  for (const f of (await readdir(dir)).filter((f) => f.endsWith('.svg')).sort()) {
    const src = `data:image/svg+xml;base64,${(await readFile(path.join(dir, f))).toString('base64')}`;
    cells.push(`<figure><img src="${src}" width="64" height="64"> <img src="${src}" width="32" height="32"><figcaption>${f.replace('.svg', '')}</figcaption></figure>`);
  }
  await page.setViewportSize({ width: 900, height: 600 });
  await page.setContent(`<body style="background:#181a1f;color:#f2c96b;font:12px sans-serif;display:grid;grid-template-columns:repeat(6,1fr)">${cells.join('')}`);
  await page.screenshot({ path: path.join(out, 'icons.png'), fullPage: true });
});
