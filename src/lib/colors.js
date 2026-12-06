// Her kavanozun kendi rengi olsun diye küçük bir palet. Renkler kart
// zemininde okunaklı kalacak kadar doygun, yan yana durunca yormayacak
// kadar da yumuşak seçildi.

export const PALETTE = [
  { id: 'amber',  name: 'Amber',  light: '#f0bc55', base: '#e0a42e', dark: '#c08415', tint: '#fbf2df', tintDark: '#352c18' },
  { id: 'coral',  name: 'Coral',  light: '#ee8a72', base: '#e0705a', dark: '#b94e3a', tint: '#fceeea', tintDark: '#38231d' },
  { id: 'rose',   name: 'Rose',   light: '#de7ba4', base: '#cc5c8b', dark: '#a63e6c', tint: '#fbecf2', tintDark: '#351f2a' },
  { id: 'violet', name: 'Violet', light: '#9a8bd8', base: '#7c6bc4', dark: '#5b4ca0', tint: '#efedfa', tintDark: '#262240' },
  { id: 'ocean',  name: 'Ocean',  light: '#5d9dc4', base: '#3e7fa8', dark: '#2a6288', tint: '#e9f2f8', tintDark: '#1b2c38' },
  { id: 'teal',   name: 'Teal',   light: '#4fb3a3', base: '#2f9c8f', dark: '#1d7a6e', tint: '#e6f5f2', tintDark: '#16302d' },
  { id: 'green',  name: 'Green',  light: '#7cb868', base: '#5c9e4b', dark: '#427936', tint: '#eef6ea', tintDark: '#1f2e1b' },
  { id: 'clay',   name: 'Clay',   light: '#c79055', base: '#b0763f', dark: '#8d5b2a', tint: '#f8f0e6', tintDark: '#33261a' },
];

export const SLATE = {
  id: 'slate',
  name: 'Slate',
  light: '#8fa0ae',
  base: '#6f8394',
  dark: '#536576',
  tint: '#eef1f4',
  tintDark: '#22282e',
};

// Uygulamanın ana rengi, üç role ayrılmış durumda:
//   base    — açık temada geniş yüzey (üst blok, düğmeler), üstünde beyaz yazı
//   soft    — koyu temada doygun vurgu: düğme zemini, seçili sekme, önemli sayı
//   surface — koyu temada geniş yüzey. Zeminden açık ve rengi belli olacak
//             kadar tonlu; base'i koyu temada kullanmak her şeyi çamura çeviriyor.
export const ACCENTS = [
  { id: 'red',   name: 'Berry', base: '#9c4655', soft: '#eba3ad', surface: '#3a262b' },
  { id: 'pine',  name: 'Pine',  base: '#1e3a34', soft: '#7cc4af', surface: '#1b3a33' },
  { id: 'navy',  name: 'Navy',  base: '#1f3350', soft: '#8ab4ea', surface: '#1d3151' },
  { id: 'plum',  name: 'Plum',  base: '#452a46', soft: '#d09dd4', surface: '#3d2740' },
  { id: 'ember', name: 'Ember', base: '#5a2f23', soft: '#ec9e85', surface: '#4a2a20' },
  { id: 'ink',   name: 'Ink',   base: '#262a30', soft: '#b6c2cf', surface: '#262c34' },
  { id: 'olive', name: 'Olive', base: '#3a3f22', soft: '#c3cd83', surface: '#343a20' },
];

/** İki hex rengi karıştırır; a = 0 ilki, 1 ikincisi. */
function mixHex(a, b, amount) {
  const x = toRgb(a);
  const y = toRgb(b);
  return toHex(x.map((c, i) => c * (1 - amount) + y[i] * amount));
}

/**
 * Bir vurgu renginin o temadaki rolleri. Hepsi zeminine karşı en az 4.5:1.
 *
 * Üst blok (hero) yumuşak: açık temada rengin çok açık bir tonu üstünde
 * koyu yazı, koyu temada koyu tonlu zemin üstünde pastel yazı. Sarı yazı yok;
 * öne çıkan sayı vurgu renginin kendisi.
 */
