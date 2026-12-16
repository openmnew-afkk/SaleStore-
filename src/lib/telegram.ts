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

export function initTelegramGameApp(): void {
  try {
    WebApp.ready();
    WebApp.expand();
    const tgApp = WebApp as unknown as {
      disableVerticalSwipes?: () => void;
    };
    tgApp.disableVerticalSwipes?.();

    if (WebApp.isVersionAtLeast?.('6.1')) {
      WebApp.setHeaderColor('#0D0A1A');
      WebApp.setBackgroundColor('#0D0A1A');
    }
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

export function hapticImpact(
  style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'light',
  enabled = true
): void {
  if (!enabled) return;
  try {
    WebApp.HapticFeedback?.impactOccurred(style);
  } catch {
    // Ignore outside Telegram
  }
}

export function hapticNotification(
  type: 'success' | 'warning' | 'error',
  enabled = true
): void {
  if (!enabled) return;
  try {
    WebApp.HapticFeedback?.notificationOccurred(type);
  } catch {
    // Ignore outside Telegram
  }
}

export function hapticSelection(enabled = true): void {
  if (!enabled) return;
  try {
    WebApp.HapticFeedback?.selectionChanged();
  } catch {
    // Ignore outside Telegram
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
