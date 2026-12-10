import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import type { TelegramInitUser } from './telegramAuth.js';

export interface ChallengeIconItem {
  id: string;
  emoji: string;
  label: string;
}

export const HUMAN_CHALLENGE_ICONS: ChallengeIconItem[] = [
  { id: 'crystal', emoji: '💎', label: 'Кристалл' },
  { id: 'gift', emoji: '🎁', label: 'Подарок' },
  { id: 'star', emoji: '⭐', label: 'Звезда' },
  { id: 'snowflake', emoji: '❄️', label: 'Снежинка' },
  { id: 'crown', emoji: '👑', label: 'Корона' },
  { id: 'target', emoji: '🎯', label: 'Цель' },
];

export interface HumanChallengeResponse {
  targetId: string;
  targetEmoji: string;
  targetLabel: string;
  options: ChallengeIconItem[];
  challengeToken: string;
  minHoldMs: number;
}

interface ChallengeTokenPayload {
  u: number;
  g: string;
  t: string;
  iat: number;
  n: string;
}

const MIN_HUMAN_HOLD_MS = 500;
const MAX_CHALLENGE_AGE_MS = 180_000;

function signChallengePayload(encodedPayload: string, secret: string): string {
  return createHmac('sha256', `${secret}:antibot`)
    .update(encodedPayload)
    .digest('base64url');
}

function shuffleWithCrypto<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function createHumanChallenge(
  telegramId: number,
  giveawayId: string,
  secret: string
): HumanChallengeResponse {
  const pool = shuffleWithCrypto(HUMAN_CHALLENGE_ICONS);
  const chosen = pool.slice(0, 4);
  const target = chosen[randomInt(chosen.length)];
  const options = shuffleWithCrypto(chosen);

  const payload: ChallengeTokenPayload = {
    u: telegramId,
    g: giveawayId,
    t: target.id,
    iat: Date.now(),
    n: randomBytes(6).toString('hex'),
  };

  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signChallengePayload(encoded, secret);

  return {
    targetId: target.id,
    targetEmoji: target.emoji,
    targetLabel: target.label,
    options,
    challengeToken: `${encoded}.${sig}`,
    minHoldMs: 650,
  };
}

export function verifyHumanChallenge(
  token: string,
  answerId: string,
  telegramId: number,
  giveawayId: string,
  secret: string
): { ok: true } | { ok: false; code: 'TOO_FAST' | 'EXPIRED' | 'WRONG_ANSWER' | 'INVALID_TOKEN'; error: string } {
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, code: 'INVALID_TOKEN', error: 'Некорректный токен проверки' };
  }

  const [encoded, providedSig] = parts;
  const expectedSig = signChallengePayload(encoded, secret);

  const aBuf = Buffer.from(expectedSig, 'utf8');
  const bBuf = Buffer.from(providedSig, 'utf8');
  if (aBuf.length !== bBuf.length || !timingSafeEqual(aBuf, bBuf)) {
    return { ok: false, code: 'INVALID_TOKEN', error: 'Подпись проверки недействительна' };
  }

  let payload: ChallengeTokenPayload;
  try {
    payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as ChallengeTokenPayload;
  } catch {
    return { ok: false, code: 'INVALID_TOKEN', error: 'Повреждённые данные проверки' };
  }

  if (payload.u !== telegramId || payload.g !== giveawayId) {
    return { ok: false, code: 'INVALID_TOKEN', error: 'Токен проверки не соответствует участнику' };
  }

  const elapsed = Date.now() - payload.iat;
  if (elapsed < MIN_HUMAN_HOLD_MS) {
    return {
      ok: false,
      code: 'TOO_FAST',
      error: 'Слишком быстрый ответ (похоже на скрипт). Попробуйте чуть спокойнее.',
    };
  }

  if (elapsed > MAX_CHALLENGE_AGE_MS) {
    return {
      ok: false,
      code: 'EXPIRED',
      error: 'Время проверки истекло — обновите задание и попробуйте снова.',
    };
  }

  if (answerId.trim() !== payload.t) {
    return {
      ok: false,
      code: 'WRONG_ANSWER',
      error: 'Выбран неверный символ. Пройдите проверку ещё раз.',
    };
  }

  return { ok: true };
}

export function computeUserTrustScore(tgUser: TelegramInitUser): number {
  let score = 65;
  if (tgUser.username && tgUser.username.trim().length > 0) score += 15;
  if (tgUser.photo_url && tgUser.photo_url.trim().length > 0) score += 10;
  if (tgUser.is_premium) score += 10;
  return Math.max(0, Math.min(100, score));
}
