export interface ChannelCheckResult {
  subscribed: boolean;
  status?: string;
  error?: string;
}

export interface PublishPostInput {
  chatId: string;
  title: string;
  description: string;
  imageUrl: string | null;
  winnersCount: number;
  endsAt: string;
  appUrl: string;
  channels?: Array<{ title?: string; username?: string; chat_id?: string }>;
  allowReferrals?: boolean;
}

const VALID_MEMBER_STATUSES = new Set(['member', 'administrator', 'creator']);

export function normalizeChatId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^-?\d+$/.test(trimmed)) {
    return trimmed;
  }
  const withoutUrl = trimmed
    .replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '')
    .replace(/^@/, '')
    .split(/[/?#]/)[0];
  return withoutUrl ? `@${withoutUrl}` : '';
}

export function extractChannelUsername(raw: string): string | null {
  const normalized = normalizeChatId(raw);
  if (!normalized || /^-?\d+$/.test(normalized)) {
    return null;
  }
  return normalized.replace(/^@/, '');
}

export function buildChannelUrl(raw: string, fallbackUrl?: string): string {
  const username = extractChannelUsername(raw);
  if (username) {
    return `https://t.me/${username}`;
  }
  if (fallbackUrl && /^https?:\/\//i.test(fallbackUrl)) {
    return fallbackUrl;
  }
  return 'https://t.me/';
}

export function buildMiniAppStartLink(startParam: string): string {
  const botUsername = (
    process.env.BOT_USERNAME ||
    process.env.VITE_BOT_USERNAME ||
    'SpoonRadomiserbot'
  ).replace(/^@/, '');
  const shortName = (
    process.env.MINI_APP_SHORT_NAME ||
    process.env.VITE_MINI_APP_SHORT_NAME ||
    'app'
  ).replace(/^\/+|\/+$/g, '');

  return `https://t.me/${botUsername}/${shortName}?startapp=${encodeURIComponent(
    startParam
  )}`;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function checkChannelMembership(
  botToken: string,
  channelTarget: string,
  telegramUserId: number
): Promise<ChannelCheckResult> {
  const chatId = normalizeChatId(channelTarget);
  if (!chatId) {
    return { subscribed: false, error: 'Не указан адрес канала' };
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/getChatMember`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          user_id: telegramUserId,
        }),
      }
    );

    const payload = (await response.json()) as {
      ok: boolean;
      result?: { status?: string };
      description?: string;
    };

    if (!payload.ok || !payload.result) {
      return {
        subscribed: false,
        error:
          payload.description ||
          'Бот не может проверить подписку (проверьте права администратора)',
      };
    }

    const status = payload.result.status || 'left';
    return {
      subscribed: VALID_MEMBER_STATUSES.has(status),
      status,
    };
  } catch (err) {
    return {
      subscribed: false,
      error:
        err instanceof Error
          ? err.message
          : 'Ошибка соединения с Telegram Bot API',
    };
  }
}

export async function sendGiveawayChannelPost(
  botToken: string,
  input: PublishPostInput
): Promise<{ messageId: number; chatId: string }> {
  const chatId = normalizeChatId(input.chatId);
  if (!chatId) {
    throw new Error('Укажите @username или ID канала для публикации');
  }

  const endFormatted = new Date(input.endsAt).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Moscow',
  });

  const descriptionSnippet = input.description.trim()
    ? `\n\n${escapeHtml(input.description.trim().slice(0, 420))}`
    : '';

  const channelsList = (input.channels || [])
    .map((ch) => {
      const uname = ch.username ? `@${ch.username.replace(/^@/, '')}` : '';
      const label = ch.title?.trim() || uname || ch.chat_id || '';
      if (!label) return null;
      return uname && ch.title && ch.title.trim() !== uname
        ? `• ${escapeHtml(ch.title.trim())} (${escapeHtml(uname)})`
        : `• ${escapeHtml(label)}`;
    })
    .filter((line): line is string => Boolean(line));

  const conditionsBlock =
    channelsList.length > 0
      ? `\n\n📌 <b>Условия участия:</b>\n${channelsList.join('\n')}`
      : '';

  const referralBlock = input.allowReferrals
    ? `\n🎡 Приглашай друзей — каждый друг открывает вращение в Рулетке удачи (+1..+5 билетов)!`
    : '';

  const text =
    `✨ <b>РОЗЫГРЫШ: ${escapeHtml(input.title)}</b>` +
    descriptionSnippet +
    conditionsBlock +
    `\n\n🏆 Победителей: <b>${input.winnersCount}</b>` +
    `\n⏰ Итоги: <b>${escapeHtml(endFormatted)} МСК</b>` +
    `\n🛡 Автопроверка подписок и защита от ботов` +
    referralBlock +
    `\n\n<i>Проведено через PRIZMA — кристально честные розыгрыши</i>`;

  const shareText = `Участвуй в розыгрыше «${input.title}» на PRIZMA!`;
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(
    input.appUrl
  )}&text=${encodeURIComponent(shareText)}`;

  const replyMarkup = {
    inline_keyboard: [
      [{ text: '🎁 Участвовать в розыгрыше', url: input.appUrl }],
      [{ text: '👥 Поделиться с другом (+1 спин)', url: shareUrl }],
    ],
  };

  const hasRemotePhoto = Boolean(
    input.imageUrl &&
      /^https?:\/\//i.test(input.imageUrl) &&
      !/\.svg(\?|$)/i.test(input.imageUrl)
  );

  const method = hasRemotePhoto ? 'sendPhoto' : 'sendMessage';
  const body = hasRemotePhoto
    ? {
        chat_id: chatId,
        photo: input.imageUrl,
        caption: text,
        parse_mode: 'HTML',
        reply_markup: replyMarkup,
      }
    : {
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: false,
        reply_markup: replyMarkup,
      };

  const response = await fetch(
    `https://api.telegram.org/bot${botToken}/${method}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

  const payload = (await response.json()) as {
    ok: boolean;
    result?: { message_id: number };
    description?: string;
  };

  if (!payload.ok || !payload.result) {
    throw new Error(
      payload.description ||
        'Telegram отклонил публикацию. Убедитесь, что бот добавлен в администраторы канала.'
    );
  }

  return {
    messageId: payload.result.message_id,
    chatId,
  };
}

export async function sendTelegramDirectMessage(
  botToken: string,
  chatId: number | string,
  htmlText: string,
  replyMarkup?: Record<string, unknown>
): Promise<{ ok: boolean; error?: string; messageId?: number }> {
  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: htmlText,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
          ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
        }),
      }
    );

    const payload = (await response.json()) as {
      ok: boolean;
      result?: { message_id: number };
      description?: string;
    };

    if (!payload.ok) {
      return {
        ok: false,
        error: payload.description || 'Не удалось отправить сообщение в Telegram',
      };
    }

    return {
      ok: true,
      messageId: payload.result?.message_id,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Ошибка соединения с Telegram Bot API',
    };
  }
}

export interface TelegramWebhookSummary {
  ok: boolean;
  url: string;
  pendingUpdateCount: number;
  lastErrorMessage: string | null;
  allowedUpdates: string[];
}

export async function getTelegramWebhookInfo(
  botToken: string
): Promise<TelegramWebhookSummary> {
  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/getWebhookInfo`,
      { method: 'GET' }
    );
    const payload = (await response.json()) as {
      ok: boolean;
      result?: {
        url?: string;
        pending_update_count?: number;
        last_error_message?: string;
        allowed_updates?: string[];
      };
      description?: string;
    };

    if (!payload.ok || !payload.result) {
      return {
        ok: false,
        url: '',
        pendingUpdateCount: 0,
        lastErrorMessage: payload.description || 'Не удалось получить webhook info',
        allowedUpdates: [],
      };
    }

    return {
      ok: true,
      url: payload.result.url || '',
      pendingUpdateCount: Number(payload.result.pending_update_count) || 0,
      lastErrorMessage: payload.result.last_error_message || null,
      allowedUpdates: Array.isArray(payload.result.allowed_updates)
        ? payload.result.allowed_updates
        : [],
    };
  } catch (err) {
    return {
      ok: false,
      url: '',
      pendingUpdateCount: 0,
      lastErrorMessage:
        err instanceof Error ? err.message : 'Ошибка запроса getWebhookInfo',
      allowedUpdates: [],
    };
  }
}

export async function ensureTelegramPaymentWebhook(
  botToken: string,
  webhookUrl: string,
  force = false
): Promise<{
  ok: boolean;
  url: string;
  alreadyConfigured: boolean;
  error?: string;
}> {
  const current = await getTelegramWebhookInfo(botToken);
  const hasPreCheckout =
    current.allowedUpdates.length === 0 ||
    current.allowedUpdates.includes('pre_checkout_query');

  if (!force && current.ok && current.url === webhookUrl && hasPreCheckout) {
    return {
      ok: true,
      url: webhookUrl,
      alreadyConfigured: true,
    };
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/setWebhook`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: webhookUrl,
          allowed_updates: ['message', 'pre_checkout_query'],
          drop_pending_updates: false,
        }),
      }
    );

    const payload = (await response.json()) as {
      ok: boolean;
      description?: string;
    };

    if (!payload.ok) {
      return {
        ok: false,
        url: current.url,
        alreadyConfigured: false,
        error: payload.description || 'Telegram отклонил setWebhook',
      };
    }

    return {
      ok: true,
      url: webhookUrl,
      alreadyConfigured: false,
    };
  } catch (err) {
    return {
      ok: false,
      url: current.url,
      alreadyConfigured: false,
      error: err instanceof Error ? err.message : 'Ошибка вызова setWebhook',
    };
  }
}
