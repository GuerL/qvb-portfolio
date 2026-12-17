# Quentin Van Bever — portfolio

Existing React / TypeScript / Vite portfolio deployed at **https://qvb.dev**. Custom CSS, static hosting and isolated Docker deployment; no backend or database. Project enhancements retain the site's visual identity and existing sections.

## Development and checks

Node 24 and npm are required.

```sh
npm ci
npm run dev
npm run lint
npm test
npm run build
npm run preview
```

Development: http://127.0.0.1:5173. Build output: `dist/`. The preview server is for local checks only.

With the development server running and Google Chrome installed:

```sh
node scripts/browser-check.mjs
node scripts/project-check.mjs
```

The first checks existing sections, project routes, filters, mobile navigation and reduced motion. The second injects test-only links and images in the browser to check CTA variants, the gallery, keyboard navigation, modal focus containment/restoration and responsive layouts. No fixtures are saved in product configuration. Review screenshots are written to `/tmp`.

## Centralized project configuration

Edit `src/data/portfolio.ts`. Each project has `id`, `slug`, `name`, `tagline`, `description`, `status`, `technologies`, `features`, `technicalHighlights`, `screenshots`, and optional `liveUrl`, `websiteUrl`, `githubUrl`, `downloadUrl`, `thumbnail`, and `release`.

Edit `src/data/projectLinks.ts` to configure destinations for every project. Empty live/download URLs show visible disabled Play Now / Download buttons with a configuration message. Only valid HTTPS URLs without embedded credentials become clickable; missing GitHub/Website URLs remain omitted. Verify destinations before adding them. Only configure `githubUrl` if the repository is public. Public URLs belong in `src/data/projectLinks.ts`; no environment variables are necessary for them.

- Scopa Online / WhateverPeaks: `liveUrl` renders **Play Now** prominently on cards and detail pages.
- Bifrost: `downloadUrl` renders **Download**; the hero platform dropdown retrieves the latest stable release from GitHub’s public API and matches macOS ARM64/x64 DMGs and Windows x64 EXE installers (MSI fallback). Metadata is cached in browser storage for 15 minutes; unavailable metadata or missing installers link to official GitHub Releases. No API token or fixed version is used. The latest version appears beside the availability status and AGPL-3.0 license. Explicit browser OS/architecture hints prioritize a matching installer; ambiguous or unavailable hints leave a neutral platform order, with all alternatives always accessible. The sidebar retains platform and stack information without a duplicate download panel. The pipeline showcase follows `.github/workflows/auto-tag.yml`, `version-check.yml`, and `release.yml` in `GuerL/bifrost`. Run `node scripts/bifrost-release-check.mjs` against preview to check downloads, caching, failures, and responsive layout.
- FamilyList: shows status; no launch/download controls unless a real URL is configured.
- EchoCue: details and an optional public repository link; no inferred download.

Update `status` and deployment notes together after verifying availability. The status remains conservative while no public distribution is configured. Reconnection and real-time synchronization coverage should only be claimed after implementation is confirmed.

Contact links remain configurable in `profile`. Never commit private infrastructure endpoints or credentials. `VITE_` values become public build inputs.

## Local screenshots

Store original application captures in:

```text
public/images/projects/bifrost/
public/images/projects/scopa/
public/images/projects/whateverpeaks/
public/images/projects/familylist/
public/images/projects/echocue/
```

No real application screenshots were supplied with this repository. Existing illustrations remain labeled; they are not screenshots. The empty directories are intentional.

Prefer optimized WebP or AVIF. PNG/JPEG are supported when appropriate. Avoid private data in captures. Measure the image's actual dimensions and configure each entry:

```ts
screenshots: [
  {
    src: '/images/projects/bifrost/requests.webp',
    alt: 'Bifrost request editor showing the response to an HTTP request',
    caption: 'Request editing and response inspection',
    order: 0,
    width: 1600,
    height: 1000,
  },
],
```

This is a schema example, not a shipped screenshot. Only add the entry after placing the actual file. Positive intrinsic dimensions reserve space before loading. Captions are optional; accessible alt text and display order are required. Images are sorted by order without mutating configuration. The first ordered screenshot becomes the detail hero; an optional `thumbnail` with the same schema selects the card visual. Without media, existing labeled illustrations remain.

