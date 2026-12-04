export type ThemeMode = 'light' | 'dark';

export type ThemeId =
  // Dark Themes
  | 'deep-space'
  | 'terminal-green'
  | 'cyberpunk-neon'
  | 'nordic-slate'
  | 'high-contrast'
  // Light Themes
  | 'light'
  | 'light-clarity'
  | 'light-parchment'
  | 'light-mint'
  | 'light-rose'
  | 'light-amber';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  tagline: string;
  description: string;
  mode: ThemeMode;
  previewColors: [string, string, string]; // 3 representative swatches
  // CSS class applied to root app container
  rootClass: string;
  // Tab Styling Configuration for Navigation Bar & Sub-bars
  tab: {
    activeClass: string;
    inactiveClass: string;
    barBg: string;
    border: string;
    indicatorColor: string;
  };
  // Graph Canvas Rendering Colors
  graph: {
    bg: string;
    gridMinor: string;
    gridMajor: string;
    axis: string;
    text: string;
    highlight: string;
    intersectionHalo: string;
    intersectionCore: string;
    functionPalette: string[];
  };
  // 3D Canvas Visualizer Colors
  visualizer3D: {
    bg: string;
    axisX: string;
    axisY: string;
    axisZ: string;
    gridLine: string;
    textColor: string;
    colorMap: 'coolwarm' | 'viridis' | 'matrix' | 'neon' | 'highContrast';
  };
  // 2D Visualizer Heatmap & Vectors
  visualizer2D: {
    bg: string;
    vectorColor: string;
    gridColor: string;
    textColor: string;
  };
}

