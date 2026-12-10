export const APP_NAME = 'GiftDrop';
export const APP_TAGLINE = 'Новогодний сезон · Честные розыгрыши';

export const BOT_USERNAME = (
  (import.meta.env.VITE_BOT_USERNAME as string | undefined) ||
  'SpoonRadomiserbot'
).replace(/^@/, '');

export const MINI_APP_SHORT_NAME = (
  (import.meta.env.VITE_MINI_APP_SHORT_NAME as string | undefined) || 'app'
).replace(/^\/+|\/+$/g, '');

export const DEFAULT_COVER_URL = '/prizes/festive-crystal-gift.jpg';

export interface ParallaxPreset {
  id: string;
  label: string;
  shortLabel: string;
  url: string;
  bgLayer: string;
  heroLayer: string;
  fgLayer: string;
  accentGlow: string;
}

const STUDIO_BG = '/prizes/parallax/studio-bg.jpg';
export const SPARKLES_FG = '/prizes/parallax/sparkles-fg.png';

export const PARALLAX_PRESETS: ParallaxPreset[] = [
  {
    id: 'crystal',
    label: 'Новогодний кристалл',
    shortLabel: 'Кристалл',
    url: '/prizes/festive-crystal-gift.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/crystal-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(232, 196, 162, 0.35)',
  },
  {
    id: 'macbook',
    label: 'MacBook Air M3',
    shortLabel: 'MacBook',
    url: '/prizes/macbook-air.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/macbook-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(56, 189, 248, 0.35)',
  },
  {
    id: 'iphone',
    label: 'iPhone 16 Pro',
    shortLabel: 'iPhone 16',
    url: '/prizes/iphone-16-pro.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/iphone-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(232, 196, 162, 0.38)',
  },
  {
    id: 'airpods',
    label: 'AirPods Max',
    shortLabel: 'AirPods',
    url: '/prizes/airpods-max.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/airpods-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(139, 92, 246, 0.36)',
  },
  {
    id: 'ps5',
    label: 'PlayStation 5 Pro',
    shortLabel: 'PS5 Pro',
    url: '/prizes/ps5-pro.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/ps5-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(56, 189, 248, 0.35)',
  },
  {
    id: 'tg-premium',
    label: 'Telegram Premium',
    shortLabel: 'TG Premium',
    url: '/prizes/tg-premium.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/tg-premium-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(168, 85, 247, 0.38)',
  },
];

export const PRESET_COVERS: Array<{ label: string; url: string }> =
  PARALLAX_PRESETS.map((p) => ({ label: p.label, url: p.url }));

export function findParallaxPreset(imageUrl: string): ParallaxPreset | null {
  if (!imageUrl) return null;
  const clean = imageUrl.trim();
  return (
    PARALLAX_PRESETS.find(
      (preset) =>
        clean === preset.url || clean.endsWith(preset.url)
    ) ?? null
  );
}

export function buildGiveawayLink(giveawayId: string): string {
  return `https://t.me/${BOT_USERNAME}/${MINI_APP_SHORT_NAME}?startapp=g_${encodeURIComponent(
    giveawayId
  )}`;
}

export function buildReferralLink(
  giveawayId: string | undefined,
  telegramId: number | undefined
): string {
  if (giveawayId && telegramId) {
    return `https://t.me/${BOT_USERNAME}/${MINI_APP_SHORT_NAME}?startapp=g_${encodeURIComponent(
      giveawayId
    )}_ref_${telegramId}`;
  }
  if (giveawayId) {
    return buildGiveawayLink(giveawayId);
  }
  if (telegramId) {
    return `https://t.me/${BOT_USERNAME}/${MINI_APP_SHORT_NAME}?startapp=ref_${telegramId}`;
  }
  return `https://t.me/${BOT_USERNAME}/${MINI_APP_SHORT_NAME}`;
}
