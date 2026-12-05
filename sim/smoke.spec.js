// UI smoke test. Uses only the brief's data-testid hooks.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const seed = Number(process.env.SEED ?? 1);
const shot = path.resolve(process.env.SMOKE_OUT ?? path.join(here, '..', 'results', 'smoke.png'));

test(`seed ${seed}: load, buy, fight, reach result, no console errors`, async ({ page }) => {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()} ${m.location().url}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`); });

  const id = (name) => page.getByTestId(name);
  const over = () => id('result').isVisible();
  const texts = async (name) => (await id(name).allInnerTexts()).join('|');
  const bought = async () => `${await texts('gold')}#${await id('team-slot').count()}#${await texts('shop-slot')}`;
  const progress = async () => `${await texts('floor')}#${await texts('result')}#${await bought()}`;
  const changes = async (read, before, ms) => {
    try { await expect.poll(read, { timeout: ms, intervals: [20, 50, 100] }).not.toBe(before); return true; } catch { return false; }
  };

  await page.goto(`/?seed=${seed}`, { waitUntil: 'load' });
  await expect(id('floor')).toHaveText(/\d+/);
  await expect(id('gold')).toHaveText(/\d+/);
  await expect(id('shop-slot').first()).toBeVisible();
  await expect(id('fight')).toBeVisible();
  await expect(id('reroll')).toBeVisible();

  // buy the first shop slot
  const beforeBuy = await bought();
  const teamBefore = await id('team-slot').count();
  await id('shop-slot').first().click();
  await expect.poll(bought, { message: 'clicking the first shop slot changes gold, team or shop' }).not.toBe(beforeBuy);
  await expect(id('team-slot')).toHaveCount(teamBefore + 1);

  // first fight. With lives, a lost battle keeps the same floor, so gold/shop changes also count.
  const beforeFight = await progress();
  await id('fight').click();
  await expect.poll(progress, { message: 'fight changes floor, result, gold or shop', timeout: 20_000 }).not.toBe(beforeFight);

  let clicks = 2;
  while (clicks < 200 && !(await over())) {
    let didBuy = false;
    const slots = await id('shop-slot').count();
    for (let i = 0; i < slots && !didBuy && clicks < 200; i++) {
      const slot = id('shop-slot').nth(i);
      if (!(await slot.isEnabled())) continue;
      const before = await bought();
      await slot.click();
      clicks++;
      didBuy = await changes(bought, before, 250);
    }
    if (didBuy || clicks >= 200 || (await over())) continue;
    // Playback may keep fight disabled for a while; stop waiting if the run ends meanwhile.
    await expect.poll(async () => (await over()) || (await id('fight').isEnabled()), { timeout: 30_000 }).toBe(true);
    if (await over()) break;
    const before = await progress();
    await id('fight').click();
    clicks++;
    await changes(progress, before, 10_000);
  }

  await page.screenshot({ path: shot, fullPage: true });
  await expect(id('result'), `result reached within 200 clicks (used ${clicks})`).toBeVisible();
  await expect(id('result')).toHaveText(/^\s*(win|loss)\s*$/);
  await expect(id('new-run')).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
});
