import sizes from './screenshotSizes.json';

const BASE = import.meta.env.BASE_URL || '/';

function assetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  return `${BASE}${clean}`;
}

/** Where people reach the author: pinned in the top bar and listed in the footer. */
export const CONTACT_EMAIL = 'ahmad.maqsood3516@gmail.com';
export const REPO_URL = 'https://github.com/ahmad-maqsood/skerry-island';
export const RELEASES_URL = 'https://github.com/ahmad-maqsood/skerry-island/releases/latest';
export const MICROSOFT_STORE_URL = 'https://apps.microsoft.com/detail/9MV21HG0T71J';
export const PLUGIN_GUIDE_URL =
  'https://github.com/ahmad-maqsood/skerry-island/blob/main/docs/plugins/README.md';
export const SECURITY_URL =
  'https://github.com/ahmad-maqsood/skerry-island/blob/main/SECURITY.md';

export const BRAND_MARK = assetUrl('src/assets/mark.svg');

export interface Shot {
  src: string;
  width: number;
  height: number;
}

export interface CaptionedShot extends Shot {
  title: string;
  caption: string;
  alt: string;
}

function screenshot(name: string): Shot {
  const [width, height] = (sizes as unknown as Record<string, [number, number]>)[`screenshot-${name}`];
  return {src: assetUrl(`src/assets/screenshots/screenshot-${name}.webp`), width, height};
}

export const SCREENSHOTS = {
  pixelCat: screenshot('pixel-cat'),
  collapsedMusic: screenshot('collapsed-music'),
  messages: screenshot('messages'),
  music: screenshot('music'),
  todos: screenshot('todos'),
  translation: screenshot('translation'),
  weather: screenshot('weather'),
  system: screenshot('system'),
  controls: screenshot('controls'),
  clipboard: screenshot('clipboard'),
  settings: screenshot('settings'),
  themes: screenshot('themes'),
} as const;

export interface IslandShot extends CaptionedShot {
  group: 'collapsed' | 'open';
}

/** Every island picture in the README, in the README's words. */
export const ISLAND_SHOTS: IslandShot[] = [
  {
    ...SCREENSHOTS.collapsedMusic,
    group: 'collapsed',
    title: 'Now playing',
    caption: 'The song that is playing shows on the collapsed island, without opening it.',
    alt: 'Collapsed island showing the song that is playing',
  },
  {
    ...SCREENSHOTS.pixelCat,
    group: 'collapsed',
    title: 'Pixel cat',
    caption: 'A small cat lives on the collapsed island in place of the time and plays with your cursor. On by default on a fresh install.',
    alt: 'Collapsed island with a pixel cat walking in place of the time',
  },
  {
    ...SCREENSHOTS.messages,
    group: 'open',
    title: 'Notifications',
    caption: 'New toasts preview on the collapsed island. Open it for the feed, grouped by app, with one-click dismiss.',
    alt: 'Open island showing notifications grouped by app',
  },
  {
    ...SCREENSHOTS.music,
    group: 'open',
    title: 'Music and lyrics',
    caption: 'Controls for your player with line-by-line lyrics from LRCLIB, lit by the colours of the cover art.',
    alt: 'Music player with synced lyrics on the island',
  },
  {
    ...SCREENSHOTS.todos,
    group: 'open',
    title: 'To-dos and focus',
    caption: 'A daily checklist with a focus timer, saved to local Markdown files.',
    alt: 'To-do list with a running focus timer',
  },
  {
    ...SCREENSHOTS.translation,
    group: 'open',
    title: 'Translation',
    caption: 'Type or paste text and translate it without leaving the island. MyMemory works with no key.',
    alt: 'Quick translation page on the island',
  },
  {
    ...SCREENSHOTS.weather,
    group: 'open',
    title: 'Weather',
    caption: 'Current conditions, the next hours and five days for the city you choose.',
    alt: 'Weather tab with current conditions, coming days and next hours',
  },
  {
    ...SCREENSHOTS.system,
    group: 'open',
    title: 'System monitor',
    caption: 'CPU graph, memory, drives and network speed.',
    alt: 'System monitor with CPU, memory, storage and network',
  },
  {
    ...SCREENSHOTS.controls,
    group: 'open',
    title: 'Controls',
    caption: 'Brightness and volume sliders, quick switches and Windows power mode.',
    alt: 'Controls tab with sliders and switch tiles',
  },
  {
    ...SCREENSHOTS.clipboard,
    group: 'open',
    title: 'Clipboard history',
    caption: 'Search what you copied, filter by text, images or files, and keep favourites.',
    alt: 'Clipboard history page on the island',
  },
];

