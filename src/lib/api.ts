import { parseLocalDateTimeToIso } from './time';
import type {
  CheckoutResult,
  GiveawayDraft,
  JoinGiveawayResult,
  ParticipantsListResponse,
  PaymentProvider,
  ProductType,
  UserProfile,
  WheelSpinResult,
  WheelStatusResponse,
} from '../types';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const rawText = await response.text();
  let payload: (T & { ok?: boolean; error?: string }) | null = null;

  if (rawText) {
    try {
      payload = JSON.parse(rawText) as T & { ok?: boolean; error?: string };
    } catch {
      payload = null;
    }
  }

  if (!payload) {
    throw new Error(
      `Сервер временно недоступен (HTTP ${response.status}). Попробуйте ещё раз.`
    );
  }

  if (!response.ok || payload.ok === false) {
    throw new Error(payload.error || `Ошибка сервера (${response.status})`);
  }

  return payload;
}

export async function authenticateWithBackend(
  initData: string
): Promise<UserProfile | null> {
  if (!initData) return null;
  try {
    const res = await postJson<{ ok: boolean; user?: UserProfile }>('/api/auth', {
      initData,
    });
    return res.user ?? null;
  } catch {
    return null;
  }
}

export async function uploadCoverImageApi(
  initData: string,
  imageBase64: string,
  mimeType: string
): Promise<string> {
  const res = await postJson<{ ok: boolean; publicUrl: string }>(
    '/api/giveaways/upload',
    { initData, imageBase64, mimeType }
  );
  return res.publicUrl;
}

export async function createGiveawayApi(
  initData: string,
  draft: GiveawayDraft
): Promise<{ giveawayId: string; shareUrl: string }> {
  const res = await postJson<{
    ok: boolean;
    giveaway: { id: string };
    shareUrl: string;
  }>('/api/giveaways/create', {
    initData,
    title: draft.title,
    description: draft.description,
    image_url: draft.image_url,
    channels: draft.channels,
    ends_at:
      parseLocalDateTimeToIso(draft.ends_at) ??
      new Date(Date.now() + 72 * 3_600_000).toISOString(),
    winners_count: draft.winners_count,
    allow_referrals: draft.allow_referrals,
    is_pro_only: Boolean(draft.is_pro_only),
  });

  return {
    giveawayId: res.giveaway.id,
    shareUrl: res.shareUrl,
  };
}

export async function requestJoinChallengeApi(
  initData: string,
  giveawayId: string
): Promise<JoinGiveawayResult> {
  return postJson<JoinGiveawayResult>('/api/giveaways/join', {
    initData,
    giveawayId,
    action: 'challenge',
  });
}

export async function joinGiveawayApi(
  initData: string,
  giveawayId: string,
  referrerTelegramId?: number | null,
  challengeToken?: string,
  challengeAnswer?: string
): Promise<JoinGiveawayResult> {
  return postJson<JoinGiveawayResult>('/api/giveaways/join', {
    initData,
    giveawayId,
    action: 'join',
    referrerTelegramId: referrerTelegramId ?? null,
    challengeToken: challengeToken ?? undefined,
    challengeAnswer: challengeAnswer ?? undefined,
  });
}

export async function publishGiveawayPostApi(
  initData: string,
  giveawayId: string,
  channelTarget: string
): Promise<{ messageId: number; channelTarget: string }> {
  return postJson<{
    ok: boolean;
    messageId: number;
    channelTarget: string;
  }>('/api/giveaways/publish', {
    initData,
    giveawayId,
    channelTarget,
  });
}

export async function manageGiveawayApi(
  initData: string,
  giveawayId: string,
  action: 'extend' | 'finish' | 'reroll' | 'delete',
  hours?: number
): Promise<{ ok: boolean }> {
  return postJson<{ ok: boolean }>('/api/giveaways/manage', {
    initData,
    giveawayId,
    action,
    hours,
  });
}

export async function fetchGiveawayParticipantsApi(
  initData: string,
  giveawayId: string
): Promise<ParticipantsListResponse> {
  return postJson<ParticipantsListResponse>('/api/giveaways/manage', {
    initData,
    giveawayId,
    action: 'participants',
  });
}

export async function fetchWheelStatusApi(
  initData: string
): Promise<WheelStatusResponse> {
  return postJson<WheelStatusResponse>('/api/wheel/spin', {
    initData,
    action: 'status',
  });
}

export async function spinWheelApi(
  initData: string,
  giveawayId?: string | null
): Promise<WheelSpinResult> {
  return postJson<WheelSpinResult>('/api/wheel/spin', {
    initData,
    action: 'spin',
    giveawayId: giveawayId ?? null,
  });
}

export async function createCheckoutApi(
  initData: string,
  provider: PaymentProvider,
  productType: ProductType,
  targetGiveawayId?: string | null
): Promise<CheckoutResult> {
  return postJson<CheckoutResult>('/api/payments/checkout', {
    initData,
    provider,
    productType,
    targetGiveawayId: targetGiveawayId ?? null,
  });
}
