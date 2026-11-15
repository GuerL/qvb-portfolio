import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectPlatform, readWebGLRenderer } from './bifrostPlatform';
const firefoxMac = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:145.0) Gecko/20100101 Firefox/145.0', platform: 'MacIntel' };
const safariMac = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', platform: 'MacIntel' };
const hints = (platform: string, architecture?: string, bitness = '64') => ({ userAgentData: { getHighEntropyValues: async () => ({ platform, architecture, bitness }) } });

test('Firefox and Safari on Apple Silicon use explicit GPU evidence despite Intel user agents', async () => {
  assert.equal(await detectPlatform(firefoxMac, () => 'Apple M1'), 'mac-arm');
  assert.equal(await detectPlatform(safariMac, () => 'Apple M4 Pro'), 'mac-arm');
  assert.equal(await detectPlatform(firefoxMac, () => 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Max, Unspecified Version)'), 'mac-arm');
});
test('Chrome on Apple Silicon prefers Client Hints and does not probe WebGL', async () => {
  assert.equal(await detectPlatform({ ...firefoxMac, ...hints('macOS', 'arm') }, () => { throw new Error('Must not probe'); }), 'mac-arm');
});
test('Intel Macs use explicit Client Hints or integrated Intel GPU evidence', async () => {
  assert.equal(await detectPlatform(hints('macOS', 'x86')), 'mac-intel');
  for (const renderer of ['Intel Iris OpenGL Engine', 'Intel(R) UHD Graphics 630', 'Intel HD Graphics 4000 OpenGL Engine']) {
    assert.equal(await detectPlatform(safariMac, () => renderer), 'mac-intel');
  }
});
test('Windows x64 uses Client Hints; unsupported OSes and Windows ARM are not recommended', async () => {
  assert.equal(await detectPlatform(hints('Windows', 'x86')), 'windows');
  for (const [os, arch] of [['Windows', 'arm'], ['Linux', 'x86'], ['Android', 'arm']]) {
    assert.equal(await detectPlatform(hints(os, arch), () => 'Apple M1'), undefined);
  }
  assert.equal(await detectPlatform({ userAgent: 'X11; Linux x86_64' }, () => 'Intel Iris'), undefined);
});
test('ambiguous macOS architecture stays unknown, never inferred from MacIntel or Intel Mac OS X', async () => {
  for (const renderer of [undefined, 'Apple GPU', 'Apple', 'WebKit WebGL', 'AMD Radeon Pro 5500M', 'NVIDIA GeForce', 'Apple M1 Software Renderer', 'Intel Iris / Apple M1']) {
    assert.equal(await detectPlatform(firefoxMac, () => renderer), 'mac-unknown');
  }
  assert.equal(await detectPlatform({ platform: 'MacIntel' }, () => undefined), 'mac-unknown');
  assert.equal(await detectPlatform(hints('macOS'), () => undefined), 'mac-unknown');
  assert.equal(await detectPlatform({}, () => 'Apple M1'), undefined);
});
test('blocked Client Hints and unavailable WebGL fail gracefully', async () => {
  const blocked = { ...firefoxMac, userAgentData: { getHighEntropyValues: async () => { throw new Error('blocked'); } } };
  assert.equal(await detectPlatform(blocked, () => 'Apple M3'), 'mac-arm');
  assert.equal(await detectPlatform(blocked, () => { throw new Error('WebGL disabled'); }), 'mac-unknown');
});
test('mobile devices including iPad desktop mode never receive a desktop recommendation', async () => {
  assert.equal(await detectPlatform({ ...hints('macOS', 'arm'), userAgent: 'iPad' }), undefined);
  assert.equal(await detectPlatform({ ...safariMac, maxTouchPoints: 5 }, () => 'Apple M1'), undefined);
  assert.equal(await detectPlatform({ userAgentData: { mobile: true } }), undefined);
});
test('WebGL probe reads the debug renderer and releases its context', () => {
  let released = false;
  const gl = {
    getExtension: (name: string) => name === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 123 } : { loseContext: () => { released = true; } },
    getParameter: (key: number) => { assert.equal(key, 123); return 'Apple M1'; },
  };
  assert.equal(readWebGLRenderer(() => ({ getContext: () => gl }) as unknown as HTMLCanvasElement), 'Apple M1');
  assert.equal(released, true);
});
test('WebGL probe handles absent contexts, blocked extensions, and exceptions', () => {
  assert.equal(readWebGLRenderer(() => ({ getContext: () => null }) as unknown as HTMLCanvasElement), undefined);
  assert.equal(readWebGLRenderer(() => { throw new Error('blocked'); }), undefined);
  const gl = { RENDERER: 123, getExtension: () => null, getParameter: () => 'WebKit WebGL' };
  assert.equal(readWebGLRenderer(() => ({ getContext: () => gl }) as unknown as HTMLCanvasElement), 'WebKit WebGL');
});
