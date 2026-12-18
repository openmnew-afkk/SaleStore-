import WebApp from '@twa-dev/sdk';
import type { CloudStorageSource, PlayerUser } from '../types/game';

interface TgCloudStorageLike {
  getItem: (
    key: string,
    cb: (error: string | null, value?: string) => void
  ) => void;
  setItem: (
    key: string,
    value: string,
    cb: (error: string | null, stored?: boolean) => void
  ) => void;
  removeItem: (
    key: string,
    cb: (error: string | null, removed?: boolean) => void
  ) => void;
}

export function isTelegramEnvironment(): boolean {
  try {
    return Boolean(
      WebApp.initData || (WebApp.platform && WebApp.platform !== 'unknown')
    );
  } catch {
    return false;
  }
}

interface TgSafeAreaLike {
  safeAreaInset?: { top?: number; bottom?: number; left?: number; right?: number };
  contentSafeAreaInset?: { top?: number; bottom?: number; left?: number; right?: number };
  isFullscreen?: boolean;
  setBottomBarColor?: (color: string) => void;
  disableVerticalSwipes?: () => void;
  onEvent?: (event: string, cb: () => void) => void;
}

export function syncTelegramSafeAreas(): void {
  if (typeof document === 'undefined') return;
  try {
    const tg = getNativeTgWebApp() as unknown as TgSafeAreaLike;
    const safeTop = Number(tg.safeAreaInset?.top || 0);
    const contentTop = Number(tg.contentSafeAreaInset?.top || 0);
    const safeBottom = Number(tg.safeAreaInset?.bottom || 0);
    const contentBottom = Number(tg.contentSafeAreaInset?.bottom || 0);
    const rawTop = safeTop + contentTop;
    const rawBottom = safeBottom + contentBottom;

    const root = document.documentElement;
    if (rawTop > 0) {
      root.style.setProperty('--app-safe-top', `${Math.round(rawTop + 8)}px`);
    } else if (tg.isFullscreen) {
      root.style.setProperty('--app-safe-top', '96px');
    } else {
      root.style.setProperty('--app-safe-top', 'max(14px, env(safe-area-inset-top, 0px))');
    }

    if (rawBottom > 0) {
      root.style.setProperty('--app-safe-bottom', `${Math.round(Math.max(14, rawBottom))}px`);
    } else {
      root.style.setProperty(
        '--app-safe-bottom',
        'max(14px, env(safe-area-inset-bottom, 0px))'
      );
    }
  } catch {
    // Fallback to CSS defaults outside Telegram
  }
}

export function initTelegramGameApp(): void {
  try {
    WebApp.ready();
    WebApp.expand();
    const tgApp = getNativeTgWebApp() as unknown as TgSafeAreaLike;
    tgApp.disableVerticalSwipes?.();

    if (WebApp.isVersionAtLeast?.('6.1')) {
      WebApp.setHeaderColor('#090616');
      WebApp.setBackgroundColor('#090616');
      tgApp.setBottomBarColor?.('#090616');
    }

    syncTelegramSafeAreas();
    tgApp.onEvent?.('safeAreaChanged', syncTelegramSafeAreas);
    tgApp.onEvent?.('contentSafeAreaChanged', syncTelegramSafeAreas);
    tgApp.onEvent?.('fullscreenChanged', syncTelegramSafeAreas);
    tgApp.onEvent?.('viewportChanged', syncTelegramSafeAreas);
  } catch {
    // Running in desktop/browser preview outside Telegram
  }
}

export function getTelegramInitData(): string {
  try {
    return WebApp.initData || '';
  } catch {
    return '';
  }
}

export function getTelegramUnsafeUser(): Partial<PlayerUser> | null {
  try {
    const user = WebApp.initDataUnsafe?.user;
    if (!user) return null;
    const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ');
    return {
      telegram_id: user.id,
      username: user.username ?? null,
      first_name: fullName || user.first_name,
      photo_url: user.photo_url ?? null,
    };
  } catch {
    return null;
  }
}

function getNativeTgWebApp(): typeof WebApp {
  try {
    const winTg = (
      window as unknown as {
        Telegram?: { WebApp?: typeof WebApp };
      }
    ).Telegram?.WebApp;
    return winTg || WebApp;
  } catch {
    return WebApp;
  }
}

