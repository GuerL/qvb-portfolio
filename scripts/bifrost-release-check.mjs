import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const base = process.env.PORTFOLIO_PREVIEW_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  let requests = 0;
  const asset = name => ({ name, browser_download_url: `https://github.com/GuerL/bifrost/releases/download/browser-fixture/${name}` });
  await page.route('https://api.github.com/repos/GuerL/bifrost/releases/latest', route => {
    requests++;
    return route.fulfill({ json: { tag_name: 'browser-fixture', draft: false, prerelease: false, assets: ['Bifrost_arm64.dmg', 'Bifrost_x64.dmg', 'Bifrost_x64-setup.exe'].map(asset) } });
  });
  await page.goto(`${base}/projects/bifrost/`);
  await page.getByRole('status').filter({ hasText: 'Latest stable · browser-fixture' }).waitFor();
  for (const name of ['Bifrost_arm64.dmg', 'Bifrost_x64.dmg', 'Bifrost_x64-setup.exe']) assert.equal(await page.locator(`.bifrost-installers a[href$="/${name}"]`).count(), 1);
  await page.reload();
  await page.getByRole('status').filter({ hasText: 'Latest stable · browser-fixture' }).waitFor();
  assert.equal(requests, 1);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await page.locator('.bifrost-pipeline-stages li').count(), 4);
    assert.equal(await page.locator('.screenshot-gallery img').count(), 5);
    await page.screenshot({ path: `/tmp/bifrost-release-${width}.png`, fullPage: true });
  }
  await page.evaluate(() => localStorage.clear());
  await page.unrouteAll();
  await page.route('https://api.github.com/repos/GuerL/bifrost/releases/latest', route => route.fulfill({ status: 403, json: { message: 'Rate limited' } }));
  await page.reload();
  await page.getByRole('status').filter({ hasText: 'temporarily unavailable' }).waitFor();
  assert.deepEqual(await page.locator('.bifrost-installers a').evaluateAll(links => links.map(link => link.href)), Array(3).fill('https://github.com/GuerL/bifrost/releases/latest'));
  console.log('Bifrost release checks passed: installers, cache, API failure fallback, pipeline, gallery and responsive layout.');
} finally { await browser.close(); }
