import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Download, GitBranch, Github } from 'lucide-react';
import { loadRelease, platforms, releasesUrl, type ReleaseData } from '../data/bifrostRelease';
import { detectPlatform, type DetectedPlatform } from '../data/bifrostPlatform';

// Apple brand silhouette from Simple Icons (CC0); Windows uses its four-pane mark.
// Lucide supplies the action icons; its Apple icon represents fruit, not the brand.
function PlatformIcon({ windows }: { windows: boolean }) {
  return <svg className="bifrost-platform-icon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d={windows ? 'M2 2h9v9H2Zm11 0h9v9h-9ZM2 13h9v9H2Zm11 0h9v9h-9Z' : 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701'}/>
  </svg>;
}

export function BifrostHeroRelease() {
  const [state, setState] = useState<{ release?: ReleaseData; loading: boolean }>({ loading: true });
  const [preferred, setPreferred] = useState<DetectedPlatform>();
  const dropdown = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    let active = true;
    loadRelease().then(release => { if (active) setState({ release, loading: false }); }, () => { if (active) setState({ loading: false }); });
    detectPlatform(navigator).then(platform => { if (active) setPreferred(platform); });
    const close = (event: PointerEvent) => {
      if (event.target instanceof Node && !dropdown.current?.contains(event.target) && dropdown.current) dropdown.current.open = false;
    };
    document.addEventListener('pointerdown', close);
    return () => { active = false; document.removeEventListener('pointerdown', close); };
  }, []);
  const recommended = platforms.find(platform => platform.id === preferred && state.release?.downloads[platform.id])?.id;
  const ordered = [...platforms].sort((a, b) => Number(b.id === recommended) - Number(a.id === recommended));
  return <>
    <div className="bifrost-release-meta"><span className="status"><i/>Available now</span><span className="bifrost-version" role="status">{state.release ? `Latest stable · ${state.release.version}` : state.loading ? 'Checking latest version…' : 'Latest version on GitHub'}</span><a href="https://github.com/GuerL/bifrost/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">AGPL-3.0 · Open source</a></div>
    <div className="actions bifrost-hero-actions">
      <details className="bifrost-download-menu" ref={dropdown} onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }} onKeyDown={event => {
        const details = event.currentTarget;
        const summary = details.querySelector('summary');
        if (event.key === 'Escape') { details.open = false; summary?.focus(); event.preventDefault(); }
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault(); details.open = true;
          const links = [...details.querySelectorAll<HTMLAnchorElement>('a')];
          const index = links.indexOf(document.activeElement as HTMLAnchorElement);
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1 : event.key === 'ArrowDown' ? (index + 1) % links.length : (index <= 0 ? links.length : index) - 1;
          links[next]?.focus();
        }
      }}>
        <summary className="button primary"><Download size={16} aria-hidden="true"/>Download<ChevronDown size={16} aria-hidden="true"/></summary>
        <div className="bifrost-download-options"><p>Choose your platform</p>{ordered.map(platform => {
          const href = state.release?.downloads[platform.id];
          return <a key={platform.id} href={href ?? releasesUrl} target="_blank" rel="noopener noreferrer"><PlatformIcon windows={platform.id === 'windows'}/><span className="bifrost-platform-copy">{platform.label}<small><span>{platform.architecture}{preferred === 'mac-unknown' && platform.id === 'mac-arm' ? ' · For M-series Macs' : ''} · {href ? 'Download installer' : 'View on GitHub Releases'}</span>{recommended === platform.id && <span className="platform-match">Recommended</span>}</small></span>{href ? <Download className="bifrost-row-action" size={14} strokeWidth={1.6} aria-hidden="true"/> : <ArrowUpRight className="bifrost-row-action" size={14} strokeWidth={1.6} aria-hidden="true"/>}</a>;
        })}{!state.loading && !state.release && <p>Release details are temporarily unavailable. Downloads are available on GitHub Releases.</p>}</div>
      </details>
      <a className="button secondary" href="https://github.com/GuerL/bifrost" target="_blank" rel="noopener noreferrer"><Github size={16}/>GitHub</a>
      <a className="bifrost-release-link" href={releasesUrl} target="_blank" rel="noopener noreferrer">Release notes & all downloads <ArrowUpRight size={14}/></a>
    </div>
  </>;
}
const stages = [
  ['Version validation', 'Automated pull request checks ensure version consistency before merging.'],
  ['Automated tagging', 'Eligible version changes merged into main create a Git tag and dispatch the release workflow.'],
  ['Build & package', 'Native Tauri builds for macOS ARM64, macOS x64 and Windows x64.'],
  ['Sign & notarize', 'macOS code signing and Apple notarization.'],
  ['Publish & distribute', 'GitHub Releases, updater metadata and platform-aware portfolio downloads.'],
];
export function BifrostPipeline() {
  return <section className="bifrost-pipeline" aria-labelledby="pipeline-title">
    <div className="eyebrow"><GitBranch size={16}/> GITHUB ACTIONS</div>
    <h2 id="pipeline-title">From pull request to release</h2>
    <p>A fully automated CI/CD pipeline, from pull request validation to cross-platform distribution.</p>
    <ol className="bifrost-pipeline-stages">
      {stages.map(([title, description], index) => <li key={title}>
        <span className="pipeline-number" aria-hidden="true">0{index + 1}</span>
        <div><h3>{title}</h3><p>{description}</p></div>
      </li>)}
    </ol>
    <a className="button secondary" href="https://github.com/GuerL/bifrost/actions" target="_blank" rel="noopener noreferrer">View GitHub Actions <ArrowUpRight size={16}/></a>
  </section>;
}