export function accentRoles(accent, theme) {
  if (theme === 'dark') {
    const surface = accent.surface;
    return {
      surface,
      heroInk: readableOn(mixHex(accent.soft, '#d0d0d0', 0.6), [surface], 'dark', 4.6),
      heroFigure: readableOn(accent.soft, [surface], 'dark', 6),
      heroPill: mixHex(surface, '#ffffff', 0.08),
      fill: accent.soft,
      onFill: '#1d1416',
      bright: readableOn(accent.soft, ['#1d1a1c', '#151314'], 'dark', 4.6),
    };
  }
  const surface = mixHex(accent.base, '#ffffff', 0.88);
  const heroPill = mixHex(accent.base, '#ffffff', 0.78);
  return {
    surface,
    heroInk: readableOn(mixHex(accent.base, '#6b6b6b', 0.55), [surface, heroPill], 'light', 4.6),
    heroFigure: readableOn(accent.base, [surface], 'light', 5.5),
    heroPill,
    fill: readableOn(accent.base, ['#ffffff'], 'light', 4.6),
    onFill: '#ffffff',
    bright: readableOn(accent.base, ['#ffffff', '#fbf8f6'], 'light', 4.6),
  };
}

export const DEFAULT_ACCENT = 'red';

export function isAccentId(id) {
  return ACCENTS.some((a) => a.id === id);
}

export function accentOf(id) {
  return ACCENTS.find((a) => a.id === id) ?? ACCENTS.find((a) => a.id === DEFAULT_ACCENT);
}

export const THEMES = ['system', 'light', 'dark'];

export function isTheme(value) {
  return THEMES.includes(value);
}

/** Seçime ve cihaz tercihine bakarak hangi tema uygulanacak. */
export function resolveTheme(choice, prefersDark = false) {
  if (choice === 'light' || choice === 'dark') return choice;
  return prefersDark ? 'dark' : 'light';
}

/** Bir hedef renginin o temadaki zemin tonu. */
export function tintFor(color, theme) {
  return theme === 'dark' ? color.tintDark : color.tint;
}

export const DEFAULT_COLOR = 'amber';

export function isColorId(id) {
  return PALETTE.some((c) => c.id === id) || isHexColor(id);
}

/** Kullanıcının kendi seçtiği renk "#rrggbb" olarak saklanıyor. */
export function isHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return { h, s, l };
}

// ---------- okunaklı yazı tonu ----------
//
// Hedef renkleri yazı olarak da kullanılıyor (tutar, kutlama, "yeni" notu).
// Açık renkler (amber, teal…) kendi soluk zeminlerinde 2–3:1'de kalıyordu.
// Her renk için aynı tonun, zeminine karşı en az 4.5:1 tutan hali türetilir:
// açık temada koyulaştırılır, koyu temada açılır. Kendi seçilen renkler de dahil.

function toRgb(color) {
  if (isHexColor(color)) {
    return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  }
  const m = /hsl\(\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%\s*\)/.exec(color ?? '');
  if (!m) return null;
  const h = Number(m[1]) / 360;
  const s = Number(m[2]) / 100;
  const l = Number(m[3]) / 100;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const ch = (t) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return s === 0 ? [l, l, l] : [ch(h + 1 / 3), ch(h), ch(h - 1 / 3)];
}

