import type { ChipTone } from '@/domain/groupHub';

/** "Gece yeşili" teması (Superdesign taslağı c84de81e). Şimdilik grup ekranlarında kullanılıyor. */
export const night = {
  bg: '#0F1513',
  bgRaised: '#141B18',
  glass: 'rgba(255,255,255,0.06)',
  glassBorder: 'rgba(255,255,255,0.08)',
  glassStrong: 'rgba(255,255,255,0.12)',
  text: '#EEF3F0',
  textSecondary: '#B4C2BB',
  textMuted: '#8FA39A',
  textFaint: '#5E6E67',
  green: '#5BE3A6',
  greenSolid: '#2FAE73',
  greenTint: 'rgba(52,211,140,0.15)',
  orange: '#F5A25D',
  orangeTint: 'rgba(245,162,93,0.15)',
  gold: '#F4D35E',
  goldTint: 'rgba(241,196,15,0.15)',
  danger: '#F08C7E',
} as const;

export const radius = { card: 26, row: 22, pill: 999, control: 18 } as const;

/** Kartlarda kullanılan yarı saydam "buzlu cam" yüzey. */
export const glass = {
  backgroundColor: night.glass,
  borderWidth: 1,
  borderColor: night.glassBorder,
} as const;

/** Ana düğmenin yeşil parıltısı. */
export const primaryGlow = { boxShadow: '0px 10px 28px rgba(52,211,140,0.35)' } as const;

export const chipColors: Record<ChipTone, { bg: string; fg: string }> = {
  green: { bg: night.greenTint, fg: night.green },
  orange: { bg: night.orangeTint, fg: '#F5B47A' },
  gold: { bg: night.goldTint, fg: night.gold },
  gray: { bg: 'rgba(255,255,255,0.10)', fg: night.textSecondary },
};

/** İsimden sabit renk seçen koyu zeminli avatar paleti. */
const AVATARS: [string, string][] = [
  ['#1D4D3A', '#7CEBB8'], ['#4D3320', '#F5B47A'], ['#1F3650', '#93C4F2'], ['#3A2A4D', '#C9A9EE'],
  ['#43401C', '#E9DC7A'], ['#4D2330', '#F29BB2'], ['#1C4447', '#7FDCE3'], ['#2E3B22', '#B9E38A'],
];
export function avatarColors(key: string): { bg: string; fg: string } {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [bg, fg] = AVATARS[h % AVATARS.length];
  return { bg, fg };
}

/** Koyu ekranlarda Stack başlığı ve içerik zemini. */
export const nightStackOptions = {
  headerTintColor: night.text,
  headerTitleStyle: { color: night.text },
  headerLargeTitleStyle: { color: night.text },
  contentStyle: { backgroundColor: night.bg },
  headerStyle: { backgroundColor: night.bg },
  headerShadowVisible: false,
  statusBarStyle: 'light',
} as const;

/** Koyu zeminde varsayılan yazı. */
export const nightText = { color: night.text } as const;
