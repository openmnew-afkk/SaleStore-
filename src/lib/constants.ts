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

export const PRESET_COVERS: Array<{ label: string; url: string }> = [
  { label: 'Новогодний кристалл', url: '/prizes/festive-crystal-gift.jpg' },
  { label: 'iPhone 16 Pro', url: '/prizes/iphone-16-pro.svg' },
  { label: 'MacBook Air', url: '/prizes/macbook-air.svg' },
  { label: 'AirPods Max', url: '/prizes/airpods-max.svg' },
  { label: 'Telegram Premium', url: '/prizes/tg-premium.svg' },
  { label: 'PlayStation 5 Pro', url: '/prizes/ps5-pro.svg' },
  { label: 'Dyson Airwrap', url: '/prizes/dyson-airwrap.svg' },
];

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
