// UI smoke test (T10): serve game/ with `npx http-server game`, drive the real page in a browser.
//   cd sim && npm install && npx playwright install chromium && npm run smoke
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const PORT = 4173;
const base = `http://127.0.0.1:${PORT}`;
const server = spawn('npx', ['http-server', join(here, '../game'), '-p', String(PORT), '-a', '127.0.0.1', '-c-1', '--silent'], { cwd: here, stdio: 'inherit', detached: true });

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(base)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('server did not start');
}

let browser;
const report = { passed: false, consoleErrors: [], externalRequests: [], runs: [] };
try {
  await waitForServer();
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('console', (m) => m.type() === 'error' && report.consoleErrors.push(m.text()));
  page.on('pageerror', (e) => report.consoleErrors.push(String(e)));
  page.on('request', (r) => !r.url().startsWith(base) && report.externalRequests.push(r.url()));

  const id = (name) => page.getByTestId(name);
  const number = async (name) => Number(await id(name).textContent());

  async function playThrough(label) {
    let bought = 0;
    let fights = 0;
    while ((await id('result').count()) === 0) {
      assert.ok(fights < 20, 'run did not finish');
      // Recruit whatever the page says is affordable, then fight.
      for (let i = 0; i < 12; i++) {
        const open = page.locator('[data-testid="shop-slot"][aria-disabled="false"]');
        if ((await open.count()) === 0) break;
        const goldBefore = await number('gold');
        await open.first().click();
        assert.ok((await number('gold')) < goldBefore, 'buying spends gold');
        bought++;
      }
      await id('fight').click();
      fights++;
      assert.ok((await page.locator('#log li').count()) > 0 || (await page.locator('#skip').isEnabled()), 'battle playback shows');
    }
    const result = await id('result').textContent();
    assert.ok(result === 'win' || result === 'loss', `unexpected result ${result}`);
    assert.ok(bought > 0);
    report.runs.push({ label, result, fights, bought, floor: await number('floor') });
  }

  // 1. Load a fixed seed with animated playback.
  await page.goto(`${base}/?seed=7`);
  await id('fight').waitFor();
  assert.equal(await page.locator('#seed').textContent(), '7');
  assert.equal(await number('floor'), 1);
  const rules = await page.evaluate(async () => (await (await fetch('content.json')).json()).rules);
  assert.equal(await id('shop-slot').count(), rules.shopSize);
  assert.equal(await id('team-slot').count(), rules.startUnits);
  assert.equal(await id('result').count(), 0);

  // Reroll, buy, sell.
  let gold = await number('gold');
  await id('reroll').click();
  assert.equal(await number('gold'), gold - rules.rerollCost);
  await page.locator('[data-testid="shop-slot"][aria-disabled="false"]').first().click();
  const team = await id('team-slot').count();
  gold = await number('gold');
  await id('team-slot').first().click();
  assert.equal(await id('team-slot').count(), team - 1);
  assert.ok((await number('gold')) >= gold);

  // Watch the first battle animate, then skip.
  await id('fight').click();
  await page.locator('#log li').nth(3).waitFor();
  mkdirSync(join(here, 'results'), { recursive: true });
  await page.screenshot({ path: join(here, 'results/smoke-battle.png'), fullPage: true });
  await page.locator('#skip').click();
  await playThrough('seed 7, animated');
  assert.ok(await id('fight').isDisabled());
  await page.screenshot({ path: join(here, 'results/smoke-end.png'), fullPage: true });

  // 2. New run resets, and a whole second run plays with instant playback.
  await id('new-run').click();
  assert.equal(await id('result').count(), 0);
  assert.equal(await number('floor'), 1);
  await page.goto(`${base}/?seed=12&speed=instant`);
  await id('fight').waitFor();
  await playThrough('seed 12, instant');

  assert.deepEqual(report.consoleErrors, []);
  assert.deepEqual(report.externalRequests, []);
  report.passed = true;
} catch (error) {
  report.failure = String(error.stack ?? error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  try {
    process.kill(-server.pid);
  } catch {}
  mkdirSync(join(here, 'results'), { recursive: true });
  writeFileSync(join(here, 'results/smoke.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
}
