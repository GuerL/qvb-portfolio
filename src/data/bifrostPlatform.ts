// Legacy Mac user agents report Intel even on Apple Silicon. Only use explicit
// architecture hints; unavailable, mobile and ambiguous platforms stay neutral.
interface PlatformHints {
  userAgent?: string;
  userAgentData?: { getHighEntropyValues?: (hints: string[]) => Promise<{ platform?: string; architecture?: string; bitness?: string }> };
}
export async function detectPlatform(source: PlatformHints): Promise<string | undefined> {
  try {
    const hints = await source.userAgentData?.getHighEntropyValues?.(['platform', 'architecture', 'bitness']);
    if (hints?.bitness !== '64') return undefined;
    if (hints.platform === 'macOS') {
      if (hints.architecture === 'arm') return 'mac-arm';
      if (hints.architecture === 'x86') return 'mac-intel';
    }
    if (hints.platform === 'Windows' && hints.architecture === 'x86') return 'windows';
  } catch { /* Client hints may be blocked by browser policy. */ }
  return undefined;
}
