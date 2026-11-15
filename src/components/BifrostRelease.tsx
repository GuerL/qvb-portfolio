import { useEffect, useState } from 'react';
import { ArrowUpRight, Download, GitBranch } from 'lucide-react';
import { loadRelease, platforms, releasesUrl, type ReleaseData } from '../data/bifrostRelease';

export function BifrostDownloads() {
  const [state, setState] = useState<{ release?: ReleaseData; loading: boolean }>({ loading: true });
  useEffect(() => {
    let active = true;
    loadRelease().then(release => { if (active) setState({ release, loading: false }); }, () => { if (active) setState({ loading: false }); });
    return () => { active = false; };
  }, []);
  return <section className="bifrost-downloads" aria-labelledby="bifrost-download-title">
    <h3 id="bifrost-download-title">Download Bifrost</h3>
    <p className="release-version" role="status">{state.release ? `Latest stable · ${state.release.version}` : state.loading ? 'Checking latest stable release…' : 'Release details are temporarily unavailable. Download from GitHub Releases.'}</p>
    <div className="bifrost-installers">{platforms.map(platform => {
      const href = state.release?.downloads[platform.id];
      return <a key={platform.id} className="button secondary" href={href ?? releasesUrl} target="_blank" rel="noopener noreferrer"><Download size={16} aria-hidden="true"/><span>{platform.label}<small>{platform.architecture} · {href ? 'Download installer' : 'View on GitHub Releases'}</small></span></a>;
    })}</div>
    <a className="bifrost-release-link" href={releasesUrl} target="_blank" rel="noopener noreferrer">Release notes & all downloads <ArrowUpRight size={14}/></a>
  </section>;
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
