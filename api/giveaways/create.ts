import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import {
  OWNER_ADMIN_TELEGRAM_ID,
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from '../_lib/telegramAuth.js';
import {
  buildChannelUrl,
  buildMiniAppStartLink,
  escapeHtml,
  extractChannelUsername,
  normalizeChatId,
  sendTelegramDirectMessage,
} from '../_lib/telegramBot.js';

interface ChannelInput {
  id?: unknown;
  title?: unknown;
  username?: unknown;
  chat_id?: unknown;
  url?: unknown;
}

interface CreateGiveawayBody {
  initData?: unknown;
  title?: unknown;
  description?: unknown;
  image_url?: unknown;
  channels?: unknown;
  ends_at?: unknown;
  winners_count?: unknown;
  allow_referrals?: unknown;
  is_pro_only?: unknown;
  is_featured?: unknown;
  use_parallax?: unknown;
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

  let body: CreateGiveawayBody;
  try {
    body = parseJsonBody<CreateGiveawayBody>(req);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (title.length < 2 || title.length > 120) {
    return res.status(400).json({
      ok: false,
      error: 'Название приза должно быть от 2 до 120 символов',
    });
  }

  const description =
    typeof body.description === 'string' ? body.description.trim().slice(0, 1000) : '';
  const imageUrl =
    typeof body.image_url === 'string' && body.image_url.trim()
      ? body.image_url.trim()
      : null;

  if (!Array.isArray(body.channels) || body.channels.length < 1 || body.channels.length > 5) {
    return res.status(400).json({
      ok: false,
      error: 'Добавьте от 1 до 5 каналов-спонсоров',
    });
  }

  const normalizedChannels = (body.channels as ChannelInput[])
    .map((ch, idx) => {
      const rawTarget =
        typeof ch.chat_id === 'string' && ch.chat_id.trim()
          ? ch.chat_id
          : typeof ch.username === 'string'
          ? ch.username
          : '';
      const chatId = normalizeChatId(rawTarget);
      if (!chatId) return null;

      const username = extractChannelUsername(chatId);
      const chTitle =
        typeof ch.title === 'string' && ch.title.trim()
          ? ch.title.trim().slice(0, 80)
          : username
          ? `@${username}`
          : chatId;

      return {
        id:
          typeof ch.id === 'string' && ch.id.trim()
            ? ch.id.trim()
            : `ch-${idx + 1}-${Date.now().toString(36)}`,
        title: chTitle,
        username: username || chatId,
        chat_id: chatId,
        url: buildChannelUrl(
          chatId,
          typeof ch.url === 'string' ? ch.url : undefined
        ),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (normalizedChannels.length === 0) {
    return res.status(400).json({
      ok: false,
      error: 'Укажите корректный @username или ID канала',
    });
  }

  const endsAtDate =
    typeof body.ends_at === 'string' ? new Date(body.ends_at) : null;
  if (
    !endsAtDate ||
    Number.isNaN(endsAtDate.getTime()) ||
    endsAtDate.getTime() <= Date.now()
  ) {
    return res.status(400).json({
      ok: false,
      error: 'Дата завершения должна быть в будущем',
    });
  }

  const winnersCount = Number(body.winners_count);
  if (!Number.isInteger(winnersCount) || winnersCount < 1 || winnersCount > 100) {
    return res.status(400).json({
      ok: false,
      error: 'Количество победителей должно быть от 1 до 100',
    });
  }

  const allowReferrals =
    typeof body.allow_referrals === 'boolean' ? body.allow_referrals : true;
  const isProOnly =
    typeof body.is_pro_only === 'boolean' ? body.is_pro_only : false;
  const isFeatured =
    typeof body.is_featured === 'boolean' ? body.is_featured : false;
  const useParallax =
    typeof body.use_parallax === 'boolean' ? body.use_parallax : true;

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

  if (user.role !== 'admin' && user.creator_credits <= 0) {
    return res.status(402).json({
      ok: false,
      code: 'NEED_CREDITS',
      error: 'Закончились доступные запуски — пополните пакет создателя',
    });
  }

  const nextCredits =
    user.role === 'admin'
      ? user.creator_credits
      : Math.max(0, user.creator_credits - 1);

  if (user.role === 'participant') {
    await supabase
      .from('users')
      .update({ role: 'creator', creator_credits: nextCredits })
      .eq('id', user.id);
  } else if (user.role !== 'admin') {
    await supabase
      .from('users')
      .update({ creator_credits: nextCredits })
      .eq('id', user.id);
  }

  const { data: created, error: insertError } = await supabase
    .from('giveaways')
    .insert({
      creator_id: user.id,
      title,
      description,
      image_url: imageUrl,
      channels_json: normalizedChannels,
      ends_at: endsAtDate.toISOString(),
      winners_count: winnersCount,
      allow_referrals: allowReferrals,
      is_pro_only: isProOnly,
      is_featured: isFeatured && user.role === 'admin',
      use_parallax: useParallax,
      tier: isProOnly ? 'pro' : 'standard',
      status: 'active',
    })
    .select('*')
    .single();

  if (insertError || !created) {
    return res.status(500).json({
      ok: false,
      error: insertError?.message ?? 'Не удалось сохранить розыгрыш',
    });
  }

  const shareUrl = buildMiniAppStartLink(`g_${created.id as string}`);

  if (user.telegram_id !== OWNER_ADMIN_TELEGRAM_ID) {
    const creatorLabel = user.username
      ? `@${escapeHtml(user.username)}`
      : `${escapeHtml(user.first_name)} (ID ${user.telegram_id})`;
    await sendTelegramDirectMessage(
      botToken,
      OWNER_ADMIN_TELEGRAM_ID,
      `🎁 <b>Новый розыгрыш в PRIZMA!</b>\n\n` +
        `🏆 Приз: <b>${escapeHtml(title)}</b>\n` +
        `👤 Создатель: ${creatorLabel}\n` +
        `📌 Каналов: <b>${normalizedChannels.length}</b> · Победителей: <b>${winnersCount}</b>`,
      {
        inline_keyboard: [[{ text: '👀 Открыть розыгрыш', url: shareUrl }]],
      }
    );
  }

  return res.status(200).json({
    ok: true,
    giveaway: created,
    shareUrl,
  });
}
