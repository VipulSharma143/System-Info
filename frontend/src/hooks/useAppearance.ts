import { useCallback, useEffect, useState } from 'react';
import {
  fontById,
  parseAppearance,
  themeById,
  toggleSchemeTheme,
  type AppearanceSettings,
  type DensityMode,
  type FontId,
  type LayoutMode,
  type ThemeId,
} from '../lib/appearance';

const STORAGE_KEY = 'systeminfo.appearance.v1';
const LEGACY_THEME_KEY = 'system-info-theme';

function readInitialAppearance(): AppearanceSettings {
  if (typeof window === 'undefined') return parseAppearance(null, 'dark');
  const systemScheme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return parseAppearance(JSON.parse(raw), systemScheme);
    const legacy = localStorage.getItem(LEGACY_THEME_KEY);
    if (legacy === 'light') return parseAppearance({ theme: 'nordic' }, systemScheme);
    if (legacy === 'dark') return parseAppearance({ theme: 'obsidian' }, systemScheme);
  } catch {
    // Ignore invalid storage and use defaults.
  }
  return parseAppearance(null, systemScheme);
}

function applyToDocument(settings: AppearanceSettings) {
  const root = document.documentElement;
  const theme = themeById(settings.theme);
  const font = fontById(settings.font);

  root.setAttribute('data-theme', settings.theme);
  root.setAttribute('data-scheme', theme.scheme);
  root.setAttribute('data-font', settings.font);
  root.setAttribute('data-density', settings.density);
  root.setAttribute('data-mono-num', settings.monoNumbers ? 'true' : 'false');

  root.style.setProperty('--font-ui', font.stack);
  root.style.setProperty(
    '--font-display',
    settings.monoNumbers
      ? "'JetBrains Mono Variable', ui-monospace, SFMono-Regular, Consolas, monospace"
      : font.displayStack
  );
}

export function useAppearance() {
  const [settings, setSettings] = useState<AppearanceSettings>(readInitialAppearance);

  useEffect(() => {
    applyToDocument(settings);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Storage unavailable.
    }
  }, [settings]);

  const setTheme = useCallback((theme: ThemeId) => setSettings((prev) => ({ ...prev, theme })), []);
  const setFont = useCallback((font: FontId) => setSettings((prev) => ({ ...prev, font })), []);
  const setLayout = useCallback((layout: LayoutMode) => setSettings((prev) => ({ ...prev, layout })), []);
  const setDensity = useCallback((density: DensityMode) => setSettings((prev) => ({ ...prev, density })), []);
  const setMonoNumbers = useCallback((monoNumbers: boolean) => setSettings((prev) => ({ ...prev, monoNumbers })), []);
  const toggleDarkLight = useCallback(
    () => setSettings((prev) => ({ ...prev, theme: toggleSchemeTheme(prev.theme) })),
    []
  );
  const resetAppearance = useCallback(() => {
    const scheme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    setSettings(parseAppearance(null, scheme));
  }, []);

  const activeTheme = themeById(settings.theme);
  const activeFont = fontById(settings.font);

  return {
    settings,
    activeTheme,
    activeFont,
    setTheme,
    setFont,
    setLayout,
    setDensity,
    setMonoNumbers,
    toggleDarkLight,
    resetAppearance,
  };
}

export type AppearanceApi = ReturnType<typeof useAppearance>;