export function hapticImpact(
  style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'light',
  enabled = true
): void {
  if (!enabled) return;
  try {
    const tg = getNativeTgWebApp();
    if (tg.HapticFeedback && typeof tg.HapticFeedback.impactOccurred === 'function') {
      tg.HapticFeedback.impactOccurred(style);
    }
  } catch {
    // Ignore outside Telegram
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const ms = style === 'heavy' ? 28 : style === 'medium' ? 18 : 10;
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore vibrate unsupported
  }
}

export function hapticNotification(
  type: 'success' | 'warning' | 'error',
  enabled = true
): void {
  if (!enabled) return;
  try {
    const tg = getNativeTgWebApp();
    if (tg.HapticFeedback && typeof tg.HapticFeedback.notificationOccurred === 'function') {
      tg.HapticFeedback.notificationOccurred(type);
    }
  } catch {
    // Ignore outside Telegram
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const pattern =
        type === 'success' ? [15, 40, 22] : type === 'warning' ? [20, 30, 20] : [35, 35, 35];
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore
  }
}

export function hapticSelection(enabled = true): void {
  if (!enabled) return;
  try {
    const tg = getNativeTgWebApp();
    if (tg.HapticFeedback && typeof tg.HapticFeedback.selectionChanged === 'function') {
      tg.HapticFeedback.selectionChanged();
    }
  } catch {
    // Ignore outside Telegram
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(8);
    }
  } catch {
    // Ignore
  }
}

function getTgCloudStorage(): TgCloudStorageLike | null {
  try {
    const tg = WebApp as unknown as {
      CloudStorage?: TgCloudStorageLike;
    };
    if (
      tg.CloudStorage &&
      typeof tg.CloudStorage.getItem === 'function' &&
      typeof tg.CloudStorage.setItem === 'function'
    ) {
      return tg.CloudStorage;
    }
  } catch {
    // Fallback to browser localStorage
  }
  return null;
}

export async function tgCloudGetItem(key: string): Promise<{
  value: string | null;
  source: CloudStorageSource;
}> {
  const cloud = getTgCloudStorage();
  if (cloud && isTelegramEnvironment()) {
    try {
      const value = await new Promise<string | null>((resolve) => {
        cloud.getItem(key, (err, res) => {
          if (err || typeof res !== 'string' || !res.trim()) {
            resolve(null);
          } else {
            resolve(res);
          }
        });
      });
      return { value, source: 'telegram_cloud' };
    } catch {
      // Fallback below
    }
  }

  try {
    const localVal = window.localStorage.getItem(key);
    return { value: localVal, source: 'local_fallback' };
  } catch {
    return { value: null, source: 'local_fallback' };
  }
}

export async function tgCloudSetItem(
  key: string,
  value: string
): Promise<CloudStorageSource> {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore localStorage quota issues
  }

  const cloud = getTgCloudStorage();
  if (cloud && isTelegramEnvironment()) {
    try {
      await new Promise<void>((resolve) => {
        cloud.setItem(key, value, () => resolve());
      });
      return 'telegram_cloud';
    } catch {
      return 'local_fallback';
    }
  }

  return 'local_fallback';
}

export async function tgCloudRemoveItem(key: string): Promise<void> {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }

  const cloud = getTgCloudStorage();
  if (cloud && isTelegramEnvironment()) {
    try {
      await new Promise<void>((resolve) => {
        cloud.removeItem(key, () => resolve());
      });
    } catch {
      // Ignore
    }
  }
}

export async function openTelegramInvoice(
  invoiceUrl: string
): Promise<'paid' | 'cancelled' | 'failed' | 'unsupported'> {
  try {
    const tg = getNativeTgWebApp() as unknown as {
      openInvoice?: (
        url: string,
        cb?: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void
      ) => void;
    };
    if (!tg || typeof tg.openInvoice !== 'function') {
      return 'unsupported';
    }
    return await new Promise<'paid' | 'cancelled' | 'failed'>((resolve) => {
      tg.openInvoice!(invoiceUrl, (status) => {
        if (status === 'paid') resolve('paid');
        else if (status === 'failed') resolve('failed');
        else resolve('cancelled');
      });
    });
  } catch {
    return 'unsupported';
  }
}
