import { base_domain, projectLinks, type ProjectLinks } from './projectLinks';

export type Status = 'Available now' | 'Live' | 'In Development' | 'Experimental' | 'Archived';
export interface Screenshot {
  src: string; alt: string; caption?: string; order: number;
  width: number; height: number;
}
export interface Release { version?: string; platforms: string[] }

export interface Project extends ProjectLinks {
  id: string; slug: string; name: string; tagline: string; description: string;
  intro?: string; longDescription?: string; platforms?: string[]; seo?: { title: string; description: string };
  status: Status; featured: boolean; cardSize?: 'featured' | 'medium'; category: string; technologies: string[];
  features: string[]; screenshots: Screenshot[]; githubUrl?: string; liveUrl?: string; websiteUrl?: string; thumbnail?: Screenshot; release?: Release;
  downloadUrl?: string; technicalHighlights: string[]; deployment: string;
}
// Optional contact fields are hidden when no public destination is configured.
export interface Profile {
  name: string;
  portfolioUrl: string;
  githubUrl?: string;
  linkedinUrl?: string;
  email?: string;
  cvUrl?: string;
}
export const profile: Profile = {
  name: 'Quentin Van Bever',
  portfolioUrl: `https://${base_domain}`,
  githubUrl: 'https://github.com/GuerL',
  linkedinUrl: 'https://www.linkedin.com/in/quentin-van-bever/',
  email: 'vbquentin@gmail.com',
};
const bifrostScreenshots: Screenshot[] = [
  { src:'/images/projects/bifrost/cover.webp', alt:'Bifrost workspace with saved requests, HTTP headers and a successful JSON response', caption:'Overview — requests and responses in one workspace.', order:0, width:3456, height:2050 },
  { src:'/images/projects/bifrost/request-editor.webp', alt:'Bifrost request editor for configuring an HTTP request', caption:'Request Editor — configure an API request.', order:1, width:3456, height:2050 },
  { src:'/images/projects/bifrost/response-viewer.webp', alt:'Bifrost response viewer displaying formatted JSON returned by an API', caption:'Response Viewer — inspect the API response.', order:2, width:3456, height:2050 },
  { src:'/images/projects/bifrost/import.webp', alt:'Bifrost Import from cURL dialog with a POST command, headers and JSON body', caption:'cURL Import — turn a cURL command into a request.', order:3, width:3456, height:2050 },
  { src:'/images/projects/bifrost/environment.webp', alt:'Bifrost request using a baseUrl environment variable with its resolved URL shown in a tooltip', caption:'Environment — reuse variables across requests.', order:4, width:3456, height:2050 },
];
const scopaScreenshots: Screenshot[] = [
  { src:'/images/projects/scopa/landing.webp', alt:'Scopa Online welcome screen with player name and create or join controls', caption:'Welcome screen — choose your name and join the table.', order:0, width:1600, height:900 },
  { src:'/images/projects/scopa/cover.webp', alt:'Scopa Online desktop gameplay showing the board, Italian cards, player hand and live match state', caption:'Gameplay — play Italian cards at a shared table in a live match.', order:1, width:1600, height:900 },
  { src:'/images/projects/scopa/lobby.webp', alt:'Scopa Online private room showing the room code, players, ready state and start game controls', caption:'Multiplayer lobby — share the room code, get ready and start a game together.', order:2, width:1600, height:900 },
  { src:'/images/projects/scopa/results.webp', alt:'Scopa Online round results showing score categories, round totals and the next round action', caption:'Round results — review score categories and totals before the next round.', order:3, width:1600, height:900 },
  { src:'/images/projects/scopa/mobile-gameplay.webp', alt:'Scopa Online responsive mobile gameplay showing the card table and player hand on a portrait screen', caption:'Mobile gameplay — play at the same table from a mobile screen.', order:4, width:390, height:844 },
  { src:'/images/projects/scopa/landing-mobile.webp', alt:'Scopa Online welcome screen on a portrait mobile display', caption:'Mobile welcome screen — join the table from your phone.', order:5, width:390, height:844 },
];
const whateverpeaksScreenshots: Screenshot[] = [
  { src:'/images/projects/whateverpeaks/landing.webp', alt:'WhateverPeaks welcome screen with player name and create or join controls', caption:'Welcome screen — choose your name and join the table.', order:0, width:1600, height:900 },
  { src:'/images/projects/whateverpeaks/cover.webp', alt:'WhateverPeaks multiplayer TriPeaks gameplay with cards, match timer, score and player standings', caption:'Gameplay — race the clock and climb the standings.', order:1, width:1600, height:900 },
  { src:'/images/projects/whateverpeaks/competition.webp', alt:'WhateverPeaks competitive round with the TriPeaks card layout and live multiplayer interface', caption:'Competitive match — compete in a live TriPeaks round.', order:2, width:1600, height:900 },
  { src:'/images/projects/whateverpeaks/lobby.webp', alt:'WhateverPeaks multiplayer room showing player readiness and game mode selection before a match', caption:'Multiplayer lobby — choose a game mode and get ready together.', order:3, width:1600, height:900 },
  { src:'/images/projects/whateverpeaks/results.webp', alt:'WhateverPeaks end-of-round results showing player rankings and final scores', caption:'Round results — compare rankings and final scores.', order:4, width:1600, height:900 },
  { src:'/images/projects/whateverpeaks/landing-mobile.webp', alt:'WhateverPeaks welcome screen on a portrait mobile display', caption:'Mobile welcome screen — join the table from your phone.', order:5, width:390, height:844 },
];
export const projects: Project[] = [
  { ...projectLinks.bifrost, cardSize:'featured', id:'bifrost', slug:'bifrost', name:'Bifrost', tagline:'Your APIs. A better workspace.', category:'Desktop · Developer tools', description:'A desktop API client that brings requests, environments, imports and scripting into one focused workspace.', status:'Available now', featured:true, technologies:['Tauri','Rust','JavaScript'], features:['HTTP request management and multiple body formats','Environment and runtime variables','Import from cURL and OpenAPI / Swagger','Import capabilities for Postman, Bruno and Insomnia','JavaScript scripting','Dark and light themes'], thumbnail:bifrostScreenshots[0], screenshots:bifrostScreenshots, technicalHighlights:['A cross-platform-oriented desktop architecture with Tauri.','Bringing different API collection formats into a consistent request model.','Keeping request configuration, runtime variables and scripting understandable in one workspace.'], platforms:['macOS Apple Silicon (ARM64)','macOS Intel (x64)','Windows (x64)'], deployment:'Desktop installers distributed through GitHub Releases.' },
  {
    ...projectLinks.gryd, id:'gryd', slug:'gryd', name:'GRYD',
    tagline:'Design in 2D. Experience in 3D.', category:'2D / 3D Floor Planning', platforms:['iOS', 'iPadOS'],
    description:'Design floor plans in 2D, furnish your spaces, and explore them in immersive 3D.',
    intro:'Create detailed floor plans with Apple Pencil or touch, furnish your spaces, transform them into 3D environments, and walk through your designs — all on iPhone and iPad.',
    longDescription:'GRYD transforms the way you design and explore interior spaces. Draw precise 2D floor plans using Apple Pencil or touch, arrange furniture, and bring your designs to life in 3D. Explore your creations from within using an interactive walkthrough experience, directly on your iPhone or iPad.',
    status:'In Development', featured:false, cardSize:'medium', technologies:[],
    features:[
      '2D Floor Planning — Create and edit architectural floor plans using intuitive touch gestures and Apple Pencil.',
      'Apple Pencil & Touch — A drawing experience designed for iPad and iPhone, supporting natural interaction and precise plan creation.',
      '3D Visualization — Transform 2D layouts into interactive 3D spaces to understand your designs spatially.',
      'Furniture & Interior Layout — Place and arrange furniture to visualize how a furnished room will look.',
      'Interactive Walkthrough — Move through the designed environment and explore rooms from a first-person perspective.',
      'Native Project Format — Save and reopen projects using the .gryd format, supporting project portability without requiring iCloud.',
    ],
    screenshots:[], technicalHighlights:[], deployment:'In development for iPhone and iPad. Public Beta available through Apple TestFlight.',
    seo:{ title:'GRYD — 2D & 3D Floor Planning | qvb.dev', description:'GRYD is a 2D and 3D floor-planning application for iPhone and iPad. Design with Apple Pencil or touch, furnish rooms, and explore interactive 3D spaces.' },
  },
  { ...projectLinks.scopa, cardSize:'medium', id:'scopa', slug:'scopa-online', name:'Scopa Online', tagline:'A classic game. A shared table.', category:'Web · Multiplayer', description:'The Italian card game, brought online. Create a room, join the table and play together in real time.', status:'In Development', featured:true, technologies:['React','Spring Boot','WebSockets','Docker'],features:['Create and join multiplayer rooms','Real-time gameplay','Responsive mobile interface','Custom Scopa rules'],thumbnail:scopaScreenshots[0],screenshots:scopaScreenshots,technicalHighlights:['Coordinating shared match state between a Spring Boot server and React clients.','Representing custom game rules and room lifecycle in the application.','Designing a card table that works on small touch screens.'],deployment:'Play Scopa Online at scopa.qvb.dev.' },
  { ...projectLinks.whateverpeaks, id:'peaks', slug:'whateverpeaks', name:'WhateverPeaks', tagline:'Solitaire, with a competitive edge.', category:'Web · Multiplayer',description:'A competitive multiplayer take on TriPeaks Solitaire, with live rooms, timed matches and another round just a rematch away.',status:'In Development',featured:true,technologies:['React','Spring Boot','PostgreSQL','WebSockets','Docker'],features:['Multiplayer rooms and room management','Live competitive gameplay','Countdown and match timers','Rematches'],thumbnail:whateverpeaksScreenshots[0],screenshots:whateverpeaksScreenshots,technicalHighlights:['Synchronizing live matches and countdowns across connected players.','Managing the transition from room to match to rematch.','Combining a Spring Boot backend, PostgreSQL and a responsive React client.'],deployment:'Play WhateverPeaks online at whateverpeaks.qvb.dev.' },
  { ...projectLinks.familylist, id:'family', slug:'familylist', name:'FamilyList', tagline:'One family. One shared list.',category:'Web & Mobile · Everyday tools',description:'A shared shopping-list application for families, connecting family, product and list management across web and mobile.',status:'In Development',featured:false,technologies:['Spring Boot','React','Flutter','WebSockets'],features:['Family management','Shared shopping lists','Product management','Mobile application'],screenshots:[],technicalHighlights:['Sharing application concepts between React and Flutter clients.','Exploring WebSocket-based list synchronization; exact coverage is not yet confirmed.'],deployment:'In development. No public release is currently configured.' },
  { ...projectLinks.echocue, id:'echo', slug:'echocue',name:'EchoCue',tagline:'Exploring sound, beyond the headset.',category:'Desktop · Audio experiment',description:'An experimental desktop audio-overlay project exploring gaming audio through Tauri, Rust and Windows audio APIs.',status:'Experimental',featured:false,technologies:['Tauri','Rust','Windows audio APIs'],features:['Desktop audio-overlay exploration','Windows audio API integration'],screenshots:[],technicalHighlights:['Exploring the boundary between native Windows audio APIs and a Tauri desktop application.','Investigating how audio information can be represented in a gaming overlay.'],deployment:'Experimental. Features and release availability are still being explored.' },
];
export const skillGroups = [
  {title:'Frontend',items:['React','TypeScript','JavaScript','HTML & CSS']},
  {title:'Backend',items:['Java 21+','Spring Boot','REST APIs','WebSockets']},
  {title:'Desktop & Mobile',items:['Tauri','Rust','Flutter']},
  {title:'DevOps & Infrastructure',items:['Docker / Compose','Linux','Proxmox','Cloudflare Tunnel','GitHub Actions']},
  {title:'Databases & Tools',items:['PostgreSQL','MySQL','Git','Scrum']},
];
export function publicUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined; } catch { return undefined; }
}
export function emailUrl(value: string | undefined): string | undefined {
  return value && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(value) ? `mailto:${value}` : undefined;
}