export const THEME_CONFIGS: Record<ThemeId, ThemeConfig> = {
  // ==========================================
  // DARK THEMES
  // ==========================================
  'deep-space': {
    id: 'deep-space',
    name: 'Deep Space',
    tagline: 'Cosmic Indigo & Cyan',
    description: 'Sleek cosmic navy aesthetic with indigo neon accents and glowing cyan highlights.',
    mode: 'dark',
    previewColors: ['#090d16', '#6366f1', '#06b6d4'],
    rootClass: 'theme-deep-space',
    tab: {
      activeClass: 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-semibold',
      inactiveClass: 'text-slate-400 hover:bg-slate-900 hover:text-slate-200',
      barBg: 'bg-slate-950/70 border-slate-800/80',
      border: 'border-slate-800',
      indicatorColor: '#6366f1',
    },
    graph: {
      bg: '#090d16',
      gridMinor: '#141d2e',
      gridMajor: '#1e293b',
      axis: '#64748b',
      text: '#94a3b8',
      highlight: '#06b6d4',
      intersectionHalo: 'rgba(6, 182, 212, 0.45)',
      intersectionCore: '#22d3ee',
      functionPalette: ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'],
    },
    visualizer3D: {
      bg: '#090d16',
      axisX: '#ef4444',
      axisY: '#10b981',
      axisZ: '#3b82f6',
      gridLine: 'rgba(100, 116, 139, 0.3)',
      textColor: '#94a3b8',
      colorMap: 'coolwarm',
    },
    visualizer2D: {
      bg: '#090d16',
      vectorColor: '#38bdf8',
      gridColor: 'rgba(255, 255, 255, 0.08)',
      textColor: '#94a3b8',
    },
  },

  'cyberpunk-neon': {
    id: 'cyberpunk-neon',
    name: 'Cyberpunk Neon',
    tagline: 'Synthwave Magenta & Electric Violet',
    description: 'High-voltage synthwave theme with electric fuchsia, cyan laser curves, and deep purple obsidian.',
    mode: 'dark',
    previewColors: ['#0f051d', '#d946ef', '#06b6d4'],
    rootClass: 'theme-cyberpunk-neon',
    tab: {
      activeClass: 'bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-md shadow-fuchsia-600/40 border border-fuchsia-400/30 font-semibold',
      inactiveClass: 'text-pink-300/70 hover:bg-fuchsia-950/60 hover:text-pink-100',
      barBg: 'bg-[#0f051d]/80 border-purple-900/60',
      border: 'border-purple-900/50',
      indicatorColor: '#ec4899',
    },
    graph: {
      bg: '#0f051d',
      gridMinor: '#1f0d38',
      gridMajor: '#381663',
      axis: '#a855f7',
      text: '#f0abfc',
      highlight: '#06b6d4',
      intersectionHalo: 'rgba(236, 72, 153, 0.6)',
      intersectionCore: '#f472b6',
      functionPalette: ['#ec4899', '#06b6d4', '#a855f7', '#fbbf24', '#34d399', '#f43f5e'],
    },
    visualizer3D: {
      bg: '#0f051d',
      axisX: '#f43f5e',
      axisY: '#a855f7',
      axisZ: '#06b6d4',
      gridLine: 'rgba(168, 85, 247, 0.35)',
      textColor: '#f0abfc',
      colorMap: 'neon',
    },
    visualizer2D: {
      bg: '#0f051d',
      vectorColor: '#ec4899',
      gridColor: 'rgba(236, 72, 153, 0.18)',
      textColor: '#f472b6',
    },
  },

  'terminal-green': {
    id: 'terminal-green',
    name: 'Terminal Green',
    tagline: 'Retro CRT Phosphor Matrix',
    description: 'Matrix phosphor emerald tones on obsidian green for classic hacker and computing style.',
    mode: 'dark',
    previewColors: ['#030703', '#22c55e', '#4ade80'],
    rootClass: 'theme-terminal-green',
    tab: {
      activeClass: 'bg-emerald-600 text-slate-950 shadow-md shadow-emerald-500/40 border border-emerald-400 font-bold',
      inactiveClass: 'text-emerald-400/70 hover:bg-emerald-950/80 hover:text-emerald-200',
      barBg: 'bg-[#030703]/90 border-emerald-900/60',
      border: 'border-emerald-900/50',
      indicatorColor: '#22c55e',
    },
    graph: {
      bg: '#030703',
      gridMinor: '#071d07',
      gridMajor: '#0f3c0f',
      axis: '#16a34a',
      text: '#4ade80',
      highlight: '#86efac',
      intersectionHalo: 'rgba(74, 222, 128, 0.5)',
      intersectionCore: '#86efac',
      functionPalette: ['#4ade80', '#22c55e', '#a3e635', '#facc15', '#2dd4bf', '#86efac'],
    },
    visualizer3D: {
      bg: '#030703',
      axisX: '#ef4444',
      axisY: '#22c55e',
      axisZ: '#38bdf8',
      gridLine: 'rgba(34, 197, 94, 0.3)',
      textColor: '#4ade80',
      colorMap: 'matrix',
    },
    visualizer2D: {
      bg: '#030703',
      vectorColor: '#4ade80',
      gridColor: 'rgba(34, 197, 94, 0.15)',
      textColor: '#4ade80',
    },
  },

  'nordic-slate': {
    id: 'nordic-slate',
    name: 'Nordic Slate',
    tagline: 'Arctic Minimalist Graphite',
    description: 'Subtle frosted graphite and slate with calm ice blue and mint highlights.',
    mode: 'dark',
    previewColors: ['#131822', '#38bdf8', '#2dd4bf'],
    rootClass: 'theme-nordic-slate',
    tab: {
      activeClass: 'bg-sky-600 text-white shadow-md shadow-sky-600/30 border border-sky-400/30 font-semibold',
      inactiveClass: 'text-slate-400 hover:bg-slate-800 hover:text-slate-200',
      barBg: 'bg-[#131822]/80 border-slate-700/60',
      border: 'border-slate-700/50',
      indicatorColor: '#38bdf8',
    },
    graph: {
      bg: '#131822',
      gridMinor: '#1e2837',
      gridMajor: '#2d3b4e',
      axis: '#94a3b8',
      text: '#cbd5e1',
      highlight: '#38bdf8',
      intersectionHalo: 'rgba(56, 189, 248, 0.45)',
      intersectionCore: '#7dd3fc',
      functionPalette: ['#38bdf8', '#2dd4bf', '#818cf8', '#fbbf24', '#f472b6', '#34d399'],
    },
    visualizer3D: {
      bg: '#131822',
      axisX: '#f87171',
      axisY: '#34d399',
      axisZ: '#60a5fa',
      gridLine: 'rgba(148, 163, 184, 0.3)',
      textColor: '#cbd5e1',
      colorMap: 'viridis',
    },
    visualizer2D: {
      bg: '#131822',
      vectorColor: '#38bdf8',
      gridColor: 'rgba(148, 163, 184, 0.15)',
      textColor: '#cbd5e1',
    },
  },

  'high-contrast': {
    id: 'high-contrast',
    name: 'High Contrast OLED',
    tagline: 'Pure Black & Solar Yellow',
    description: 'Max contrast black canvas with neon solar yellow and bright cyan for maximum accessibility.',
    mode: 'dark',
    previewColors: ['#000000', '#facc15', '#00ffff'],
    rootClass: 'theme-high-contrast',
    tab: {
      activeClass: 'bg-yellow-400 text-black font-extrabold border-2 border-white shadow-md',
      inactiveClass: 'text-zinc-300 hover:bg-zinc-900 hover:text-white',
      barBg: 'bg-black border-zinc-700',
      border: 'border-zinc-700',
      indicatorColor: '#facc15',
    },
    graph: {
      bg: '#000000',
      gridMinor: '#262626',
      gridMajor: '#525252',
      axis: '#ffffff',
      text: '#ffffff',
      highlight: '#facc15',
      intersectionHalo: 'rgba(250, 204, 21, 0.7)',
      intersectionCore: '#fde047',
      functionPalette: ['#facc15', '#00ffff', '#ff00ff', '#ffffff', '#4ade80', '#fb923c'],
    },
    visualizer3D: {
      bg: '#000000',
      axisX: '#ff3333',
      axisY: '#33ff33',
      axisZ: '#3388ff',
      gridLine: '#525252',
      textColor: '#ffffff',
      colorMap: 'highContrast',
    },
    visualizer2D: {
      bg: '#000000',
      vectorColor: '#facc15',
      gridColor: 'rgba(255, 255, 255, 0.3)',
      textColor: '#ffffff',
    },
  },

  // ==========================================
  // LIGHT THEMES (Tailored Light Palettes)
  // ==========================================
  'light': {
    id: 'light',
    name: 'Clarity Day',
    tagline: 'Oxford Blue & Pure Paper',
    description: 'Crisp daytime white canvas with deep Oxford blue tabs, sapphire markers, and sky blue accents.',
    mode: 'light',
    previewColors: ['#f8fafc', '#1d4ed8', '#0ea5e9'],
    rootClass: 'theme-light-clarity',
    tab: {
      activeClass: 'bg-blue-600 text-white shadow-md shadow-blue-600/30 font-semibold border border-blue-700',
      inactiveClass: 'text-slate-600 hover:bg-blue-50/80 hover:text-blue-900',
      barBg: 'bg-slate-100/90 border-slate-200',
      border: 'border-slate-200',
      indicatorColor: '#2563eb',
    },
    graph: {
      bg: '#f8fafc',
      gridMinor: '#f1f5f9',
      gridMajor: '#e2e8f0',
      axis: '#475569',
      text: '#0f172a',
      highlight: '#2563eb',
      intersectionHalo: 'rgba(37, 99, 235, 0.35)',
      intersectionCore: '#1d4ed8',
      functionPalette: ['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2'],
    },
    visualizer3D: {
      bg: '#f8fafc',
      axisX: '#dc2626',
      axisY: '#16a34a',
      axisZ: '#2563eb',
      gridLine: 'rgba(100, 116, 139, 0.25)',
      textColor: '#0f172a',
      colorMap: 'coolwarm',
    },
    visualizer2D: {
      bg: '#f8fafc',
      vectorColor: '#2563eb',
      gridColor: 'rgba(0, 0, 0, 0.08)',
      textColor: '#0f172a',
    },
  },

  'light-clarity': {
    id: 'light-clarity',
    name: 'Clarity Day',
    tagline: 'Oxford Blue & Pure Paper',
    description: 'Crisp daytime white canvas with deep Oxford blue tabs, sapphire markers, and sky blue accents.',
    mode: 'light',
    previewColors: ['#f8fafc', '#1d4ed8', '#0ea5e9'],
    rootClass: 'theme-light-clarity',
    tab: {
      activeClass: 'bg-blue-600 text-white shadow-md shadow-blue-600/30 font-semibold border border-blue-700',
      inactiveClass: 'text-slate-600 hover:bg-blue-50/80 hover:text-blue-900',
      barBg: 'bg-slate-100/90 border-slate-200',
      border: 'border-slate-200',
      indicatorColor: '#2563eb',
    },
    graph: {
      bg: '#f8fafc',
      gridMinor: '#f1f5f9',
      gridMajor: '#e2e8f0',
      axis: '#475569',
      text: '#0f172a',
      highlight: '#2563eb',
      intersectionHalo: 'rgba(37, 99, 235, 0.35)',
      intersectionCore: '#1d4ed8',
      functionPalette: ['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2'],
    },
    visualizer3D: {
      bg: '#f8fafc',
      axisX: '#dc2626',
      axisY: '#16a34a',
      axisZ: '#2563eb',
      gridLine: 'rgba(100, 116, 139, 0.25)',
      textColor: '#0f172a',
      colorMap: 'coolwarm',
    },
    visualizer2D: {
      bg: '#f8fafc',
      vectorColor: '#2563eb',
      gridColor: 'rgba(0, 0, 0, 0.08)',
      textColor: '#0f172a',
    },
  },

  'light-parchment': {
    id: 'light-parchment',
    name: 'Academic Parchment',
    tagline: 'Warm Ivory & Espresso Ink',
    description: 'Classical mathematical manuscript aesthetic with warm ivory parchment, walnut espresso ink, and terracotta accents.',
    mode: 'light',
    previewColors: ['#faf6ed', '#43302b', '#ea580c'],
    rootClass: 'theme-light-parchment',
    tab: {
      activeClass: 'bg-[#3e2e28] text-[#faf6ed] shadow-md shadow-amber-950/25 font-semibold border border-[#5a4239]',
      inactiveClass: 'text-[#6e5d54] hover:bg-[#ede3d1] hover:text-[#2d221c]',
      barBg: 'bg-[#f4ebe0]/90 border-[#e3d5c1]',
      border: 'border-[#e3d5c1]',
      indicatorColor: '#ea580c',
    },
    graph: {
      bg: '#faf6ed',
      gridMinor: '#f3ebd9',
      gridMajor: '#e3d5c1',
      axis: '#6e5d54',
      text: '#292524',
      highlight: '#c2410c',
      intersectionHalo: 'rgba(194, 65, 12, 0.35)',
      intersectionCore: '#ea580c',
      functionPalette: ['#c2410c', '#047857', '#0284c7', '#7c2d12', '#b45309', '#6d28d9'],
    },
    visualizer3D: {
      bg: '#faf6ed',
      axisX: '#b91c1c',
      axisY: '#047857',
      axisZ: '#1d4ed8',
      gridLine: 'rgba(120, 113, 108, 0.25)',
      textColor: '#292524',
      colorMap: 'coolwarm',
    },
    visualizer2D: {
      bg: '#faf6ed',
      vectorColor: '#c2410c',
      gridColor: 'rgba(120, 113, 108, 0.12)',
      textColor: '#292524',
    },
  },

  'light-mint': {
    id: 'light-mint',
    name: 'Alpine Mint',
    tagline: 'Crisp Sage & Forest Pine',
    description: 'Calm restorative botanical palette with crisp eucalyptus paper, deep pine forest tabs, and vibrant emerald accents.',
    mode: 'light',
    previewColors: ['#f0fdf4', '#065f46', '#10b981'],
    rootClass: 'theme-light-mint',
    tab: {
      activeClass: 'bg-emerald-700 text-white shadow-md shadow-emerald-700/25 font-semibold border border-emerald-800',
      inactiveClass: 'text-emerald-800/80 hover:bg-emerald-100 hover:text-emerald-950',
      barBg: 'bg-emerald-50/90 border-emerald-200',
      border: 'border-emerald-200',
      indicatorColor: '#059669',
    },
    graph: {
      bg: '#f0fdf4',
      gridMinor: '#e2f9ec',
      gridMajor: '#bbf7d0',
      axis: '#335c49',
      text: '#064e3b',
      highlight: '#059669',
      intersectionHalo: 'rgba(5, 150, 105, 0.35)',
      intersectionCore: '#10b981',
      functionPalette: ['#059669', '#0284c7', '#d97706', '#dc2626', '#7c3aed', '#0d9488'],
    },
    visualizer3D: {
      bg: '#f0fdf4',
      axisX: '#dc2626',
      axisY: '#059669',
      axisZ: '#2563eb',
      gridLine: 'rgba(5, 150, 105, 0.25)',
      textColor: '#064e3b',
      colorMap: 'viridis',
    },
    visualizer2D: {
      bg: '#f0fdf4',
      vectorColor: '#059669',
      gridColor: 'rgba(5, 150, 105, 0.1)',
      textColor: '#064e3b',
    },
  },

  'light-rose': {
    id: 'light-rose',
    name: 'Rose Alabaster',
    tagline: 'Soft Blush & Berry Velvet',
    description: 'Warm alabaster and delicate blush quartz canvas with rich magenta berry tabs and violet accents.',
    mode: 'light',
    previewColors: ['#fff1f2', '#be123c', '#f43f5e'],
    rootClass: 'theme-light-rose',
    tab: {
      activeClass: 'bg-rose-700 text-white shadow-md shadow-rose-700/25 font-semibold border border-rose-800',
      inactiveClass: 'text-rose-800/80 hover:bg-rose-100 hover:text-rose-950',
      barBg: 'bg-rose-50/90 border-rose-200',
      border: 'border-rose-200',
      indicatorColor: '#e11d48',
    },
    graph: {
      bg: '#fff1f2',
      gridMinor: '#ffe4e6',
      gridMajor: '#fecdd3',
      axis: '#881337',
      text: '#4c0519',
      highlight: '#e11d48',
      intersectionHalo: 'rgba(225, 29, 72, 0.35)',
      intersectionCore: '#f43f5e',
      functionPalette: ['#e11d48', '#8b5cf6', '#0284c7', '#059669', '#f59e0b', '#ec4899'],
    },
    visualizer3D: {
      bg: '#fff1f2',
      axisX: '#e11d48',
      axisY: '#059669',
      axisZ: '#6366f1',
      gridLine: 'rgba(225, 29, 72, 0.25)',
      textColor: '#4c0519',
      colorMap: 'coolwarm',
    },
    visualizer2D: {
      bg: '#fff1f2',
      vectorColor: '#e11d48',
      gridColor: 'rgba(225, 29, 72, 0.1)',
      textColor: '#4c0519',
    },
  },

  'light-amber': {
    id: 'light-amber',
    name: 'Solar Dawn',
    tagline: 'Golden Cream & Honey Bronze',
    description: 'Sunlit daytime study theme with warm golden cream paper, deep honey bronze tabs, and vibrant amber highlights.',
    mode: 'light',
    previewColors: ['#fffbeb', '#92400e', '#f59e0b'],
    rootClass: 'theme-light-amber',
    tab: {
      activeClass: 'bg-amber-700 text-white shadow-md shadow-amber-700/25 font-semibold border border-amber-800',
      inactiveClass: 'text-amber-900/80 hover:bg-amber-100 hover:text-amber-950',
      barBg: 'bg-amber-50/90 border-amber-200',
      border: 'border-amber-200',
      indicatorColor: '#d97706',
    },
    graph: {
      bg: '#fffbeb',
      gridMinor: '#fef3c7',
      gridMajor: '#fde68a',
      axis: '#78350f',
      text: '#451a03',
      highlight: '#d97706',
      intersectionHalo: 'rgba(217, 119, 6, 0.35)',
      intersectionCore: '#f59e0b',
      functionPalette: ['#d97706', '#0284c7', '#059669', '#dc2626', '#7c3aed', '#b45309'],
    },
    visualizer3D: {
      bg: '#fffbeb',
      axisX: '#dc2626',
      axisY: '#059669',
      axisZ: '#2563eb',
      gridLine: 'rgba(217, 119, 6, 0.25)',
      textColor: '#451a03',
      colorMap: 'coolwarm',
    },
    visualizer2D: {
      bg: '#fffbeb',
      vectorColor: '#d97706',
      gridColor: 'rgba(217, 119, 6, 0.1)',
      textColor: '#451a03',
    },
  },
};
