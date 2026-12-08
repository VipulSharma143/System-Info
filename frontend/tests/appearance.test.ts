import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_APPEARANCE,
  DENSITIES,
  FONTS,
  LAYOUTS,
  THEMES,
  fontById,
  isDensityMode,
  isFontId,
  isLayoutMode,
  isThemeId,
  nextTheme,
  parseAppearance,
  themeById,
  toggleSchemeTheme,
} from '../src/lib/appearance.ts';

describe('appearance catalogue', () => {
  it('provides multiple dark and light themes with valid swatches', () => {
    assert.ok(THEMES.length >= 6);
    assert.ok(THEMES.some((t) => t.scheme === 'dark'));
    assert.ok(THEMES.some((t) => t.scheme === 'light'));
    for (const t of THEMES) {
      assert.equal(t.swatches.length, 4);
      assert.ok(isThemeId(t.id));
    }
  });

  it('provides multiple bundled font options plus system native', () => {
    assert.ok(FONTS.length >= 6);
    for (const f of FONTS) {
      assert.ok(isFontId(f.id));
      assert.ok(f.stack.length > 0 && f.displayStack.length > 0);
    }
  });

  it('provides rail, dock and topbar layouts plus two densities', () => {
    assert.deepEqual(LAYOUTS.map((l) => l.id), ['rail', 'dock', 'topbar']);
    assert.deepEqual(DENSITIES.map((d) => d.id), ['comfortable', 'compact']);
    assert.ok(isLayoutMode('topbar'));
    assert.ok(isDensityMode('compact'));
  });
});

describe('parseAppearance', () => {
  it('falls back cleanly on invalid or empty input', () => {
    assert.deepEqual(parseAppearance(null, 'dark'), { ...DEFAULT_APPEARANCE, theme: 'obsidian' });
    assert.deepEqual(parseAppearance(null, 'light'), { ...DEFAULT_APPEARANCE, theme: 'nordic' });
    assert.deepEqual(
      parseAppearance({ theme: 'unknown', font: 'bogus', layout: 'grid', density: 'huge', monoNumbers: 'yes' }, 'dark'),
      { ...DEFAULT_APPEARANCE, theme: 'obsidian' }
    );
  });

  it('preserves valid appearance preferences', () => {
    const parsed = parseAppearance(
      { theme: 'terminal', font: 'space', layout: 'topbar', density: 'compact', monoNumbers: true },
      'light'
    );
    assert.deepEqual(parsed, {
      theme: 'terminal',
      font: 'space',
      layout: 'topbar',
      density: 'compact',
      monoNumbers: true,
    });
  });
});

describe('theme helpers', () => {
  it('cycles through all themes and wraps around', () => {
    let cur = THEMES[0].id;
    for (let i = 0; i < THEMES.length; i++) cur = nextTheme(cur);
    assert.equal(cur, THEMES[0].id);
  });

  it('toggles between dark and light default themes', () => {
    assert.equal(themeById(toggleSchemeTheme('obsidian')).scheme, 'light');
    assert.equal(themeById(toggleSchemeTheme('nordic')).scheme, 'dark');
    assert.equal(fontById('jakarta').id, 'jakarta');
  });
});