// Screenshots are local files with known dimensions, so media never changes layout on load.
export function validScreenshot(image: Screenshot): boolean {
  return /^\/images\/projects\/[a-z0-9-]+\/[a-zA-Z0-9_-]+\.(webp|avif|png|jpe?g)$/.test(image.src)
    && image.alt.trim().length > 0 && Number.isInteger(image.order)
    && Number.isInteger(image.width) && image.width > 0
    && Number.isInteger(image.height) && image.height > 0;
}
export function orderedScreenshots(images: Screenshot[]): Screenshot[] {
  return images.filter(validScreenshot).slice().sort((a,b)=>a.order-b.order);
}
export interface ProjectAction {
  label: string; href?: string; primary: boolean;
  kind: 'live' | 'download' | 'github' | 'website' | 'beta';
  missingMessage?: string;
}
export function projectActions(project: Project): ProjectAction[] {
  const actions: ProjectAction[] = [];
  const add = (kind: ProjectAction['kind'], label: string, url: string | undefined, primary: boolean, configKey?: string) => {
    const href = publicUrl(url);
    if (href || configKey) actions.push({kind,label,href,primary,
      missingMessage: href ? undefined : `${label === 'Download' ? 'Download' : 'Application'} URL needs to be configured (${configKey}).`,
    });
  };
  if (project.id === 'bifrost') add('download','Download',project.downloadUrl,true,'bifrost.downloadUrl');
  else if (project.id === 'scopa' || project.id === 'peaks') {
    add('live','Play Now',project.liveUrl,true,`${project.id === 'scopa' ? 'scopa' : 'whateverpeaks'}.liveUrl`);
  } else if (project.id === 'family') {
    add('live','Open FamilyList',project.liveUrl,true);
    add('download','Download FamilyList',project.downloadUrl,!publicUrl(project.liveUrl));
  }
  add('beta','Join the Beta',project.betaUrl,true);
  add('github','GitHub',project.githubUrl,false);
  add('website','Website',project.websiteUrl,false);
  return actions;
}
