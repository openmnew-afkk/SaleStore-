import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

interface TelegramInitUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

interface VerifiedInitData {
  user: TelegramInitUser;
  authDate: number;
}

const MAX_AUTH_AGE_SECONDS = 86_400; // 24 hours
const MAX_CLOCK_SKEW_SECONDS = 300; // 5 minutes

function verifyTelegramInitData(initData: string, botToken: string): VerifiedInitData {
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

  if (computedBuf.length !== receivedBuf.length || !timingSafeEqual(computedBuf, receivedBuf)) {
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

  return { user: parsedUser, authDate };
}

function setCorsHeaders(res: VercelResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const botToken = process.env.BOT_TOKEN;
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!botToken || !supabaseUrl || !supabaseServiceKey) {
    return res.status(500).json({
      ok: false,
      error: 'Server environment is missing BOT_TOKEN or Supabase credentials',
    });
  }

  let body: unknown = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: 'Invalid JSON request body' });
    }
  }

  const initData =
    body && typeof body === 'object' && 'initData' in body
      ? (body as { initData?: unknown }).initData
      : undefined;

  if (typeof initData !== 'string' || initData.trim().length === 0) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  let verified: VerifiedInitData;
  try {
    verified = verifyTelegramInitData(initData, botToken);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unauthorized';
    return res.status(401).json({ ok: false, error: message });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  });

  const displayName = [verified.user.first_name, verified.user.last_name]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ');

  const { data: userRecord, error: upsertError } = await supabase
    .from('users')
    .upsert(
      {
        telegram_id: verified.user.id,
        username: verified.user.username ?? null,
        first_name: displayName || verified.user.first_name,
        photo_url: verified.user.photo_url ?? null,
      },
      { onConflict: 'telegram_id' }
    )
    .select('id, telegram_id, username, first_name, photo_url, role, created_at')
    .single();

  if (upsertError || !userRecord) {
    return res.status(500).json({
      ok: false,
      error: upsertError?.message ?? 'Failed to sync user profile in database',
    });
  }

  return res.status(200).json({
    ok: true,
    user: userRecord,
    authDate: verified.authDate,
  });
}
