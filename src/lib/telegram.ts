import WebApp from '@twa-dev/sdk';
import type { ResolvedTheme, StartAppPayload, UserProfile } from '../types';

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
    const tgApp = WebApp as unknown as {
      disableVerticalSwipes?: () => void;
    };
    tgApp.disableVerticalSwipes?.();
  } catch {
    // Running outside Telegram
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
        // Ignore cleanup errors
      }
    };
  } catch {
    return () => {};
  }
}

export function syncTelegramChromeColors(theme: ResolvedTheme): void {
  const bg = theme === 'dark' ? '#070B14' : '#F2F5FD';
  try {
    if (WebApp.isVersionAtLeast?.('6.1')) {
      WebApp.setHeaderColor(bg);
      WebApp.setBackgroundColor(bg);
    }
  } catch {
    // Ignore on unsupported clients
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

export function getStartParam(): string | null {
  try {
    const fromSdk = WebApp.initDataUnsafe?.start_param;
    if (fromSdk && fromSdk.trim()) {
      return fromSdk.trim();
    }
  } catch {
    // Ignore
  }

  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const fromQuery =
      params.get('startapp') || params.get('tgWebAppStartParam');
    if (fromQuery && fromQuery.trim()) {
      return fromQuery.trim();
    }
  }

  return null;
}

export function parseStartParam(raw: string | null): StartAppPayload | null {
  if (!raw) return null;
  const trimmed = raw.trim();

  const refMatch = /^g_(.+)_ref_(\d+)$/.exec(trimmed);
  if (refMatch) {
    const referrerId = Number(refMatch[2]);
    return {
      giveawayId: refMatch[1],
      referrerTelegramId: Number.isFinite(referrerId) ? referrerId : null,
    };
  }

  const giveawayMatch = /^g_(.+)$/.exec(trimmed);
  if (giveawayMatch) {
    return {
      giveawayId: giveawayMatch[1],
      referrerTelegramId: null,
    };
  }

  return null;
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
    // Fallback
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

export function openTelegramInvoice(
  invoiceUrl: string,
  onStatus: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void
): void {
  try {
    const tg = WebApp as unknown as {
      openInvoice?: (
        url: string,
        cb?: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void
      ) => void;
    };
    if (typeof tg.openInvoice === 'function') {
      tg.openInvoice(invoiceUrl, (status) => onStatus(status));
      return;
    }
  } catch {
    // Fallback
  }
  openTelegramLinkSafe(invoiceUrl);
}
