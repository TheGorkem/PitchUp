/** Uygulama temaları: her temanın koyu ve açık hali. Anahtar adları ilk temadan kaldı ("green" = vurgu rengi). */
export type Palette = {
  bg: string;
  bgRaised: string;
  glass: string;
  glassBorder: string;
  glassStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textFaint: string;
  green: string;
  greenSolid: string;
  greenTint: string;
  orange: string;
  orangeTint: string;
  gold: string;
  goldTint: string;
  danger: string;
  /** Kart içindeki ince dolgu (satır, kutucuk). */
  fill: string;
  /** Ayırıcı çizgi ve ilerleme çubuğu zemini. */
  line: string;
  /** Alttaki yapışkan çubuk: yarı saydam zemin. */
  overlay: string;
};
export type Mode = 'dark' | 'light';
export type ModeSetting = Mode | 'system';
export type ThemeDef = { id: string; name: string; dark: Palette; light: Palette };

const DARK_TEXT = { text: '#EEF3F0', textSecondary: '#B4C2BB', textMuted: '#8FA39A', textFaint: '#5E6E67' };
const LIGHT_TEXT = { text: '#111814', textSecondary: '#3B4842', textMuted: '#5C6A63', textFaint: '#8A968F' };
const DARK_SURF = { glass: 'rgba(255,255,255,0.06)', glassBorder: 'rgba(255,255,255,0.08)', glassStrong: 'rgba(255,255,255,0.12)' };
const LIGHT_SURF = { glass: '#FFFFFF', glassBorder: 'rgba(17,24,20,0.08)', glassStrong: 'rgba(17,24,20,0.07)' };
const DARK_FIXED = { orange: '#F5A25D', orangeTint: 'rgba(245,162,93,0.15)', gold: '#F4D35E', goldTint: 'rgba(241,196,15,0.15)', danger: '#F08C7E' };
const LIGHT_FIXED = { orange: '#B85A14', orangeTint: 'rgba(184,90,20,0.12)', gold: '#8A6700', goldTint: 'rgba(201,150,0,0.14)', danger: '#B93A2A' };

const tint = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

function dark(bg: string, bgRaised: string, accent: string, solid: string): Palette {
  return { bg, bgRaised, ...DARK_SURF, ...DARK_TEXT, ...DARK_FIXED, green: accent, greenSolid: solid, greenTint: tint(accent, 0.15), fill: 'rgba(255,255,255,0.05)', line: 'rgba(255,255,255,0.1)', overlay: tint(bg, 0.92) };
}
function light(bg: string, accent: string, solid: string): Palette {
  return { bg, bgRaised: '#FFFFFF', ...LIGHT_SURF, ...LIGHT_TEXT, ...LIGHT_FIXED, green: accent, greenSolid: solid, greenTint: tint(solid, 0.12), fill: 'rgba(17,24,20,0.05)', line: 'rgba(17,24,20,0.1)', overlay: tint(bg, 0.94) };
}

export const THEMES: ThemeDef[] = [
  { id: 'gece', name: 'Gece yeşili', dark: dark('#0F1513', '#141B18', '#5BE3A6', '#22875A'), light: light('#F2F6F4', '#14784C', '#1C8754') },
  { id: 'okyanus', name: 'Okyanus', dark: dark('#0C131D', '#111A26', '#6CC0FF', '#2271C4'), light: light('#F1F5FA', '#1A62AD', '#2268B8') },
  { id: 'gunbatimi', name: 'Gün batımı', dark: dark('#16100D', '#1E1612', '#FF9A6B', '#C4501F'), light: light('#FBF4F0', '#A8411A', '#BC4A1C') },
  { id: 'lavanta', name: 'Lavanta', dark: dark('#120F1A', '#191524', '#BBA3FF', '#6E4FD6'), light: light('#F5F2FB', '#5B3DBF', '#6447CC') },
  { id: 'derbi', name: 'Derbi', dark: dark('#150D0F', '#1D1316', '#FF7583', '#C42F41'), light: light('#FBF2F3', '#A8202E', '#BE2B3B') },
  { id: 'grafit', name: 'Grafit', dark: dark('#101113', '#17181B', '#C6F25D', '#4F7A14'), light: light('#F4F4F5', '#476F10', '#4C7812') },
];

export function paletteFor(id: string, mode: Mode): Palette {
  const t = THEMES.find((x) => x.id === id) ?? THEMES[0];
  return t[mode];
}

export function resolveMode(setting: ModeSetting, system: Mode | null | undefined): Mode {
  return setting === 'system' ? (system ?? 'dark') : setting;
}

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};

/** WCAG kontrast oranı (yalnız #RRGGBB). */
export function contrast(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