function luminance(rgb) {
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

/** İki renk arasındaki WCAG karşıtlık oranı. Okunamayan renkte 1. */
export function contrastRatio(a, b) {
  const x = toRgb(a);
  const y = toRgb(b);
  if (!x || !y) return 1;
  const [hi, lo] = [luminance(x), luminance(y)].sort((m, n) => n - m);
  return (hi + 0.05) / (lo + 0.05);
}

function toHex(rgb) {
  return `#${rgb.map((c) => Math.round(Math.max(0, Math.min(1, c)) * 255).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Rengin, verilen zeminlerin hepsinde en az `min` karşıtlık tutan en yakın hali.
 * Açık temada siyaha, koyu temada beyaza doğru adım adım karıştırılır.
 */
export function readableOn(color, backgrounds, theme = 'light', min = 4.5) {
  const rgb = toRgb(color);
  if (!rgb) return theme === 'dark' ? '#ffffff' : '#171a21';
  const target = theme === 'dark' ? 1 : 0;
  for (let k = 0; k <= 20; k += 1) {
    const a = k / 20;
    const candidate = toHex(rgb.map((c) => c * (1 - a) + target * a));
    if (backgrounds.every((bg) => contrastRatio(candidate, bg) >= min)) return candidate;
  }
  return theme === 'dark' ? '#ffffff' : '#171a21';
}

/** Renkli bir zeminin üstündeki yazı: beyaz ya da koyu, hangisi daha okunaklıysa. */
export function textOn(background) {
  return contrastRatio('#ffffff', background) >= contrastRatio('#171a21', background)
    ? '#ffffff'
    : '#171a21';
}

/**
 * Renkle dolu bir öğe (seçili çip) için zemin ve yazı. Orta tonlarda ne beyaz
 * ne koyu yazı 4.5:1'i tutuyor; o zaman zemin biraz koyulaştırılıp beyaz yazılır.
 */
export function filledWith(color) {
  const fg = textOn(color);
  if (contrastRatio(fg, color) >= 4.5) return { bg: color, fg };
  return { bg: readableOn(color, ['#ffffff'], 'light'), fg: '#ffffff' };
}

/** Hedef renginin kartında ve beyaz zeminde yazı olarak kullanılacak tonu. */
export function inkFor(color, theme = 'light') {
  return theme === 'dark'
    ? readableOn(color.light ?? color.base, [color.tintDark, '#1d1a1c', '#151314'], 'dark')
    : readableOn(color.dark ?? color.base, [color.tint, '#ffffff', '#fbf8f6'], 'light');
}

const pct = (v) => `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`;

/**
 * Tek bir renkten kartın ihtiyaç duyduğu beş tonu türetir: kavanozun sıvısı
 * için açık/koyu uçlar, kart zemini için açık ve koyu temada birer sırlı ton.
 */
export function toneFromHex(hex) {
  const { h, s, l } = hexToHsl(hex);
  const deg = Math.round(h * 360);
  const sat = Math.max(0.18, Math.min(0.85, s));
  const hsl = (lightness, saturation = sat) =>
    `hsl(${deg} ${pct(saturation)} ${pct(lightness)})`;
  return {
    id: hex.toLowerCase(),
    name: 'Custom',
    base: hex,
    light: hsl(Math.min(0.78, l + 0.12)),
    dark: hsl(Math.max(0.16, l - 0.14)),
    tint: hsl(0.95, Math.min(0.6, sat)),
    tintDark: hsl(0.15, Math.min(0.5, sat)),
  };
}

export function colorOf(id) {
  if (isHexColor(id)) return toneFromHex(id);
  return PALETTE.find((c) => c.id === id) ?? PALETTE.find((c) => c.id === DEFAULT_COLOR);
}

// Simge seçilince renk kendiliğinden gelsin; kullanıcı isterse değiştirir.
const BY_EMOJI = {
  '🎯': 'amber',
  '🏖️': 'ocean',
  '🏠': 'clay',
  '🚗': 'coral',
  '📚': 'violet',
  '🎁': 'rose',
  '🛫': 'teal',
  '🪴': 'green',
};

export function colorForEmoji(emoji) {
  return BY_EMOJI[emoji] ?? DEFAULT_COLOR;
}

/**
 * Yeni bir hedefe verilecek renk. Önce paletteki kullanılmamış renklerden
 * biri; hepsi doluysa baştan döner. Böylece kullanıcı hiç seçim yapmasa da
 * liste tek düze olmuyor.
 */
export function nextColor(usedIds = []) {
  const used = new Set(usedIds.filter(Boolean));
  const free = PALETTE.find((c) => !used.has(c.id));
  if (free) return free.id;
  return PALETTE[used.size % PALETTE.length].id;
}
