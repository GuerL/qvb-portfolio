# Bifrost production recommendation investigation

Verified on 2026-11-15. The root cause was the Nginx Content-Security-Policy:
`connect-src` allowed only self and analytics.qvb.dev, blocking the request to
`https://api.github.com/repos/GuerL/bifrost/releases/latest`.

The badge requires a confidently detected platform **and** an available matching
installer. Detection succeeded, but the blocked release request left no installer
metadata, so the dropdown correctly fell back to GitHub Releases without a badge.
Vite development and preview do not send the Nginx CSP and therefore worked.

## Evidence

- A fresh Chrome context on qvb.dev reported macOS, arm, 64 through Client Hints
  and `ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Pro, Unspecified Version)`
  through WebGL, matching development and preview. Its console explicitly reported
  that CSP blocked the GitHub API fetch; the release label fell back to
  `Latest version on GitHub` and no release metadata was cached.
- Live HTML returned `Cache-Control: no-cache, must-revalidate` and Cloudflare
  `CF-Cache-Status: DYNAMIC`. The deployed hashed JavaScript matched the local
  production build byte-for-byte after normalizing the random deployment UUID.
  Stale bundles and production-only optimization were not the cause.
- The live CSP and Permissions-Policy matched `deploy/nginx.conf`. The latter
  restricts camera, microphone and geolocation, not Client Hints or WebGL.
  Detection is unconditional in the React effect, with no development-mode guard.
- A fresh Docker build reproduced the failure without Cloudflare. Rebuilding
  after the CSP fix invalidated the Nginx configuration COPY layer normally;
  Docker caching was not responsible. No cache purge or no-cache build is needed.
- The new browser regression failed against the original Docker image and passed
  after allowing `https://api.github.com` in `connect-src`. It exercises delayed
  Client Hints and release responses, Firefox-style WebGL fallback without Client
  Hints, rejected hints, ambiguous GPUs, API failure and missing installers.
  Firefox behavior is represented by fixtures, not a native Firefox browser run.
- Native Chrome with the live API, and Chrome with Client Hints disabled using
  real WebGL, both showed the ARM64 badge in development, preview and the fixed
  Docker image. Existing unit, dropdown/download and cache checks also passed.

## Regression check

CI runs this against the built Nginx container, preserving actual CSP enforcement
while supplying deterministic GitHub API responses:

```sh
PORTFOLIO_PREVIEW_URL=http://127.0.0.1:18080 node scripts/bifrost-platform-check.mjs
```

Rebuild and recreate the deployed container to apply the Nginx header change.
No Cloudflare configuration change is required by the observed responses. The
fix does not change detection confidence rules, download URLs, or dropdown design.
