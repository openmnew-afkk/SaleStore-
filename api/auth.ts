import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureGameProfileAndRooms } from './_lib/gameProfile.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from './_lib/telegramAuth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const botToken = process.env.BOT_TOKEN;
  if (!botToken) {
    return res.status(500).json({
      ok: false,
      error: 'Server environment is missing BOT_TOKEN',
    });
  }

  let body: { initData?: unknown };
  try {
    body = parseJsonBody<{ initData?: unknown }>(req);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid request body';
    return res.status(400).json({ ok: false, error: message });
  }

  if (typeof body.initData !== 'string' || body.initData.trim().length === 0) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    const supabase = getSupabaseAdmin();
    const userRecord = await upsertTelegramUser(supabase, verified.user);
    const { profile, rooms, dbSchemaPending } =
      await ensureGameProfileAndRooms(supabase, userRecord);

    return res.status(200).json({
      ok: true,
      user: userRecord,
      profile,
      rooms,
      dbSchemaPending,
      authDate: verified.authDate,
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unauthorized';
    const isServerCfg = message.includes('SUPABASE_');
    return res.status(isServerCfg ? 500 : 401).json({
      ok: false,
      error: message,
    });
  }
}
