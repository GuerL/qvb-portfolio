interface PlatformHints {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  userAgentData?: { platform?: string; mobile?: boolean; getHighEntropyValues?: (hints: string[]) => Promise<{ platform?: string; architecture?: string; bitness?: string }> };
}
export type DetectedPlatform = 'mac-arm' | 'mac-intel' | 'mac-unknown' | 'windows';

// Best effort only: privacy settings may block WebGL or expose a generic renderer.
// No pixels are drawn or read, and the temporary context is released immediately.
export function readWebGLRenderer(createCanvas = () => document.createElement('canvas')): string | undefined {
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try {
    const canvas = createCanvas();
    gl = canvas.getContext('webgl') ?? canvas.getContext('webgl2');
    if (!gl) return undefined;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer: unknown = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    return typeof renderer === 'string' ? renderer : undefined;
  } catch {
    return undefined;
  } finally {
    try { gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* Context already lost or extension unavailable. */ }
  }
}

export async function detectPlatform(source: PlatformHints, readRenderer = readWebGLRenderer): Promise<DetectedPlatform | undefined> {
  const ua = source.userAgent ?? '';
  // iPad desktop browsing can report MacIntel. Never recommend a desktop installer.
  if (source.userAgentData?.mobile || /iPad|iPhone|iPod|Android/i.test(ua) || (source.platform === 'MacIntel' && (source.maxTouchPoints ?? 0) > 1)) return undefined;
  let os = source.userAgentData?.platform;
  let architecture: string | undefined;
  let bitness: string | undefined;
  try {
    const hints = await source.userAgentData?.getHighEntropyValues?.(['platform', 'architecture', 'bitness']);
    os = hints?.platform || os;
    architecture = hints?.architecture;
    bitness = hints?.bitness;
  } catch { /* Continue with OS and GPU evidence when Client Hints are blocked. */ }
  if (!os) {
    if (/Windows/i.test(ua)) os = 'Windows';
    else if (/Macintosh|Mac OS X/i.test(ua) || /^Mac/i.test(source.platform ?? '')) os = 'macOS';
  }
  if (os === 'Windows') return architecture === 'x86' && bitness === '64' ? 'windows' : undefined;
  if (os !== 'macOS') return undefined;
  if (bitness === '64') {
    if (architecture === 'arm') return 'mac-arm';
    if (architecture === 'x86') return 'mac-intel';
  }
  // MacIntel and Intel Mac OS X identify macOS, not its CPU architecture.
  // Apple GPU, AMD/NVIDIA (possibly external), software and virtual renderers
  // are deliberately ambiguous. Only explicit chip-family evidence is accepted.
  try {
    const renderer = readRenderer() ?? '';
    if (!/software|swiftshader|llvmpipe|virtual/i.test(renderer)) {
      const appleSilicon = /\bApple\s+M\d+\b/i.test(renderer);
      const intelGpu = /\bIntel\b.*\b(?:HD|UHD|Iris|Graphics)\b/i.test(renderer);
      if (appleSilicon && !intelGpu) return 'mac-arm';
      if (intelGpu && !appleSilicon) return 'mac-intel';
    }
  } catch { /* GPU probing must never prevent access to the download menu. */ }
  return 'mac-unknown';
}
