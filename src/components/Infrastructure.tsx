import { useState, type KeyboardEvent } from 'react';
import {
  Activity, ArrowDown, ChartColumn, CheckCircle2, Cloud, Code2, GitMerge,
  GitPullRequest, Globe, KeyRound, Layers, ListChecks, Network, Package,
  RotateCcw, Server, Terminal,
} from 'lucide-react';

const technologies = ['Proxmox', 'Linux', 'Docker Compose', 'Cloudflare', 'GitHub Actions', 'GHCR', 'Tailscale', 'Umami'];
const services = [
  ['Portfolio', 'Nginx / React', Code2],
  ['Applications', 'Docker containers', Layers],
  ['Umami', 'Self-hosted analytics', ChartColumn],
] as const;
const stages = [
  ['Pull Request', GitPullRequest],
  ['CI Validation', ListChecks],
  ['Merge into main', GitMerge],
  ['Docker Image Publishing', Package, 'GHCR'],
  ['Tailscale Authentication', KeyRound, 'OIDC'],
  ['Restricted SSH Deployment', Terminal],
  ['Automated Health Checks', Activity],
] as const;

function Connection() {
  return <ArrowDown className="infra-arrow" size={16} aria-hidden="true"/>;
}

function HostingDiagram() {
  return (
    <div className="hosting-map">
      <div className="infra-node"><Globe/> Public HTTPS</div>
      <Connection/>
      <div className="infra-node"><Cloud/> Cloudflare Tunnel</div>
      <Connection/>
      <div className="vm-boundary">
        <div className="vm-label"><Server/> Proxmox VE / Ubuntu VM</div>
        <div className="docker-boundary">
          <div className="infra-node"><Network/> Docker Network</div>
          <ul>
            {services.map(([name, detail, Icon]) => (
              <li key={name}><Icon/><span>{name}</span><small>{detail}</small></li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function PipelineDiagram() {
  return (
    <>
      <ol className="deploy-stages">
        {stages.map(([label, Icon, protocol], index) => (
          <li key={label}>
            {index > 0 && <Connection/>}
            <div className="infra-node"><Icon/>{label}{protocol && <small>{protocol}</small>}</div>
          </li>
        ))}
      </ol>
      <div className="deploy-outcomes">
        <div><strong><CheckCircle2/> Success</strong>Deployment completed</div>
        <div><strong><RotateCcw/> Failure</strong>Automatic rollback attempt to the previous image, if available</div>
      </div>
    </>
  );
}

const tabs = [
  { id: 'hosting', label: 'Infrastructure', Diagram: HostingDiagram },
  { id: 'pipeline', label: 'CI/CD Pipeline', Diagram: PipelineDiagram },
];

function ArchitecturePanel() {
  const [active, setActive] = useState(0);

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const last = tabs.length - 1;
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = active === 0 ? last : active - 1; break;
      case 'ArrowRight': next = active === last ? 0 : active + 1; break;
      case 'Home': next = 0; break;
      case 'End': next = last; break;
      default: return;
    }
    event.preventDefault();
    setActive(next);
    document.getElementById(tabs[next].id + '-tab')?.focus();
  }

  return (
    <div className="infra-panel">
      <div role="tablist" aria-label="Portfolio architecture">
        {tabs.map(({ id, label }, index) => (
          <button key={id} role="tab" id={id + '-tab'} aria-controls={id + '-panel'}
            aria-selected={active === index} tabIndex={active === index ? 0 : -1}
            onClick={() => setActive(index)} onKeyDown={navigate}>
            {label}
          </button>
        ))}
      </div>
      <div className="infra-views">
        {tabs.map(({ id, Diagram }, index) => (
          <div key={id} role="tabpanel" id={id + '-panel'} aria-labelledby={id + '-tab'}
            aria-hidden={active !== index} tabIndex={active === index ? 0 : -1}>
            <Diagram/>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Infrastructure() {
  return (
    <section className="section infrastructure" id="infrastructure" aria-labelledby="infra-title">
      <div className="infra-copy">
        <div className="eyebrow"><span>04</span> BEYOND LOCALHOST</div>
        <h2 id="infra-title">Built here.<br/><span>Running out there.</span></h2>
        <p>I run this portfolio and self-hosted Umami analytics on an Ubuntu VM under Proxmox VE. Docker Compose manages the containers. Cloudflare Tunnel provides public HTTPS through an outbound connection that needs no inbound ports.</p>
        <p>GitHub Actions checks each pull request. After a merge to <code>main</code>, it publishes the Docker image to GitHub Container Registry and uses OIDC workload identity federation to authenticate with Tailscale.</p>
        <p>Over that private network, a restricted SSH command deploys the image by its immutable digest. If automated health checks fail, the deployment script tries to restore the previous image.</p>
        <p className="infra-status">Continuous deployment is live for this portfolio. I plan to extend it to my other applications.</p>
        <div className="tags">{technologies.map(name => <span key={name}>{name}</span>)}</div>
      </div>
      <ArchitecturePanel/>
    </section>
  );
}
