import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import {
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from '../_lib/telegramAuth.js';
import {
  buildMiniAppStartLink,
  sendGiveawayChannelPost,
} from '../_lib/telegramBot.js';

interface PublishBody {
  initData?: unknown;
  giveawayId?: unknown;
  channelTarget?: unknown;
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

  let body: PublishBody;
  try {
    body = parseJsonBody<PublishBody>(req);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  if (typeof body.giveawayId !== 'string' || !body.giveawayId.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing giveawayId' });
  }

  const supabase = getSupabaseAdmin();
  let user;

  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    user = await upsertTelegramUser(supabase, verified.user);
  } catch (err) {
    return res.status(401).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unauthorized',
    });
  }

  const { data: giveaway, error: fetchError } = await supabase
    .from('giveaways')
    .select('*')
    .eq('id', body.giveawayId.trim())
    .single();

  if (fetchError || !giveaway) {
    return res.status(404).json({ ok: false, error: 'Розыгрыш не найден' });
  }

  if (giveaway.creator_id !== user.id && user.role !== 'admin') {
    return res.status(403).json({
      ok: false,
      error: 'Публиковать пост может только создатель розыгрыша',
    });
  }

  const channels = Array.isArray(giveaway.channels_json)
    ? (giveaway.channels_json as Array<{ chat_id?: string; username?: string }>)
    : [];

  const fallbackChannel =
    channels[0]?.chat_id || channels[0]?.username || '';
  const channelTarget =
    typeof body.channelTarget === 'string' && body.channelTarget.trim()
      ? body.channelTarget.trim()
      : fallbackChannel;

  if (!channelTarget) {
    return res.status(400).json({
      ok: false,
      error: 'Укажите @username или ID канала для публикации',
    });
  }

  try {
    const appUrl = buildMiniAppStartLink(`g_${giveaway.id as string}`);
    const rawImageUrl = (giveaway.image_url as string | null) ?? null;
    const hostHeader = req.headers.host;
    const baseOrigin = hostHeader
      ? `https://${hostHeader}`
      : process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '';
    const resolvedImageUrl =
      rawImageUrl && rawImageUrl.startsWith('/') && baseOrigin
        ? `${baseOrigin}${rawImageUrl}`
        : rawImageUrl;

    const sent = await sendGiveawayChannelPost(botToken, {
      chatId: channelTarget,
      title: giveaway.title as string,
      description: (giveaway.description as string) || '',
      imageUrl: resolvedImageUrl,
      winnersCount: Number(giveaway.winners_count) || 1,
      endsAt: giveaway.ends_at as string,
      appUrl,
      channels,
      allowReferrals: Boolean(giveaway.allow_referrals),
    });

    return res.status(200).json({
      ok: true,
      messageId: sent.messageId,
      channelTarget: sent.chatId,
      appUrl,
    });
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Не удалось отправить пост в канал',
    });
  }
}
