import WebApp from '@twa-dev/sdk';
import type { ResolvedTheme, UserProfile } from '../types';

export function isTelegramEnvironment(): boolean {
  try {
    return Boolean(
      WebApp.initData || (WebApp.platform && WebApp.platform !== 'unknown')
    );
  } catch {
    return false;
  }
}

export function initTelegramApp(): void {
  try {
    WebApp.ready();
    WebApp.expand();
  } catch {
    // Running in a regular browser outside Telegram
  }
}

export function getTelegramColorScheme(): ResolvedTheme {
  try {
    if (WebApp.colorScheme === 'dark' || WebApp.colorScheme === 'light') {
      return WebApp.colorScheme;
    }
  } catch {
    // Fallback to browser preference
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export function subscribeTelegramThemeChange(
  callback: (scheme: ResolvedTheme) => void
): () => void {
  const handler = () => callback(getTelegramColorScheme());
  try {
    WebApp.onEvent('themeChanged', handler);
    return () => {
      try {
        WebApp.offEvent('themeChanged', handler);
      } catch {
        // Ignore cleanup errors outside Telegram
      }
    };
  } catch {
    return () => {};
  }
}

export function syncTelegramChromeColors(theme: ResolvedTheme): void {
  const bg = theme === 'dark' ? '#0B0F19' : '#F4F6FC';
  try {
    if (WebApp.isVersionAtLeast?.('6.1')) {
      WebApp.setHeaderColor(bg);
      WebApp.setBackgroundColor(bg);
    }
  } catch {
    // Ignore on unsupported clients or browser mode
  }
}

export function getTelegramInitData(): string {
  try {
    return WebApp.initData || '';
  } catch {
    return '';
  }
}

export function getTelegramUnsafeUser(): Partial<UserProfile> | null {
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
  style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'light'
): void {
  try {
    WebApp.HapticFeedback?.impactOccurred(style);
  } catch {
    // Ignore outside Telegram
  }
}

export function hapticNotification(type: 'success' | 'warning' | 'error'): void {
  try {
    WebApp.HapticFeedback?.notificationOccurred(type);
  } catch {
    // Ignore outside Telegram
  }
}

export function hapticSelection(): void {
  try {
    WebApp.HapticFeedback?.selectionChanged();
  } catch {
    // Ignore outside Telegram
  }
}

export function openTelegramLinkSafe(url: string): void {
  try {
    if (url.startsWith('https://t.me/') && isTelegramEnvironment()) {
      WebApp.openTelegramLink(url);
      return;
    }
    if (isTelegramEnvironment()) {
      WebApp.openLink(url);
      return;
    }
  } catch {
    // Fallback to browser window.open
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function shareTelegramReferral(referralUrl: string, text: string): void {
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(
    referralUrl
  )}&text=${encodeURIComponent(text)}`;
  openTelegramLinkSafe(shareUrl);
}

export function setupTelegramBackButton(
  visible: boolean,
  onBack: () => void
): () => void {
  if (!isTelegramEnvironment()) return () => {};

  try {
    if (visible) {
      WebApp.BackButton.show();
      WebApp.BackButton.onClick(onBack);
    } else {
      WebApp.BackButton.hide();
    }
    return () => {
      try {
        WebApp.BackButton.offClick(onBack);
        WebApp.BackButton.hide();
      } catch {
        // Ignore
      }
    };
  } catch {
    return () => {};
  }
}

export async function authenticateWithBackend(
  initData: string
): Promise<UserProfile | null> {
  if (!initData) return null;
  try {
    const response = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData }),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      ok?: boolean;
      user?: UserProfile;
    };
    return payload.ok && payload.user ? payload.user : null;
  } catch {
    return null;
  }
}
