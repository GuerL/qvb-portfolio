import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const base = process.env.PORTFOLIO_PREVIEW_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => Object.defineProperty(navigator, 'userAgentData', {
    configurable: true, value: { getHighEntropyValues: async () => ({ platform: 'Windows', architecture: 'x86', bitness: '64' }) },
  }));
  let requests = 0;
  const asset = name => ({ name, browser_download_url: `https://github.com/GuerL/bifrost/releases/download/browser-fixture/${name}` });
  await page.route('https://api.github.com/repos/GuerL/bifrost/releases/latest', route => {
    requests++;
    return route.fulfill({ json: { tag_name: 'browser-fixture', draft: false, prerelease: false, assets: ['Bifrost_arm64.dmg', 'Bifrost_x64.dmg', 'Bifrost_x64-setup.exe'].map(asset) } });
  });
  await page.goto(`${base}/projects/bifrost/`);
  await page.getByRole('status').filter({ hasText: 'Latest stable · browser-fixture' }).waitFor();
  await page.locator('.platform-match').waitFor({ state: 'attached' });
  assert.match(await page.locator('.bifrost-download-options a').first().textContent(), /Windows[\s\S]*Recommended/);
  assert.equal(await page.locator('.platform-match').count(), 1);
  const toggle = page.locator('.bifrost-download-menu summary');
  await toggle.focus();
  await page.keyboard.press('Enter');
  assert.ok(await page.locator('.bifrost-download-menu').evaluate(el => el.open));
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('.bifrost-download-options a').first().evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('Home');
  assert.equal(await page.locator('.bifrost-download-options a').first().evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('End');
  assert.equal(await page.locator('.bifrost-download-options a').last().evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('Escape');
  assert.equal(await toggle.evaluate(el => el === document.activeElement), true);
  assert.equal(await page.locator('.bifrost-download-menu').evaluate(el => el.open), false);
  await toggle.click();
  await page.locator('.detail-heading h1').click();
  assert.equal(await page.locator('.bifrost-download-menu').evaluate(el => el.open), false);
  assert.equal(await page.locator('.detail-sidebar .bifrost-download-menu, .detail-sidebar .bifrost-downloads').count(), 0);
  assert.match(await page.locator('.detail-sidebar').innerText(), /Platforms[\s\S]*Technical stack/);
  assert.match(await page.locator('.bifrost-release-meta').innerText(), /Available now[\s\S]*AGPL-3.0/);
  for (const name of ['Bifrost_arm64.dmg', 'Bifrost_x64.dmg', 'Bifrost_x64-setup.exe']) assert.equal(await page.locator(`.bifrost-download-options a[href$="/${name}"]`).count(), 1);
  await page.reload();
  await page.getByRole('status').filter({ hasText: 'Latest stable · browser-fixture' }).waitFor();
  assert.equal(requests, 1);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(await page.locator('.bifrost-pipeline-stages h3').allTextContents(), [
      'Version validation',
      'Automated tagging',
      'Build & package',
      'Sign & notarize',
      'Publish & distribute',
    ]);
    assert.equal(await page.locator('.screenshot-gallery img').count(), 5);
    await page.locator('.bifrost-download-menu summary').click();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: `/tmp/bifrost-release-${width}.png`, fullPage: false });
    await page.keyboard.press('Escape');
  }
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgentData', {
      configurable: true, value: { getHighEntropyValues: async () => ({ platform: 'macOS', bitness: '64' }) },
    });
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...args);
    };
  });
  await page.reload();
  await page.getByRole('status').filter({ hasText: 'Latest stable · browser-fixture' }).waitFor();
  assert.equal(await page.locator('.platform-match').count(), 0);
  assert.equal(await page.locator('.bifrost-download-options a').count(), 3);
  assert.match(await page.locator('.bifrost-download-options a').first().textContent(), /Apple Silicon[\s\S]*For M-series Macs/);
  await page.evaluate(() => localStorage.clear());
  await page.unrouteAll();
  await page.route('https://api.github.com/repos/GuerL/bifrost/releases/latest', route => route.fulfill({ status: 403, json: { message: 'Rate limited' } }));
  await page.reload();
  await page.getByRole('status').filter({ hasText: 'Latest version on GitHub' }).waitFor();
  await page.locator('.bifrost-download-menu summary').click();
  await page.getByText('Release details are temporarily unavailable.', { exact: false }).waitFor();
  assert.deepEqual(await page.locator('.bifrost-download-options a').evaluateAll(links => links.map(link => link.href)), Array(3).fill('https://github.com/GuerL/bifrost/releases/latest'));
  assert.equal(await page.locator('.platform-match').count(), 0);
  // Browser/renderer fixtures exercise UI behavior without requiring each OS.
  const macUA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
  const scenarios = [
    { name: 'Firefox Apple Silicon', ua: `${macUA} Firefox/145.0`, renderer: 'Apple M1', expected: 'Apple Silicon' },
    { name: 'Safari Apple Silicon', ua: `${macUA} Version/18.0 Safari/605.1.15`, renderer: 'Apple M3 Pro', expected: 'Apple Silicon' },
    { name: 'Chrome Apple Silicon', ua: `${macUA} Chrome/130.0`, hints: { platform: 'macOS', architecture: 'arm', bitness: '64' }, expected: 'Apple Silicon' },
    { name: 'Intel Mac', ua: macUA, renderer: 'Intel Iris OpenGL Engine', expected: 'macOS Intel' },
    { name: 'Windows x64', ua: 'Windows NT 10.0', hints: { platform: 'Windows', architecture: 'x86', bitness: '64' }, expected: 'Windows' },
    { name: 'Unknown Mac', ua: macUA, renderer: 'Apple GPU', unknownMac: true },
    { name: 'Unsupported Linux', ua: 'X11; Linux x86_64', renderer: 'Intel Iris' },
  ];
  for (const scenario of scenarios) {
    const context = await browser.newContext();
    await context.addInitScript(({ ua, hints, renderer }) => {
      Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true });
      Object.defineProperty(navigator, 'platform', { value: '', configurable: true });
      Object.defineProperty(navigator, 'userAgentData', { value: hints ? { getHighEntropyValues: async () => hints } : undefined, configurable: true });
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (!type.startsWith('webgl')) return original.call(this, type, ...args);
        return renderer ? {
          RENDERER: 123, getParameter: () => renderer,
          getExtension: name => name === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 123 } : null,
        } : null;
      };
    }, scenario);
    const fixturePage = await context.newPage();
    await fixturePage.route('https://api.github.com/repos/GuerL/bifrost/releases/latest', route => route.fulfill({ json: { tag_name: 'browser-fixture', draft: false, prerelease: false, assets: ['Bifrost_arm64.dmg', 'Bifrost_x64.dmg', 'Bifrost_x64-setup.exe'].map(asset) } }));
    await fixturePage.goto(`${base}/projects/bifrost/`);
    await fixturePage.getByRole('status').filter({ hasText: 'Latest stable · browser-fixture' }).waitFor();
    if (scenario.expected) {
      await fixturePage.locator('.platform-match').waitFor({ state: 'attached' });
      assert.equal(await fixturePage.locator('.platform-match').count(), 1, scenario.name);
      assert.ok((await fixturePage.locator('.bifrost-download-options a').first().textContent()).includes(scenario.expected), scenario.name);
    } else {
      assert.equal(await fixturePage.locator('.platform-match').count(), 0, scenario.name);
      assert.equal((await fixturePage.locator('.bifrost-download-options').textContent()).includes('For M-series Macs'), !!scenario.unknownMac, scenario.name);
    }
    assert.equal(await fixturePage.locator('.bifrost-download-options a').count(), 3, scenario.name);
    await context.close();
  }
  console.log('Bifrost release checks passed: installers, cache, API failure fallback, pipeline, gallery and responsive layout.');
} finally { await browser.close(); }
