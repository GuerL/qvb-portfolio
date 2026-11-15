import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectPlatform } from './bifrostPlatform';
test('prioritizes only explicit supported OS and architecture hints', async () => {
  for (const [platform, architecture, expected] of [['macOS', 'arm', 'mac-arm'], ['macOS', 'x86', 'mac-intel'], ['Windows', 'x86', 'windows'], ['Windows', 'arm', undefined], ['Linux', 'x86', undefined]]) {
    assert.equal(await detectPlatform({ userAgentData: { getHighEntropyValues: async () => ({ platform, architecture, bitness: '64' }) } }), expected);
  }
});
test('leaves ambiguous Macs, mobile devices, missing or blocked hints neutral', async () => {
  assert.equal(await detectPlatform({ userAgent: 'Macintosh; Intel Mac OS X' }), undefined);
  assert.equal(await detectPlatform({}), undefined);
  assert.equal(await detectPlatform({ userAgentData: { mobile: true, getHighEntropyValues: async () => ({ platform: 'Windows', architecture: 'x86', bitness: '64' }) } }), undefined);
  assert.equal(await detectPlatform({ userAgentData: { getHighEntropyValues: async () => ({ platform: 'Windows', architecture: 'x86' }) } }), undefined);
  assert.equal(await detectPlatform({ userAgentData: { getHighEntropyValues: async () => { throw new Error('blocked'); } } }), undefined);
});
