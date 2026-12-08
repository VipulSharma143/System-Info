export type ThemeId = 'obsidian' | 'nordic' | 'terminal' | 'titanium' | 'paper' | 'midnight';
export type ColorScheme = 'dark' | 'light';
export type FontId = 'inter' | 'jakarta' | 'dmsans' | 'space' | 'mono' | 'system';
export type LayoutMode = 'rail' | 'dock' | 'topbar';
export type DensityMode = 'comfortable' | 'compact';

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  tagline: string;
  scheme: ColorScheme;
  /** Preview swatch hexes: [bg, surface, accent, text] for the appearance gallery card. */
  swatches: readonly [string, string, string, string];
}

export interface FontSpec {
  id: FontId;
  name: string;
  category: string;
  description: string;
  stack: string;
  displayStack: string;
}

export interface AppearanceSettings {
  theme: ThemeId;
  font: FontId;
  layout: LayoutMode;
  density: DensityMode;
  monoNumbers: boolean;
}

export const THEMES: readonly ThemeSpec[] = [
  {
    id: 'obsidian',
    name: 'Obsidian',
    tagline: 'Pure carbon & electric indigo',
    scheme: 'dark',
    swatches: ['#090a0d', '#111318', '#6e6cff', '#eef0f4'],
  },
  {
    id: 'nordic',
    name: 'Nordic Frost',
    tagline: 'Crisp alabaster & cobalt blue',
    scheme: 'light',
    swatches: ['#f3f5f9', '#ffffff', '#2563eb', '#111827'],
  },
  {
    id: 'terminal',
    name: 'Phosphor',
    tagline: 'Deep graphite & telemetry mint',
    scheme: 'dark',
    swatches: ['#070b0a', '#0f1614', '#10b981', '#e8f1ee'],
  },
  {
    id: 'titanium',
    name: 'Titanium',
    tagline: 'Warm anodized metal & amber',
    scheme: 'dark',
    swatches: ['#0d0c0a', '#161411', '#f59e0b', '#f2efe9'],
  },
  {
    id: 'paper',
    name: 'Warm Paper',
    tagline: 'Editorial stone & deep teal',
    scheme: 'light',
    swatches: ['#f5f3ee', '#fcfbf8', '#0f766e', '#1c1b18'],
  },
  {
    id: 'midnight',
    name: 'Cobalt Night',
    tagline: 'Deep slate navy & sky cyan',
    scheme: 'dark',
    swatches: ['#090d16', '#101726', '#38bdf8', '#edf2fa'],
  },
] as const;

export const FONTS: readonly FontSpec[] = [
  {
    id: 'inter',
    name: 'Inter',
    category: 'Precision Sans',
    description: 'Clean, neutral geometry built for dense telemetry',
    stack: "'Inter Variable', system-ui, -apple-system, 'Segoe UI', sans-serif",
    displayStack: "'Inter Variable', system-ui, -apple-system, sans-serif",
  },
  {
    id: 'jakarta',
    name: 'Plus Jakarta Sans',
    category: 'Geometric',
    description: 'Modern architectural poise with open counters',
    stack: "'Plus Jakarta Sans Variable', system-ui, -apple-system, sans-serif",
    displayStack: "'Plus Jakarta Sans Variable', system-ui, -apple-system, sans-serif",
  },
  {
    id: 'dmsans',
    name: 'DM Sans',
    category: 'Minimalist',
    description: 'Low-contrast proportions for calm, long-form reading',
    stack: "'DM Sans Variable', system-ui, -apple-system, sans-serif",
    displayStack: "'DM Sans Variable', system-ui, -apple-system, sans-serif",
  },
  {
    id: 'space',
    name: 'Space Grotesk',
    category: 'Technical',
    description: 'Crisp hardware-instrument edges and distinctive figures',
    stack: "'Space Grotesk Variable', system-ui, -apple-system, sans-serif",
    displayStack: "'Space Grotesk Variable', system-ui, -apple-system, sans-serif",
  },
  {
    id: 'mono',
    name: 'JetBrains Mono',
    category: 'Monospace',
    description: 'Full engineering terminal typeface across every label',
    stack: "'JetBrains Mono Variable', ui-monospace, SFMono-Regular, Consolas, monospace",
    displayStack: "'JetBrains Mono Variable', ui-monospace, SFMono-Regular, monospace",
  },
  {
    id: 'system',
    name: 'System Native',
    category: 'OS Default',
    description: 'Matches your operating system UI font natively',
    stack: "system-ui, -apple-system, 'Segoe UI Variable Text', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    displayStack: "system-ui, -apple-system, 'Segoe UI Variable Display', 'Segoe UI', sans-serif",
  },
] as const;

export const LAYOUTS: readonly { id: LayoutMode; label: string; description: string }[] = [
  { id: 'rail', label: 'Sidebar Rail', description: 'Grouped navigation dock on the left with full labels' },
  { id: 'dock', label: 'Slim Dock', description: 'Icon-only rail that maximizes horizontal workspace' },
  { id: 'topbar', label: 'Top Header', description: 'Full-width horizontal nav bar with zero side rail' },
] as const;

export const DENSITIES: readonly { id: DensityMode; label: string; description: string }[] = [
  { id: 'comfortable', label: 'Comfortable', description: 'Breathing room around cards, charts and rows' },
  { id: 'compact', label: 'Compact', description: 'Tighter spacing to fit more telemetry at once' },
] as const;

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: 'obsidian',
  font: 'inter',
  layout: 'rail',
  density: 'comfortable',
  monoNumbers: false,
};

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && THEMES.some((t) => t.id === value);
}

export function isFontId(value: unknown): value is FontId {
  return typeof value === 'string' && FONTS.some((f) => f.id === value);
}

export function isLayoutMode(value: unknown): value is LayoutMode {
  return value === 'rail' || value === 'dock' || value === 'topbar';
}

export function isDensityMode(value: unknown): value is DensityMode {
  return value === 'comfortable' || value === 'compact';
}

export function themeById(id: ThemeId): ThemeSpec {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function fontById(id: FontId): FontSpec {
  return FONTS.find((f) => f.id === id) ?? FONTS[0];
}

export function parseAppearance(raw: unknown, fallbackScheme: ColorScheme = 'dark'): AppearanceSettings {
  const defaultTheme: ThemeId = fallbackScheme === 'light' ? 'nordic' : 'obsidian';
  if (typeof raw !== 'object' || raw === null) {
    return { ...DEFAULT_APPEARANCE, theme: defaultTheme };
  }
  const obj = raw as Record<string, unknown>;
  return {
    theme: isThemeId(obj.theme) ? obj.theme : defaultTheme,
    font: isFontId(obj.font) ? obj.font : DEFAULT_APPEARANCE.font,
    layout: isLayoutMode(obj.layout) ? obj.layout : DEFAULT_APPEARANCE.layout,
    density: isDensityMode(obj.density) ? obj.density : DEFAULT_APPEARANCE.density,
    monoNumbers: typeof obj.monoNumbers === 'boolean' ? obj.monoNumbers : DEFAULT_APPEARANCE.monoNumbers,
  };
}

/** Next quick-cycle theme when pressing the quick theme button in the header/rail. */
export function nextTheme(current: ThemeId): ThemeId {
  const idx = THEMES.findIndex((t) => t.id === current);
  return THEMES[(idx + 1) % THEMES.length].id;
}

/** Toggles between the current scheme and its counterpart default (Obsidian <-> Nordic Frost). */
export function toggleSchemeTheme(current: ThemeId): ThemeId {
  return themeById(current).scheme === 'dark' ? 'nordic' : 'obsidian';
}