export interface MaterialSpecItem {
  id: 'onyx' | 'midnight' | 'graphite' | 'liquid' | 'frosted' | 'aurora' | 'prism';
  name: string;
  tag: string;
  detail: string;
}

export const MATERIAL_LIST: MaterialSpecItem[] = [
  {
    id: 'graphite',
    name: 'Graphite',
    tag: 'Default',
    detail:
      'Flat satin fill that reads with consistent contrast over bright, busy, or high-detail application windows.',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    tag: 'Horizon glow',
    detail:
      'Deep ink-indigo surface with a violet-to-blue-to-rose horizon glow and gradient bottom rim, pearl on light islands.',
  },
  {
    id: 'onyx',
    name: 'Onyx',
    tag: 'Solid black',
    detail:
      'Solid pure black, like the cut-out on a phone screen. No gradient, glow, or glass: only a soft shadow and a fine rim on the open island.',
  },
  {
    id: 'liquid',
    name: 'Liquid Glass',
    tag: 'Clear edge',
    detail:
      'Nearly clear translucent pane with crisp lit edges that lets your desktop color pass right through.',
  },
  {
    id: 'frosted',
    name: 'Frosted Glass',
    tag: 'Milky frost',
    detail:
      'Soft milky diffusion that calms textured wallpapers while keeping typography sharp and readable.',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    tag: 'Ambient glow',
    detail:
      'Smoky translucent shell illuminated gently from below by drifting northern-light color.',
  },
  {
    id: 'prism',
    name: 'Prism',
    tag: 'Iridescent',
    detail:
      'Clear crystal pane with an iridescent sheen and a delicate rim that splits light along the corners.',
  },
];

export const PRIVACY_TABLE = [
  {
    resource: 'Notification Listener',
    usage: 'Captures incoming Windows toast alerts for collapsed previews and grouped feeds.',
    storage: 'In-memory only; cleared immediately when Skerry quits.',
  },
  {
    resource: 'Clipboard History',
    usage: 'Stores copied text, images, and file paths when enabled (Ctrl + Shift + W).',
    storage: 'Local app data folder (clipboard-history.json + clipboard-images).',
  },
  {
    resource: 'API Keys & Secrets',
    usage: 'Optional custom translation endpoints and provider credentials.',
    storage: 'Windows Credential Manager (OS-level encrypted vault).',
  },
  {
    resource: 'Network Requests',
    usage: 'Update checks (GitHub), weather (Open-Meteo, OpenStreetMap), lyrics (LRCLIB), translation, and enabled plugins.',
    storage: 'Zero analytics or third-party tracking servers are ever contacted.',
  },
];

export interface RepoMetrics {
  appVersion: string;
  materialCount: number;
  materials: string[];
  reactMajor: number;
  viteMajor: number;
  tauriMajor: number;
  rustEdition: string;
  screenshotCount: number;
  githubPluginVersion: string;
}

export function buildArchitectureLayers(meta: RepoMetrics) {
  return [
    {
      layer: 'Frontend UI',
      tech: `React ${meta.reactMajor}, TypeScript (Strict), Vite ${meta.viteMajor}`,
      role: 'Focused windows (Island, Settings, Clipboard, Translation) sharing unified semantic tokens.',
    },
    {
      layer: 'Desktop Shell',
      tech: `Tauri ${meta.tauriMajor} (updater, opener, single-instance)`,
      role: 'Native window lifecycle, secure IPC commands, and signed silent background updates.',
    },
    {
      layer: 'Native Core',
      tech: `Rust ${meta.rustEdition} + windows crate (Win32 & WinRT)`,
      role: 'GSMTC media hooks, toast listener, click-through geometry, multi-monitor follow, and fullscreen detection.',
    },
    {
      layer: 'Unsafe Isolation',
      tech: 'src-tauri/src/win32/',
      role: 'Strict boundary: the only module permitted to call unsafe Win32 and COM APIs.',
    },
    {
      layer: 'Plugin Host',
      tech: 'Stdio Plugin API v1 (MIT SDK workspace)',
      role: `Runs isolated external processes (including github-${meta.githubPluginVersion}) with explicit manifest capabilities.`,
    },
  ];
}

export function buildPluginManifestSnippet(pluginVersion: string): string {
  return `{
  "apiVersion": 1,
  "id": "skerry.github",
  "name": "GitHub Activity",
  "version": "${pluginVersion}",
  "transport": "stdio",
  "entry": "skerry-plugin-github.exe",
  "permissions": {
    "network": ["api.github.com"],
    "secrets": ["github_pat"]
  },
  "surfaces": ["collapsed-pill", "island-tab"]
}`;
}
