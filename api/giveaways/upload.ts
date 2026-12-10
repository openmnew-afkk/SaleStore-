import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomBytes } from 'node:crypto';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import {
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from '../_lib/telegramAuth.js';

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB

interface UploadBody {
  initData?: unknown;
  imageBase64?: unknown;
  mimeType?: unknown;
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
  if (!botToken) {
    return res.status(500).json({ ok: false, error: 'Missing BOT_TOKEN' });
  }

  let body: UploadBody;
  try {
    body = parseJsonBody<UploadBody>(req);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  if (
    typeof body.imageBase64 !== 'string' ||
    typeof body.mimeType !== 'string' ||
    !ALLOWED_MIME_TO_EXT[body.mimeType]
  ) {
    return res.status(400).json({
      ok: false,
      error: 'Поддерживаются только изображения JPEG, PNG, WebP и GIF',
    });
  }

  const cleanBase64 = body.imageBase64.replace(/^data:[^;]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');

  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    return res.status(400).json({
      ok: false,
      error: 'Размер изображения должен быть от 1 байта до 4 МБ',
    });
  }

  let userId: string;
  const supabase = getSupabaseAdmin();

  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    const user = await upsertTelegramUser(supabase, verified.user);
    userId = user.id;
  } catch (err) {
    return res.status(401).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unauthorized',
    });
  }

  const ext = ALLOWED_MIME_TO_EXT[body.mimeType];
  const filePath = `covers/${userId}/${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('giveaways')
    .upload(filePath, buffer, {
      contentType: body.mimeType,
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    return res.status(500).json({
      ok: false,
      error: `Ошибка загрузки в Storage: ${uploadError.message}`,
    });
  }

  const { data: publicUrlData } = supabase.storage
    .from('giveaways')
    .getPublicUrl(filePath);

  return res.status(200).json({
    ok: true,
    path: filePath,
    publicUrl: publicUrlData.publicUrl,
  });
}
