import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Download, GitBranch, Github } from 'lucide-react';
import { loadRelease, platforms, releasesUrl, type ReleaseData } from '../data/bifrostRelease';
import { detectPlatform } from '../data/bifrostPlatform';

function PlatformIcon({ windows }: { windows: boolean }) {
  return <svg className="bifrost-platform-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {windows ? <><path d="m3 5 7-1v7H3Zm11-1.5L21 2v9h-7ZM3 14h7v7l-7-1Zm11 0h7v9l-7-1.5Z"/></> : <><path d="M12 7c-1.7 0-2.6-1-4.4-.7C4.5 6.8 3 9.4 3.5 12.7c.4 3 2.5 7.8 4.8 8.1 1.3.2 2.1-.8 3.7-.8s2.3 1 3.7.8c1.8-.3 3.4-3.1 4.3-5.1-2.9-1.3-3.6-5.1-.7-7.2-1-1.6-2.6-2.3-4.2-2.2-1.4 0-2.2.7-3.1.7Z"/><path d="M12 5c-.1-2 1.6-3.8 3.8-4-.1 2.1-1.6 3.9-3.8 4Z"/></>}
  </svg>;
}

export function BifrostHeroRelease() {
  const [state, setState] = useState<{ release?: ReleaseData; loading: boolean }>({ loading: true });
  const [preferred, setPreferred] = useState<string>();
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
  const ordered = [...platforms].sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred));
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
          return <a key={platform.id} href={href ?? releasesUrl} target="_blank" rel="noopener noreferrer"><PlatformIcon windows={platform.id === 'windows'}/><span className="bifrost-platform-copy">{platform.label}<small><span>{platform.architecture} · {href ? 'Download installer' : 'View on GitHub Releases'}</span>{preferred === platform.id && <span className="platform-match">Your platform</span>}</small></span>{href ? <Download className="bifrost-row-action" size={14} strokeWidth={1.6} aria-hidden="true"/> : <ArrowUpRight className="bifrost-row-action" size={14} strokeWidth={1.6} aria-hidden="true"/>}</a>;
        })}{!state.loading && !state.release && <p>Release details are temporarily unavailable. Downloads are available on GitHub Releases.</p>}</div>
      </details>
      <a className="button secondary" href="https://github.com/GuerL/bifrost" target="_blank" rel="noopener noreferrer"><Github size={16}/>GitHub</a>
      <a className="bifrost-release-link" href={releasesUrl} target="_blank" rel="noopener noreferrer">Release notes & all downloads <ArrowUpRight size={14}/></a>
    </div>
  </>;
}
const stages = [
  ['Validate & tag', 'Version checks and automated tags on main.'],
  ['Build & package', 'Tauri builds for macOS ARM64, macOS x64 and Windows x64.'],
  ['Sign & notarize', 'macOS code signing and Apple notarization configured in the release workflow.'],
  ['Publish release', 'Installers, generated release notes and updater metadata on GitHub Releases.'],
];
export function BifrostPipeline() {
  return <section className="bifrost-pipeline" aria-labelledby="pipeline-title"><div className="eyebrow"><GitBranch size={16}/> GITHUB ACTIONS</div><h2 id="pipeline-title">From commit to release</h2><p>Automated release engineering carries a validated version through platform builds, packaging and publication. Eligible version changes on main create a tag and dispatch the release workflow.</p><ol className="bifrost-pipeline-stages">{stages.map(([title, description], index) => <li key={title}><span className="pipeline-number" aria-hidden="true">0{index + 1}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol><a className="button secondary" href="https://github.com/GuerL/bifrost/actions" target="_blank" rel="noopener noreferrer">View GitHub Actions <ArrowUpRight size={16}/></a></section>;
}