The gallery uses lazy-loaded local images and a native modal dialog. Click a thumbnail to expand, use previous/next buttons or left/right arrows, and press Escape to close. Focus stays within the modal and returns to its trigger. Single-image galleries disable previous/next controls. Screenshots cannot reference remote hosts or traversal paths. Invalid media entries are omitted, and configured file existence is checked by tests.

Vite copies `public/` into `dist/`; Docker copies all of `dist/` into Nginx. Rebuild after adding assets. Nginx serves WebP, AVIF, PNG and JPEG directly with real missing-file 404 responses.

## Docker development

For a local container build, use the base Compose file. The external
`apps-network` must exist. On a development machine, create it with
`docker network create apps-network` if it is missing.

```sh
docker compose config --quiet
docker compose up -d --build portfolio
curl -fsS http://127.0.0.1:8085/healthz
```

The Dockerfile builds with Node 24, `npm ci`, and `VITE_SITE_URL=https://qvb.dev`
by default. The SEO canonical origin is fixed in `src/data/seo.ts`. See [SEO.md](SEO.md)
and [deployment caching](deploy/CACHING.md) for site and cache verification.

## Publishing a Docker release

1. Merge the changes into `main` and wait for **Portfolio checks** to succeed
   on the exact commit you intend to release.
2. Publish a GitHub Release for that commit with a stable `vMAJOR.MINOR.PATCH`
   tag. For the first release, run the following from an updated checkout using
   an authenticated GitHub CLI session with release creation access.

   ```sh
   git fetch origin main
   release_commit=$(git rev-parse origin/main)
   gh run list --repo GuerL/qvb-portfolio --workflow ci.yml --branch main --event push --commit "$release_commit"
   # Continue after the matching Portfolio checks run succeeds.
   gh release create v1.0.0 --repo GuerL/qvb-portfolio --target "$release_commit" --generate-notes
   ```

3. Wait for **Publish Docker image** to succeed in GitHub Actions. A draft,
   prerelease, or non-stable tag is ineligible. A tag push alone does not publish
   an image. If a release was created by automation with `GITHUB_TOKEN`, or if
   publication ran before CI passed, dispatch publishing from `main` after CI is
   green.

   ```sh
   gh workflow run docker-release.yml --repo GuerL/qvb-portfolio --ref main -f tag=v1.0.0
   ```

The workflow reuses the successful default-branch CI run and its cached Docker
layers. One `linux/amd64` build publishes
`ghcr.io/guerl/qvb-portfolio:v1.0.0` and
`ghcr.io/guerl/qvb-portfolio:sha-<full-commit-sha>`. After publishing those tags,
the workflow promotes the same digest to `stable` if its version is at least as
high as the current stable version. Publication runs are serialized so an
older release can be published for rollback without moving `stable` backward.
Use the digest from the workflow summary or the GitHub package page to pin
an exact image. Use a new version for each new release commit and keep the
digests needed for rollbacks in GHCR.

