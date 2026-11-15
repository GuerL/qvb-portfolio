import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';

// Run against production Nginx: Vite preview does not send its security headers.
const base = process.env.PORTFOLIO_PREVIEW_URL || 'http://127.0.0.1:18080';
const api = 'https://api.github.com/repos/GuerL/bifrost/releases/latest';
const names = ['Bifrost_arm64.dmg', 'Bifrost_x64.dmg', 'Bifrost_x64-setup.exe'];
const scenarios = [
  { name: 'Chrome Client Hints', architecture: 'arm', expected: 'Apple Silicon' },
  { name: 'Firefox WebGL fallback', renderer: 'Apple M4 Pro', expected: 'Apple Silicon' },
  { name: 'blocked hints with Intel GPU', architecture: 'blocked', renderer: 'Intel Iris OpenGL Engine', expected: 'macOS Intel' },
  { name: 'ambiguous GPU', renderer: 'Apple GPU' },
  { name: 'unavailable release', architecture: 'arm', failed: true },
  { name: 'missing matching installer', architecture: 'arm', missing: true },
];
const browser = await chromium.launch();
try {
  for (const scenario of scenarios) {
    const context = await browser.newContext();
    await context.addInitScript(({ architecture, renderer }) => {
      Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' });
      Object.defineProperty(navigator, 'platform', { value: 'MacIntel' });
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 0 });
      Object.defineProperty(navigator, 'userAgentData', { value: architecture ? {
        platform: 'macOS', getHighEntropyValues: async () => {
          await new Promise(resolve => setTimeout(resolve, 100));
          if (architecture === 'blocked') throw new Error('Client Hints blocked');
          return { platform: 'macOS', architecture, bitness: '64' };
        },
      } : undefined });
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (!type.startsWith('webgl')) return original.call(this, type, ...args);
        return renderer ? {
          RENDERER: 123, getParameter: () => renderer,
          getExtension: name => name === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 123 } : null,
        } : null;
      };
    }, scenario);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let requests = 0;
    await page.route(api, async route => {
      requests++;
      await new Promise(resolve => setTimeout(resolve, 150));
      await route.fulfill({
        status: scenario.failed ? 403 : 200,
        headers: { 'access-control-allow-origin': '*' },
        json: {
          tag_name: 'platform-fixture', draft: false, prerelease: false,
          assets: names.filter(name => !scenario.missing || !name.includes('arm64')).map(name => ({
            name, browser_download_url: `https://github.com/GuerL/bifrost/releases/download/platform-fixture/${name}`,
          })),
        },
      });
    });
    const response = await page.goto(`${base}/projects/bifrost/`);
    assert.equal(response.status(), 200);
    assert.ok(response.headers()['content-security-policy'], 'Test requires production CSP');
    await page.locator('.bifrost-download-menu summary').click();
    await expect(page.locator('.bifrost-version')).toHaveText(scenario.failed ? 'Latest version on GitHub' : 'Latest stable · platform-fixture');
    assert.equal(requests, 1, `${scenario.name}: browser must reach the API under production CSP`);
    const badge = page.locator('.platform-match');
    await expect(badge).toHaveCount(scenario.expected ? 1 : 0);
    if (scenario.expected) await expect(page.locator('.bifrost-download-options a').first()).toContainText(scenario.expected);
    await expect(page.locator('.bifrost-download-options a')).toHaveCount(3);
    if (scenario.failed) {
      assert.deepEqual(await page.locator('.bifrost-download-options a').evaluateAll(links => links.map(link => link.href)), Array(3).fill('https://github.com/GuerL/bifrost/releases/latest'));
    }
    assert.deepEqual(errors, [], scenario.name);
    await context.close();
  }
  console.log('Production CSP, asynchronous Client Hints, WebGL fallback and safe recommendation failures passed.');
} finally {
  await browser.close();
}
