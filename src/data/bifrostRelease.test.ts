import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRelease } from './bifrostRelease';
const asset = (name: string) => ({ name, browser_download_url: `https://github.com/GuerL/bifrost/releases/download/test/${name}` });
const release = (assets: unknown[]) => ({ tag_name: 'test-version', draft: false, prerelease: false, assets });
test('selects native installers, excluding updater archives and signatures', () => {
  const result = parseRelease(release(['Bifrost_aarch64.app.tar.gz', 'Bifrost_x64.app.tar.gz', 'latest.json', 'Bifrost_test_aarch64.dmg', 'Bifrost_test_x64.dmg', 'Bifrost_test_x64_en-US.msi', 'Bifrost_test_x64-setup.exe'].map(asset)));
  assert.equal(result.version, 'test-version');
  assert.match(result.downloads['mac-arm']!, /aarch64\.dmg$/);
  assert.match(result.downloads['mac-intel']!, /x64\.dmg$/);
  assert.match(result.downloads.windows!, /x64-setup\.exe$/);
});
test('uses MSI when EXE is absent and leaves missing platforms without invented URLs', () => {
  const result = parseRelease(release([asset('Bifrost_test_x64_en-US.msi')]));
  assert.match(result.downloads.windows!, /\.msi$/);
  assert.equal(result.downloads['mac-arm'], undefined);
});
test('rejects drafts, prereleases, malformed metadata and untrusted asset URLs', () => {
  for (const value of [null, {}, { ...release([]), draft: true }, { ...release([]), prerelease: true }]) assert.throws(() => parseRelease(value));
  assert.deepEqual(parseRelease(release([{ name: 'Bifrost_x64.dmg', browser_download_url: 'https://example.com/installer' }])).downloads, {});
});
