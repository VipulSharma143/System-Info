import { memo } from 'react';
import { Check, Hash, Layout, Palette, RotateCcw, Rows3, Type } from 'lucide-react';
import type { AppearanceApi } from '../../../hooks/useAppearance';
import { DENSITIES, FONTS, LAYOUTS, THEMES, type LayoutMode } from '../../../lib/appearance';
import type { SystemSnapshot } from '../../../types/system';
import Button from '../../common/Button';
import Panel from '../../common/Panel';
import { Badge, SectionTitle } from '../../common/Primitives';

interface AppearancePanelProps {
  appearance: AppearanceApi;
  data: SystemSnapshot;
}

function LayoutDiagram({ mode }: { mode: LayoutMode }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-12 w-full overflow-hidden rounded-[var(--r-sm)] border border-line bg-bg p-1"
    >
      {mode === 'rail' && (
        <>
          <div className="w-6 shrink-0 rounded-[4px] bg-surface-3 p-1">
            <div className="h-1.5 w-3 rounded-full bg-[var(--accent)]" />
            <div className="mt-1 h-1 w-4 rounded-full bg-line-strong" />
            <div className="mt-1 h-1 w-3.5 rounded-full bg-line" />
          </div>
          <div className="ml-1 flex flex-1 flex-col gap-1">
            <div className="h-2.5 rounded-[3px] bg-surface-2" />
            <div className="grid flex-1 grid-cols-2 gap-1">
              <div className="rounded-[3px] bg-surface-2" />
              <div className="rounded-[3px] bg-surface-2" />
            </div>
          </div>
        </>
      )}
      {mode === 'dock' && (
        <>
          <div className="flex w-3 shrink-0 flex-col items-center gap-1 rounded-[4px] bg-surface-3 py-1">
            <div className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            <div className="h-1.5 w-1.5 rounded-full bg-line-strong" />
            <div className="h-1.5 w-1.5 rounded-full bg-line" />
          </div>
          <div className="ml-1 flex flex-1 flex-col gap-1">
            <div className="h-2.5 rounded-[3px] bg-surface-2" />
            <div className="grid flex-1 grid-cols-3 gap-1">
              <div className="rounded-[3px] bg-surface-2" />
              <div className="rounded-[3px] bg-surface-2" />
              <div className="rounded-[3px] bg-surface-2" />
            </div>
          </div>
        </>
      )}
      {mode === 'topbar' && (
        <div className="flex flex-1 flex-col gap-1">
          <div className="flex h-3 items-center gap-1 rounded-[3px] bg-surface-3 px-1.5">
            <div className="h-1.5 w-3 rounded-full bg-[var(--accent)]" />
            <div className="h-1 w-3 rounded-full bg-line-strong" />
            <div className="h-1 w-3 rounded-full bg-line" />
          </div>
          <div className="grid flex-1 grid-cols-3 gap-1">
            <div className="rounded-[3px] bg-surface-2" />
            <div className="rounded-[3px] bg-surface-2" />
            <div className="rounded-[3px] bg-surface-2" />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Appearance Studio: themes, bundled typography, layout mode, density, and live telemetry preview.
 */
function AppearancePanel({ appearance, data }: AppearancePanelProps) {
  const {
    settings,
    activeTheme,
    activeFont,
    setTheme,
    setFont,
    setLayout,
    setDensity,
    setMonoNumbers,
    resetAppearance,
  } = appearance;

  return (
    <div className="space-y-4">
      <SectionTitle
        title="Appearance"
        description="Themes, typography and workspace layout — applied immediately and saved locally"
      />

      {/* Live Preview Strip */}
      <Panel
        variant="hero"
        icon={Palette}
        title="Live workspace preview"
        meta={`${activeTheme.name} · ${activeFont.name}`}
        action={
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={resetAppearance}>
            Reset
          </Button>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-[var(--r-md)] border border-line bg-surface-2 px-4 py-3">
            <div className="eyebrow">Processor</div>
            <div className="num mt-1 text-[22px] font-semibold text-ink">{data.cpu.usedPercent.toFixed(1)}%</div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
                style={{ width: `${Math.min(100, Math.max(4, data.cpu.usedPercent))}%` }}
              />
            </div>
          </div>
          <div className="rounded-[var(--r-md)] border border-line bg-surface-2 px-4 py-3">
            <div className="eyebrow">Memory</div>
            <div className="num mt-1 text-[22px] font-semibold text-ink">
              {(data.ram.usedMB / 1024).toFixed(1)} <span className="text-[12px] font-medium text-muted">GB</span>
            </div>
            <div className="mt-1 text-[11.5px] text-faint">of {(data.ram.totalMB / 1024).toFixed(1)} GB</div>
          </div>
          <div className="rounded-[var(--r-md)] border border-line bg-surface-2 px-4 py-3">
            <div className="eyebrow">Active profile</div>
            <div className="mt-1 truncate text-[14px] font-semibold text-ink">{activeTheme.name}</div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <Badge tone="info" dot={false}>
                {activeFont.name}
              </Badge>
              <Badge tone="muted" dot={false}>
                {settings.density}
              </Badge>
            </div>
          </div>
        </div>
      </Panel>

      {/* Theme Gallery */}
      <Panel title="Color themes" icon={Palette} meta={`${THEMES.length} curated palettes`}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {THEMES.map((t) => {
            const selected = t.id === settings.theme;
            const [bg, surface, accent, text] = t.swatches;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                aria-pressed={selected}
                className={`group flex flex-col rounded-[var(--r-md)] border p-3 text-left transition-all ${
                  selected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-line bg-surface-2 hover:border-line-strong'
                }`}
              >
                {/* Miniature UI wireframe swatch */}
                <div
                  className="flex h-16 w-full flex-col justify-between rounded-[var(--r-sm)] border p-2.5"
                  style={{
                    backgroundColor: bg,
                    borderColor: t.scheme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.12)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="h-2 w-10 rounded-full opacity-90" style={{ backgroundColor: text }} />
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accent }} />
                  </div>
                  <div className="flex gap-1.5">
                    <div className="h-5 flex-1 rounded-[4px]" style={{ backgroundColor: surface }} />
                    <div className="h-5 flex-1 rounded-[4px]" style={{ backgroundColor: surface }} />
                    <div
                      className="h-5 w-7 rounded-[4px]"
                      style={{ backgroundColor: accent, opacity: 0.9 }}
                    />
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-semibold text-ink">{t.name}</span>
                      <span className="rounded bg-surface-3 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-faint">
                        {t.scheme}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11.5px] text-muted">{t.tagline}</p>
                  </div>
                  {selected && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
                      <Check className="h-3 w-3" strokeWidth={2.8} />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* Font Picker */}
      <Panel
        title="Typography"
        icon={Type}
        meta="All fonts are bundled locally for offline speed"
        action={
          <button
            type="button"
            role="switch"
            aria-checked={settings.monoNumbers}
            onClick={() => setMonoNumbers(!settings.monoNumbers)}
            className={`inline-flex items-center gap-2 rounded-[var(--r-md)] border px-3 py-1.5 text-[12px] font-medium transition-colors ${
              settings.monoNumbers
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-ink'
                : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            <Hash className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Mono telemetry numbers</span>
            <span
              className={`ml-1 inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                settings.monoNumbers ? 'bg-[var(--accent)]' : 'bg-surface-3'
              }`}
            >
              <span
                className={`h-3 w-3 rounded-full bg-white transition-transform ${
                  settings.monoNumbers ? 'translate-x-3' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {FONTS.map((f) => {
            const selected = f.id === settings.font;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFont(f.id)}
                aria-pressed={selected}
                style={{ fontFamily: f.stack }}
                className={`flex flex-col justify-between rounded-[var(--r-md)] border p-3.5 text-left transition-all ${
                  selected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-line bg-surface-2 hover:border-line-strong'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[13.5px] font-semibold text-ink">{f.name}</div>
                    <div className="mt-0.5 text-[10.5px] uppercase tracking-[0.08em] text-faint">{f.category}</div>
                  </div>
                  {selected && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
                      <Check className="h-3 w-3" strokeWidth={2.8} />
                    </span>
                  )}
                </div>

                <div className="my-3 rounded-[var(--r-sm)] border border-line bg-surface px-3 py-2">
                  <div className="text-[18px] font-semibold tracking-tight text-ink">Aa Bb 012345</div>
                  <div className="mt-0.5 text-[11.5px] text-muted">CPU 42.8% · 4.2 GHz · 62°C</div>
                </div>

                <p className="text-[11.5px] leading-relaxed text-muted">{f.description}</p>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* Layout & Density */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="Navigation layout" icon={Layout} meta="Switch workspace shell">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {LAYOUTS.map((l) => {
              const selected = l.id === settings.layout;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLayout(l.id)}
                  aria-pressed={selected}
                  className={`flex flex-col gap-2.5 rounded-[var(--r-md)] border p-3 text-left transition-colors ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-line bg-surface-2 hover:border-line-strong'
                  }`}
                >
                  <LayoutDiagram mode={l.id} />
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[12.5px] font-semibold text-ink">{l.label}</span>
                      {selected && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted">{l.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel title="Interface density" icon={Rows3} meta="Spacing scale">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {DENSITIES.map((d) => {
              const selected = d.id === settings.density;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDensity(d.id)}
                  aria-pressed={selected}
                  className={`flex flex-col justify-between rounded-[var(--r-md)] border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-line bg-surface-2 hover:border-line-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-ink">{d.label}</span>
                    {selected && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{d.description}</p>
                </button>
              );
            })}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export default memo(AppearancePanel);
