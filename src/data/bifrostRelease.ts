export const releasesUrl = 'https://github.com/GuerL/bifrost/releases/latest';
export const releaseApi = 'https://api.github.com/repos/GuerL/bifrost/releases/latest';
export const releaseCacheKey = 'bifrost-release-v1';
const cacheLifetime = 15 * 60 * 1000;
export const platforms = [
  { id: 'mac-arm', label: 'macOS Apple Silicon', architecture: 'ARM64', pattern: /(?:^|[_-])(?:aarch64|arm64)\.dmg$/i },
  { id: 'mac-intel', label: 'macOS Intel', architecture: 'x64', pattern: /(?:^|[_-])(?:x64|x86_64)\.dmg$/i },
  { id: 'windows', label: 'Windows', architecture: 'x64', pattern: /(?:^|[_-])(?:x64|x86_64)(?:[-_]setup)?\.exe$/i },
] as const;
export interface ReleaseData { version: string; downloads: Partial<Record<typeof platforms[number]['id'], string>> }
function assetUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try { const url = new URL(value); return url.origin === 'https://github.com' && !url.username && !url.password && url.pathname.startsWith('/GuerL/bifrost/releases/download/'); } catch { return false; }
}
export function parseRelease(value: unknown): ReleaseData {
  if (!value || typeof value !== 'object') throw new Error('Invalid release');
  const data = value as Record<string, unknown>;
  if (data.draft !== false || data.prerelease !== false || typeof data.tag_name !== 'string' || !data.tag_name.trim() || !Array.isArray(data.assets)) throw new Error('Invalid stable release');
  const assets = data.assets.filter((asset): asset is { name: string; browser_download_url: string } => !!asset && typeof asset.name === 'string' && assetUrl(asset.browser_download_url));
  const downloads: ReleaseData['downloads'] = {};
  for (const platform of platforms) {
    const asset = assets.find(asset => platform.pattern.test(asset.name)) ?? (platform.id === 'windows' ? assets.find(asset => /(?:^|[_-])(?:x64|x86_64)(?:[_-][a-z]{2}-[a-z]{2})?\.msi$/i.test(asset.name)) : undefined);
    if (asset) downloads[platform.id] = asset.browser_download_url;
  }
  return { version: data.tag_name, downloads };
}
let pending: Promise<ReleaseData> | undefined;
export function loadRelease(): Promise<ReleaseData> {
  if (pending) return pending;
  pending = (async () => {
    try {
      const cached = JSON.parse(localStorage.getItem(releaseCacheKey) ?? 'null');
      const age = Date.now() - cached?.timestamp;
      if (age >= 0 && age < cacheLifetime) return parseRelease(cached.data);
    } catch { /* Storage may be unavailable or corrupt. */ }
    const response = await fetch(releaseApi, { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Release metadata unavailable');
    const data: unknown = await response.json();
    const release = parseRelease(data);
    try { localStorage.setItem(releaseCacheKey, JSON.stringify({ timestamp: Date.now(), data })); } catch { /* Downloads still work without storage. */ }
    return release;
  })().finally(() => { pending = undefined; });
  return pending;
}
