import { describe, it, expect } from 'vitest';
import {
  PALETTE,
  SLATE,
  colorOf,
  isColorId,
  colorForEmoji,
  DEFAULT_COLOR,
  ACCENTS,
  accentOf,
  isAccentId,
  DEFAULT_ACCENT,
  THEMES,
  isTheme,
  resolveTheme,
  tintFor,
  accentRoles,
  inkFor,
  contrastRatio,
  textOn,
  filledWith,
} from './colors.js';

describe('palet', () => {
  it('kimlikler benzersizdir', () => {
    const ids = PALETTE.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('her renkte dört ton vardır', () => {
    for (const c of [...PALETTE, SLATE]) {
      for (const key of ['light', 'base', 'dark', 'tint']) {
        expect(c[key]).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('genel kavanozun rengi palette değildir', () => {
    expect(isColorId(SLATE.id)).toBe(false);
  });
});

describe('colorOf', () => {
  it('kimliğe göre bulur', () => {
    expect(colorOf('ocean').name).toBe('Ocean');
  });

  it('bilinmeyen kimlikte varsayılana düşer', () => {
    expect(colorOf('neon').id).toBe(DEFAULT_COLOR);
    expect(colorOf(undefined).id).toBe(DEFAULT_COLOR);
  });
});

describe('colorForEmoji', () => {
  it('bilinen simgeye renk atar', () => {
    expect(colorForEmoji('🏖️')).toBe('ocean');
    expect(colorForEmoji('🪴')).toBe('green');
  });

  it('her eşleşme palette vardır', () => {
    for (const emoji of ['🎯', '🏖️', '🏠', '🚗', '📚', '🎁', '🛫', '🪴']) {
      expect(isColorId(colorForEmoji(emoji))).toBe(true);
    }
  });

  it('bilinmeyen simgede varsayılanı verir', () => {
    expect(colorForEmoji('🦕')).toBe(DEFAULT_COLOR);
  });
});

describe('vurgu renkleri', () => {
  it('kimlikler benzersiz ve tonları tam', () => {
    const ids = ACCENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of ACCENTS) {
      expect(a.base).toMatch(/^#[0-9a-f]{6}$/i);
      expect(a.soft).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('bilinmeyen vurgu varsayılana düşer', () => {
    expect(accentOf('neon').id).toBe(DEFAULT_ACCENT);
    expect(isAccentId('pine')).toBe(true);
    expect(isAccentId('neon')).toBe(false);
  });
});

describe('tema', () => {
  it('üç seçenek vardır', () => {
    expect(THEMES).toEqual(['system', 'light', 'dark']);
    expect(isTheme('dark')).toBe(true);
    expect(isTheme('sepia')).toBe(false);
  });

  it('açık ve koyu seçimi cihaz tercihini ezer', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('sistem seçildiyse cihaza uyar', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('her renkte iki zemin tonu vardır', () => {
    for (const c of [...PALETTE, SLATE]) {
      expect(tintFor(c, 'light')).toBe(c.tint);
      expect(tintFor(c, 'dark')).toBe(c.tintDark);
    }
  });
});

describe('accentRoles', () => {
  const pine = accentOf('pine');

  it('her vurgu rengi her iki temada her rolde 4.5:1 tutar', () => {
    for (const a of ACCENTS) {
      for (const theme of ['light', 'dark']) {
        const r = accentRoles(a, theme);
        expect(contrastRatio(r.heroInk, r.surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(r.heroInk, r.heroPill)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(r.heroFigure, r.surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(r.onFill, r.fill)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('açık temada üst blok rengin açık tonu, koyu temada ayrı koyu ton', () => {
    expect(contrastRatio('#ffffff', accentRoles(pine, 'light').surface)).toBeLessThan(1.3);
    expect(accentRoles(pine, 'dark').surface).toBe(pine.surface);
  });

  it('her vurgu rengi üç tonu da taşır', () => {
    for (const a of ACCENTS) {
      for (const key of ['base', 'soft', 'surface']) {
        expect(a[key]).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });
});

describe('okunaklı yazı tonu', () => {
  it('her palet rengi kendi kartında ve beyazda 4.5:1 tutar', () => {
    for (const c of [...PALETTE, SLATE]) {
      const light = inkFor(c, 'light');
      for (const bg of [c.tint, '#ffffff']) expect(contrastRatio(light, bg)).toBeGreaterThanOrEqual(4.5);
      const dark = inkFor(c, 'dark');
      for (const bg of [c.tintDark, '#1b1f23']) expect(contrastRatio(dark, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('kendi seçilen açık renk de okunur hale gelir', () => {
    const tone = colorOf('#ffe066');
    expect(contrastRatio(inkFor(tone, 'light'), tone.tint)).toBeGreaterThanOrEqual(4.5);
  });

  it('karşıtlık oranı bilinen değerleri verir', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#8e1c24', '#ffffff')).toBeGreaterThan(8);
  });
});

it('renkli zeminde yazı her zaman 4.5:1 tutar', () => {
  for (const c of [...PALETTE, SLATE, colorOf('#ffe066'), colorOf('#7a7a7a')]) {
    const { bg, fg } = filledWith(c.base);
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  }
  expect(textOn('#ffffff')).toBe('#171a21');
});
