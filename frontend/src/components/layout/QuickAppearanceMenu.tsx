import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, SlidersHorizontal, Sun, Type } from 'lucide-react';
import type { AppearanceApi } from '../../hooks/useAppearance';
import { FONTS, LAYOUTS, THEMES } from '../../lib/appearance';

interface QuickAppearanceMenuProps {
  appearance: AppearanceApi;
  onOpenSettings: () => void;
}

/**
 * Lightweight popover in the header for switching themes, fonts and shell layout from any page.
 */
export default function QuickAppearanceMenu({ appearance, onOpenSettings }: QuickAppearanceMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { settings, activeTheme, activeFont, setTheme, setFont, setLayout, toggleDarkLight } = appearance;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const SchemeIcon = activeTheme.scheme === 'dark' ? Sun : Moon;

  return (
    <div ref={rootRef} className="relative flex items-center gap-1">
      <button
        type="button"
        onClick={toggleDarkLight}
        title={activeTheme.scheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        aria-label="Toggle light and dark theme"
        className="flex h-8 w-8 items-center justify-center rounded-[var(--r-md)] border border-line bg-surface-2 text-muted transition-colors hover:border-line-strong hover:text-ink"
      >
        <SchemeIcon className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Appearance: theme, font and layout"
        className={`flex h-8 items-center gap-2 rounded-[var(--r-md)] border px-2.5 text-[12px] font-medium transition-colors ${
          open
            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-ink'
            : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-ink'
        }`}
      >
        <span
          className="h-2.5 w-2.5 rounded-full ring-1 ring-white/20"
          style={{ backgroundColor: activeTheme.swatches[2] }}
        />
        <span className="hidden sm:inline">{activeFont.name}</span>
        <Palette className="h-3.5 w-3.5 sm:hidden" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Quick appearance settings"
          className="absolute right-0 top-10 z-50 w-[308px] rounded-[var(--r-lg)] border border-line-strong bg-surface p-3.5 shadow-[var(--shadow-pop)]"
        >
          <div>
            <div className="eyebrow mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Palette className="h-3 w-3" />
                Theme
              </span>
              <span className="text-[10px] font-medium normal-case tracking-normal text-muted">{activeTheme.name}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {THEMES.map((t) => {
                const selected = t.id === settings.theme;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTheme(t.id)}
                    className={`flex items-center gap-1.5 rounded-[var(--r-sm)] border px-2 py-1.5 text-left text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-ink'
                        : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/15"
                      style={{ backgroundColor: t.swatches[2] }}
                    />
                    <span className="truncate">{t.name.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3.5 border-t border-line pt-3">
            <div className="eyebrow mb-2 flex items-center gap-1.5">
              <Type className="h-3 w-3" />
              Font
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {FONTS.map((f) => {
                const selected = f.id === settings.font;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFont(f.id)}
                    style={{ fontFamily: f.stack }}
                    className={`flex items-center justify-between gap-1 rounded-[var(--r-sm)] border px-2.5 py-1.5 text-[11.5px] transition-colors ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-ink'
                        : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <span className="truncate">{f.name}</span>
                    {selected && <Check className="h-3 w-3 shrink-0 text-[var(--accent)]" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3.5 border-t border-line pt-3">
            <div className="eyebrow mb-2 flex items-center gap-1.5">
              <SlidersHorizontal className="h-3 w-3" />
              Navigation layout
            </div>
            <div className="grid grid-cols-3 gap-1">
              {LAYOUTS.map((l) => {
                const selected = l.id === settings.layout;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLayout(l.id)}
                    className={`rounded-[var(--r-sm)] border px-2 py-1.5 text-center text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-ink'
                        : 'border-line bg-surface-2 text-muted hover:text-ink'
                    }`}
                  >
                    {l.label.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onOpenSettings();
            }}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[var(--r-sm)] border border-line bg-surface-2 py-1.5 text-[11.5px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-3"
          >
            Open full appearance &amp; settings
          </button>
        </div>
      )}
    </div>
  );
}