Publishing uses the repository's `GITHUB_TOKEN` and leaves package visibility
under GitHub's package settings. New GHCR packages start private. If a package
already exists, grant this repository write access under **Manage Actions
access** in the package settings when necessary.
[GitHub token event behavior](https://docs.github.com/en/actions/concepts/security/github_token)
and [GHCR package access](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry).

## Production deployment

On the Ubuntu Docker host, update the existing deployment checkout so it
contains both Compose files. Use the Docker Compose plugin with support for
`!reset`. Keep the existing `.env` and external
`apps-network`. The override retains project and container name
`qvb-portfolio`, service `portfolio`, network alias, port `8085:8080`, runtime
hardening, and logging limits. The published image supplies the Nginx
`/healthz` healthcheck. The existing tunnel can continue using
`http://qvb-portfolio:8080` on the shared network or port 8085 on the host.

For a private image, grant a dedicated GitHub account read access to the
package, directly or through repository inheritance. Create a classic personal
access token for that account with only `read:packages`. Log in as the same
Ubuntu user that runs Docker Compose. Paste the token at the hidden prompt,
and use Docker's credential store where configured. Public images can be
pulled anonymously.

```sh
docker login ghcr.io -u YOUR_GITHUB_PULL_ACCOUNT
```

To deploy the first published image, leave `PORTFOLIO_IMAGE` unset in the
shell and `.env` to use `stable`.

```sh
docker compose -f compose.yaml -f compose.production.yaml config --quiet
docker compose -f compose.yaml -f compose.production.yaml pull portfolio &&
  docker compose -f compose.yaml -f compose.production.yaml up -d --no-build --pull never --wait portfolio
docker compose -f compose.yaml -f compose.production.yaml ps portfolio
curl -fsS http://127.0.0.1:8085/healthz
```

To roll back, set `PORTFOLIO_IMAGE` to a previous release tag or to its full
immutable digest and run the same pull, up, and health commands.

```sh
export PORTFOLIO_IMAGE=ghcr.io/guerl/qvb-portfolio:v1.0.0
# For an exact rollback, use ghcr.io/guerl/qvb-portfolio@sha256:<full-digest>.
docker compose -f compose.yaml -f compose.production.yaml pull portfolio &&
  docker compose -f compose.yaml -f compose.production.yaml up -d --no-build --pull never --wait portfolio
curl -fsS http://127.0.0.1:8085/healthz
```

Keep the override in the deployment environment for as long as the rollback
should remain pinned. Remove it from both the shell and `.env` to follow
`stable` again. The future centralized `qvb-deploy` service can monitor the
stable digest and apply the same pull, Compose update, and health verification
on the production host. GitHub Actions handles image publication.

After deploying media, verify actual direct URLs, for example:

```sh
curl --fail --head https://qvb.dev/images/projects/bifrost/requests.webp
```

Substitute an actual configured filename. Check the content type, load the image in a browser and verify all configured live/download links. Post-deployment verification requires the real screenshots and access to the updated deployment; local tests do not imply the public site has been updated.

## Architecture

- `src/data/portfolio.ts`: project/contact configuration, link/action selection and local-media validation.
- `src/components/ProjectActions.tsx`: shared card/detail CTA styles and safe external links.
- `src/components/ScreenshotGallery.tsx`: responsive gallery and keyboard-accessible native dialog.
- `src/components/ProjectVisual.tsx`: original labeled fallback illustrations.
- `src/App.tsx`: existing sections, project pages and release/media presentation.
- `src/styles.css`: existing design and additive project/gallery styles.
- `scripts/metadata.mjs`: per-route metadata, canonical links, sitemap, robots and 404.
- `deploy/nginx.conf`: static route serving, security headers, media types and health endpoint.

Known routes have individual generated HTML entry files containing the existing React content, rendered at build time and hydrated in the browser. Unknown routes return HTTP 404 with the custom page. A future API should be a separate Java / Spring Boot service; none is needed for these improvements.

## Validation

Build, lint and tests validate the frontend and configuration. Browser checks cover the existing portfolio and optional screenshot/CTA states without publishing test data. An isolated test Docker image was built and tested on apps-network without replacing the running portfolio. Production Nginx configuration, routes, health and local static-image serving were checked. Actual application screenshots/URLs are still required before their public availability can be verified.

## Missing-button fix

The previous action selector omitted missing URLs, and the component returned null for empty actions. Cards now always have an action area. Scopa and WhateverPeaks show Play Now, and Bifrost shows Download, even before destinations are populated. Disabled actions have an adjacent explanation; repository links appear only when configured. FamilyList/EchoCue show a truthful availability note if no public links exist.

No project application, release or repository URLs were found in source, environment examples or documentation. The Git remote points to the portfolio repository, which is not a destination for the other projects. Populate `projectLinks.scopa.liveUrl`, `projectLinks.whateverpeaks.liveUrl`, `projectLinks.bifrost.downloadUrl`, and any project's `githubUrl`; Bifrost's `websiteUrl` is optional.

Run `npm run dev` and open http://127.0.0.1:5173/#projects to see the buttons immediately. Run `node scripts/action-check.mjs` against a dev or preview server to validate unconfigured actions; `node scripts/project-check.mjs` against the dev server tests enabled actions and gallery states with browser-only fixtures. Publish a new Docker release and deploy it for qvb.dev to receive the changes.
