export const APP_NAME = 'PRIZMA';
export const APP_TAGLINE = 'Кристально честные розыгрыши';

export const BOT_USERNAME = (
  (import.meta.env.VITE_BOT_USERNAME as string | undefined) ||
  'SpoonRadomiserbot'
).replace(/^@/, '');

export const MINI_APP_SHORT_NAME = (
  (import.meta.env.VITE_MINI_APP_SHORT_NAME as string | undefined) || 'app'
).replace(/^\/+|\/+$/g, '');

export const DEFAULT_COVER_URL = '/prizes/mega-bundle.jpg';

export type PresetCategory =
  | 'Мега'
  | 'Смартфоны'
  | 'Гейминг'
  | 'Техника'
  | 'Бьюти'
  | 'Подарки';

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
  'Смартфоны',
  'Гейминг',
  'Техника',
  'Бьюти',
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
    id: 'iphone-18-pro',
    label: 'iPhone 18 Pro',
    shortLabel: 'iPhone 18 Pro',
    category: 'Смартфоны',
    url: '/prizes/iphone-18-pro.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/iphone-18-pro-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(232, 196, 162, 0.38)',
  },
  {
    id: 'samsung-s26',
    label: 'Galaxy S26 Ultra',
    shortLabel: 'Galaxy S26',
    category: 'Смартфоны',
    url: '/prizes/samsung-s26.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/samsung-s26-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(56, 189, 248, 0.36)',
  },
  {
    id: 'ps5',
    label: 'PlayStation 5 Pro',
    shortLabel: 'PS5 Pro',
    category: 'Гейминг',
    url: '/prizes/ps5-pro.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/ps5-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(56, 189, 248, 0.38)',
  },
  {
    id: 'switch-2',
    label: 'Nintendo Switch 2',
    shortLabel: 'Switch 2',
    category: 'Гейминг',
    url: '/prizes/nintendo-switch-2.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/switch2-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(251, 113, 133, 0.36)',
  },
  {
    id: 'dyson',
    label: 'Dyson Airwrap',
    shortLabel: 'Dyson',
    category: 'Бьюти',
    url: '/prizes/dyson-airwrap.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/dyson-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(232, 196, 162, 0.38)',
  },
  {
    id: 'watch-ultra',
    label: 'Watch Ultra 3',
    shortLabel: 'Watch Ultra 3',
    category: 'Техника',
    url: '/prizes/watch-ultra-3.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/watch-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(249, 115, 22, 0.35)',
  },
  {
    id: 'gaming-pc',
    label: 'Игровой ПК RTX 5090',
    shortLabel: 'ПК RTX 5090',
    category: 'Гейминг',
    url: '/prizes/gaming-pc-rtx.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/gaming-pc-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(139, 92, 246, 0.4)',
  },
  {
    id: 'macbook',
    label: 'MacBook Air M4',
    shortLabel: 'MacBook Air',
    category: 'Техника',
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
    category: 'Техника',
    url: '/prizes/airpods-max.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/airpods-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(139, 92, 246, 0.36)',
  },
  {
    id: 'tg-premium',
    label: 'Telegram Premium',
    shortLabel: 'TG Premium',
    category: 'Подарки',
    url: '/prizes/tg-premium.jpg',
    bgLayer: STUDIO_BG,
    heroLayer: '/prizes/parallax/tg-premium-hero.png',
    fgLayer: SPARKLES_FG,
    accentGlow: 'rgba(168, 85, 247, 0.38)',
  },
  {
    id: 'crystal',
    label: 'Новогодний сюрприз',
    shortLabel: 'Сюрприз',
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
