export const APP_NAME = 'PRIZMA';
export const APP_TAGLINE = 'Кристально честные розыгрыши';

export const FREE_VISIBLE_GIVEAWAYS = 3;
export const FREE_CREATOR_LAUNCHES = 2;

export const BOT_USERNAME = (
  (import.meta.env.VITE_BOT_USERNAME as string | undefined) ||
  'SpoonRadomiserbot'
).replace(/^@/, '');

export const MINI_APP_SHORT_NAME = (
  (import.meta.env.VITE_MINI_APP_SHORT_NAME as string | undefined) || 'app'
).replace(/^\/+|\/+$/g, '');

export const DEFAULT_COVER_URL = '/prizes/mega-bundle.jpg';

export type PresetCategory = 'Мега' | 'Apple' | 'Сеты' | 'Подарки';

export interface ParallaxPreset {
  id: string;
  label: string;
  shortLabel: string;
  category: PresetCategory;
  url: string;
  bgLayer: string;
  heroLayer: string;
  fgLayer: string;
  accentGlow: string;
}

export const PRESET_CATEGORIES: Array<'Все' | PresetCategory> = [
  'Все',
  'Мега',
  'Apple',
  'Сеты',
  'Подарки',
];

const STUDIO_BG = '/prizes/parallax/studio-bg.jpg';
export const SPARKLES_FG = '/prizes/parallax/sparkles-fg.png';

export const PARALLAX_PRESETS: ParallaxPreset[] = [
  {
    id: 'mega-bundle',
    label: 'Большой розыгрыш (Мега-сет)',
    shortLabel: 'Мега-сет',
    category: 'Мега',
    url: '/prizes/mega-bundle.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/mega-bundle-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(232, 196, 162, 0.4)',
  },
  {
    id: 'iphone-pro',
    label: 'iPhone Pro Titanium',
    shortLabel: 'iPhone Pro',
    category: 'Apple',
    url: '/prizes/iphone-16-pro.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/iphone-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(232, 196, 162, 0.38)',
  },
  {
    id: 'macbook',
    label: 'MacBook Air Midnight',
    shortLabel: 'MacBook Air',
    category: 'Apple',
    url: '/prizes/macbook-air.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/macbook-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(56, 189, 248, 0.35)',
  },
  {
    id: 'airpods',
    label: 'AirPods Max',
    shortLabel: 'AirPods Max',
    category: 'Apple',
    url: '/prizes/airpods-max.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/airpods-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(139, 92, 246, 0.36)',
  },
  {
    id: 'apple-duo',
    label: 'Apple Duo: iPhone + AirPods',
    shortLabel: 'Apple Duo',
    category: 'Сеты',
    url: '/prizes/apple-duo.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/apple-duo-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(139, 92, 246, 0.38)',
  },
  {
    id: 'creator-set',
    label: 'Сет блогера: MacBook + iPhone',
    shortLabel: 'Сет блогера',
    category: 'Сеты',
    url: '/prizes/creator-set.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/creator-set-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(56, 189, 248, 0.38)',
  },
  {
    id: 'crystal',
    label: 'VIP Подарок-сюрприз',
    shortLabel: 'VIP Сюрприз',
    category: 'Подарки',
    url: '/prizes/festive-crystal-gift.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/crystal-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(232, 196, 162, 0.35)',
  },
];

export const PRESET_COVERS: Array<{ label: string; url: string }> =
  PARALLAX_PRESETS.map((p) => ({ label: p.label, url: p.url }));

export function findParallaxPreset(imageUrl: string): ParallaxPreset | null {
  if (!imageUrl) return null;
  const clean = imageUrl.trim();
  return (
    PARALLAX_PRESETS.find(
      (preset) => clean === preset.url || clean.endsWith(preset.url)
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
