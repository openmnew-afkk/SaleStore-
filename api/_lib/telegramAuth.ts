import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface TelegramInitUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  is_bot?: boolean;
  is_premium?: boolean;
}

export interface VerifiedInitData {
  user: TelegramInitUser;
  authDate: number;
}

export interface DbUserRecord {
  id: string;
  telegram_id: number;
  username: string | null;
  first_name: string;
  photo_url: string | null;
  role: 'participant' | 'creator' | 'admin';
  bonus_tickets: number;
  is_pro: boolean;
  pro_until: string | null;
  creator_credits: number;
  created_at: string;
}

export const OWNER_ADMIN_TELEGRAM_ID = Number(
  process.env.ADMIN_TELEGRAM_ID || 423064560
);
export const OWNER_ADMIN_USERNAME = 'mikysauce';

export function isOwnerAdminUser(tgUser: {
  id?: number;
  username?: string | null;
}): boolean {
  return (
    tgUser.id === OWNER_ADMIN_TELEGRAM_ID ||
    (typeof tgUser.username === 'string' &&
      tgUser.username.toLowerCase() === OWNER_ADMIN_USERNAME)
  );
}

const MAX_AUTH_AGE_SECONDS = 86_400; // 24 hours
const MAX_CLOCK_SKEW_SECONDS = 300; // 5 minutes

export function setCorsHeaders(res: VercelResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export function parseJsonBody<T>(req: VercelRequest): T {
  let body: unknown = req.body;
  if (typeof body === 'string') {
    body = JSON.parse(body);
  }
  if (!body || typeof body !== 'object') {
    throw new Error('Invalid JSON request body');
  }
  return body as T;
}

export function verifyTelegramInitData(
  initData: string,
  botToken: string
): VerifiedInitData {
  const params = new URLSearchParams(initData);
  const receivedHash = params.get('hash');

  if (!receivedHash || !/^[0-9a-f]{64}$/i.test(receivedHash)) {
    throw new Error('Missing or malformed Telegram signature hash');
  }

  params.delete('hash');

  const dataCheckString = Array.from(params.entries())
    .sort(([keyA], [keyB]) => (keyA < keyB ? -1 : keyA > keyB ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const computedHash = createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  const computedBuf = Buffer.from(computedHash, 'hex');
  const receivedBuf = Buffer.from(receivedHash.toLowerCase(), 'hex');

  if (
    computedBuf.length !== receivedBuf.length ||
    !timingSafeEqual(computedBuf, receivedBuf)
  ) {
    throw new Error('Invalid Telegram initData signature');
  }

  const authDateRaw = params.get('auth_date');
  const authDate = authDateRaw ? Number(authDateRaw) : NaN;
  const nowSeconds = Math.floor(Date.now() / 1000);

  if (
    !Number.isFinite(authDate) ||
    nowSeconds - authDate > MAX_AUTH_AGE_SECONDS ||
    authDate > nowSeconds + MAX_CLOCK_SKEW_SECONDS
  ) {
    throw new Error('Telegram initData has expired');
  }

  const userRaw = params.get('user');
  if (!userRaw) {
    throw new Error('Missing user payload in Telegram initData');
  }

  let parsedUser: TelegramInitUser;
  try {
    parsedUser = JSON.parse(userRaw) as TelegramInitUser;
  } catch {
    throw new Error('Malformed user JSON in Telegram initData');
  }

  if (
    typeof parsedUser.id !== 'number' ||
    !Number.isFinite(parsedUser.id) ||
    typeof parsedUser.first_name !== 'string' ||
    parsedUser.first_name.trim().length === 0
  ) {
    throw new Error('Invalid Telegram user fields');
  }

  if (parsedUser.is_bot === true) {
    throw new Error('Боты не могут участвовать в розыгрышах');
  }

  return { user: parsedUser, authDate };
}

export async function upsertTelegramUser(
  supabase: SupabaseClient,
  tgUser: TelegramInitUser
): Promise<DbUserRecord> {
  const displayName = [tgUser.first_name, tgUser.last_name]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ');

  const isOwner = isOwnerAdminUser(tgUser);
  const upsertPayload: Record<string, unknown> = {
    telegram_id: tgUser.id,
    username: tgUser.username ?? null,
    first_name: displayName || tgUser.first_name,
    photo_url: tgUser.photo_url ?? null,
  };

  if (isOwner) {
    upsertPayload.role = 'admin';
    upsertPayload.is_pro = true;
    upsertPayload.pro_until = null;
  }

  const { data, error } = await supabase
    .from('users')
    .upsert(upsertPayload, { onConflict: 'telegram_id' })
    .select(
      'id, telegram_id, username, first_name, photo_url, role, bonus_tickets, is_pro, pro_until, creator_credits, created_at'
    )
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to sync user profile in database');
  }

  const record = data as DbUserRecord;
  if (isOwner && (Number(record.creator_credits) || 0) < 999) {
    const { data: upgraded } = await supabase
      .from('users')
      .update({ creator_credits: 999 })
      .eq('id', record.id)
      .select(
        'id, telegram_id, username, first_name, photo_url, role, bonus_tickets, is_pro, pro_until, creator_credits, created_at'
      )
      .single();
    if (upgraded) {
      return upgraded as DbUserRecord;
    }
  }

  return record;
}
