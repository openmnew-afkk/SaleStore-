import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  OWNER_ADMIN_TELEGRAM_ID,
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from './_lib/telegramAuth.js';
import {
  buildMiniAppStartLink,
  ensureTelegramPaymentWebhook,
  escapeHtml,
  getTelegramWebhookInfo,
  sendTelegramDirectMessage,
} from './_lib/telegramBot.js';

type AdminAction =
  | 'support_send'
  | 'overview'
  | 'setup_webhook'
  | 'test_notification'
  | 'toggle_featured'
  | 'set_user_pro'
  | 'add_user_credits'
  | 'support_reply'
  | 'support_close';

type SupportCategory = 'question' | 'payment' | 'partnership' | 'bug' | 'idea';

const SUPPORT_CATEGORY_LABELS: Record<SupportCategory, string> = {
  question: 'Вопрос',
  payment: 'Оплата и Stars',
  partnership: 'Блогерам / Реклама',
  bug: 'Ошибка',
  idea: 'Предложение',
};

const VALID_CATEGORIES = new Set<string>(Object.keys(SUPPORT_CATEGORY_LABELS));

interface AdminRequestBody {
  initData?: unknown;
  action?: unknown;
  category?: unknown;
  message?: unknown;
  giveawayId?: unknown;
  isFeatured?: unknown;
  userId?: unknown;
  mode?: unknown;
  deltaCredits?: unknown;
  deltaTickets?: unknown;
  messageId?: unknown;
  replyText?: unknown;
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

  let body: AdminRequestBody;
  try {
    body = parseJsonBody<AdminRequestBody>(req);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  const action = typeof body.action === 'string' ? (body.action as AdminAction) : null;
  if (!action) {
    return res.status(400).json({ ok: false, error: 'Missing action' });
  }

  const supabase = getSupabaseAdmin();
  let dbUser;
  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    dbUser = await upsertTelegramUser(supabase, verified.user);
  } catch (err) {
    return res.status(401).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unauthorized',
    });
  }

  // ---------------------------------------------------------------------------
  // 1. Public authenticated action: send support message to @MikySauce
  // ---------------------------------------------------------------------------
  if (action === 'support_send') {
    const rawMsg = typeof body.message === 'string' ? body.message.trim() : '';
    if (rawMsg.length < 3 || rawMsg.length > 1000) {
      return res.status(400).json({
        ok: false,
        error: 'Сообщение должно содержать от 3 до 1000 символов',
      });
    }

    const category: SupportCategory =
      typeof body.category === 'string' && VALID_CATEGORIES.has(body.category)
        ? (body.category as SupportCategory)
        : 'question';

    // Rate-limit: 1 message per 30 seconds per user
    const { data: recent } = await supabase
      .from('support_messages')
      .select('created_at')
      .eq('telegram_id', dbUser.telegram_id)
      .order('created_at', { ascending: false })
      .limit(1);

    if (recent && recent[0]?.created_at) {
      const elapsedMs = Date.now() - new Date(recent[0].created_at as string).getTime();
      if (elapsedMs < 30_000) {
        const waitSec = Math.ceil((30_000 - elapsedMs) / 1000);
        return res.status(429).json({
          ok: false,
          error: `Подождите ${waitSec} сек. перед следующим сообщением`,
        });
      }
    }

    const { data: inserted, error: insertError } = await supabase
      .from('support_messages')
      .insert({
        user_id: dbUser.id,
        telegram_id: dbUser.telegram_id,
        username: dbUser.username,
        first_name: dbUser.first_name,
        category,
        message: rawMsg,
        status: 'open',
      })
      .select('id, created_at')
      .single();

    if (insertError || !inserted) {
      return res.status(500).json({
        ok: false,
        error: insertError?.message || 'Не удалось сохранить обращение',
      });
    }

    const senderTag = dbUser.username
      ? `@${escapeHtml(dbUser.username)}`
      : `ID ${dbUser.telegram_id}`;
    const catLabel = SUPPORT_CATEGORY_LABELS[category];
    const buttons: Array<Array<{ text: string; url: string }>> = [];

    if (dbUser.username) {
      buttons.push([
        {
          text: `💬 Написать @${dbUser.username}`,
          url: `https://t.me/${dbUser.username}`,
        },
      ]);
    }
    buttons.push([
      {
        text: '👑 Открыть админ-панель PRIZMA',
        url: buildMiniAppStartLink('admin'),
      },
    ]);

    const tgResult = await sendTelegramDirectMessage(
      botToken,
      OWNER_ADMIN_TELEGRAM_ID,
      `📩 <b>Новое обращение в PRIZMA!</b>\n\n` +
        `🏷 Тема: <b>${escapeHtml(catLabel)}</b>\n` +
        `👤 От: <b>${escapeHtml(dbUser.first_name)}</b> (${senderTag} · <code>${dbUser.telegram_id}</code>)\n\n` +
        `💬 ${escapeHtml(rawMsg)}`,
      { inline_keyboard: buttons }
    );

    return res.status(200).json({
      ok: true,
      messageId: inserted.id,
      adminNotified: tgResult.ok,
    });
  }

  // ---------------------------------------------------------------------------
  // Admin Guard for all remaining actions
  // ---------------------------------------------------------------------------
  if (dbUser.role !== 'admin') {
    return res.status(403).json({
      ok: false,
      error: 'Доступ разрешён только администратору PRIZMA',
    });
  }

  const hostHeader = req.headers.host;
  const webhookUrl = hostHeader
    ? `https://${hostHeader}/api/payments/webhook`
    : 'https://salestore-giveaways.vercel.app/api/payments/webhook';

  // ---------------------------------------------------------------------------
  // 2. Admin Overview
  // ---------------------------------------------------------------------------
  if (action === 'overview') {
    const [
      usersCountRes,
      proUsersCountRes,
      giveawaysCountRes,
      activeGiveawaysCountRes,
      entriesCountRes,
      openSupportCountRes,
      usersRes,
      giveawaysRes,
      entriesRes,
      paymentsRes,
      paidTotalsRes,
      supportRes,
      webhookInfo,
    ] = await Promise.all([
      supabase.from('users').select('id', { count: 'exact', head: true }),
      supabase
        .from('users')
        .select('id', { count: 'exact', head: true })
        .eq('is_pro', true),
      supabase.from('giveaways').select('id', { count: 'exact', head: true }),
      supabase
        .from('giveaways')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'active'),
      supabase.from('entries').select('id', { count: 'exact', head: true }),
      supabase
        .from('support_messages')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'open'),
      supabase
        .from('users')
        .select(
          'id, telegram_id, username, first_name, photo_url, role, bonus_tickets, is_pro, pro_until, creator_credits, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(60),
      supabase
        .from('giveaways')
        .select(
          `id, creator_id, title, status, ends_at, winners_count, is_featured, is_pro_only, use_parallax, created_at,
           creator:users!giveaways_creator_id_fkey(id, telegram_id, first_name, username)`
        )
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('entries').select('giveaway_id'),
      supabase
        .from('payments')
        .select(
          `id, user_id, provider, product_type, amount, currency, status, created_at, paid_at,
           buyer:users!payments_user_id_fkey(first_name, username, telegram_id)`
        )
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('payments')
        .select('amount, currency')
        .eq('status', 'paid'),
      supabase
        .from('support_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40),
      getTelegramWebhookInfo(botToken),
    ]);

    const entriesCountByGiveaway = new Map<string, number>();
    for (const row of (entriesRes.data || []) as Array<{ giveaway_id: string }>) {
      entriesCountByGiveaway.set(
        row.giveaway_id,
        (entriesCountByGiveaway.get(row.giveaway_id) || 0) + 1
      );
    }

    let totalStarsRevenue = 0;
    let totalRubRevenue = 0;
    for (const p of (paidTotalsRes.data || []) as Array<{
      amount: number;
      currency: string;
    }>) {
      if (p.currency === 'XTR') totalStarsRevenue += Number(p.amount) || 0;
      else if (p.currency === 'RUB') totalRubRevenue += Number(p.amount) || 0;
    }

    const mappedGiveaways = ((giveawaysRes.data || []) as Array<Record<string, unknown>>).map(
      (g) => {
        const rawCreator = Array.isArray(g.creator) ? g.creator[0] : g.creator;
        const creator = (rawCreator || {}) as Record<string, unknown>;
        return {
          id: String(g.id),
          title: String(g.title || ''),
          status: String(g.status || 'active'),
          endsAt: String(g.ends_at || ''),
          winnersCount: Number(g.winners_count) || 1,
          isFeatured: Boolean(g.is_featured),
          isProOnly: Boolean(g.is_pro_only),
          useParallax: g.use_parallax !== false,
          participantsCount: entriesCountByGiveaway.get(String(g.id)) || 0,
          creatorName: String(creator.first_name || 'Организатор'),
          creatorUsername: creator.username ? String(creator.username) : null,
          createdAt: String(g.created_at || ''),
        };
      }
    );

    const mappedPayments = ((paymentsRes.data || []) as Array<Record<string, unknown>>).map(
      (p) => {
        const rawBuyer = Array.isArray(p.buyer) ? p.buyer[0] : p.buyer;
        const buyer = (rawBuyer || {}) as Record<string, unknown>;
        return {
          id: String(p.id),
          provider: String(p.provider || 'telegram_stars'),
          productType: String(p.product_type || ''),
          amount: Number(p.amount) || 0,
          currency: String(p.currency || 'XTR'),
          status: String(p.status || 'pending'),
          buyerName: String(buyer.first_name || 'Пользователь'),
          buyerUsername: buyer.username ? String(buyer.username) : null,
          buyerTelegramId: buyer.telegram_id ? Number(buyer.telegram_id) : null,
          createdAt: String(p.created_at || ''),
          paidAt: p.paid_at ? String(p.paid_at) : null,
        };
      }
    );

    return res.status(200).json({
      ok: true,
      stats: {
        totalUsers: usersCountRes.count ?? 0,
        proUsers: proUsersCountRes.count ?? 0,
        totalGiveaways: giveawaysCountRes.count ?? 0,
        activeGiveaways: activeGiveawaysCountRes.count ?? 0,
        totalEntries: entriesCountRes.count ?? 0,
        openSupport: openSupportCountRes.count ?? 0,
        totalStarsRevenue,
        totalRubRevenue,
      },
      webhook: webhookInfo,
      expectedWebhookUrl: webhookUrl,
      users: usersRes.data || [],
      giveaways: mappedGiveaways,
      payments: mappedPayments,
      supportMessages: supportRes.data || [],
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Setup Telegram Webhook
  // ---------------------------------------------------------------------------
  if (action === 'setup_webhook') {
    const setupRes = await ensureTelegramPaymentWebhook(
      botToken,
      webhookUrl,
      true
    );
    const info = await getTelegramWebhookInfo(botToken);
    if (!setupRes.ok) {
      return res.status(502).json({
        ok: false,
        error: setupRes.error || 'Не удалось подключить Webhook',
        webhook: info,
      });
    }
    return res.status(200).json({
      ok: true,
      webhook: info,
      expectedWebhookUrl: webhookUrl,
    });
  }

  // ---------------------------------------------------------------------------
  // 4. Test Admin Notification
  // ---------------------------------------------------------------------------
  if (action === 'test_notification') {
    const tgRes = await sendTelegramDirectMessage(
      botToken,
      OWNER_ADMIN_TELEGRAM_ID,
      `👑 <b>Тест уведомлений PRIZMA</b>\n\n` +
        `Связь с ботом работает! Сюда мгновенно будут приходить:\n` +
        `• Новые оплаты Stars / СБП\n` +
        `• Обращения пользователей из поддержки\n` +
        `• Новые запущенные розыгрыши`
    );
    return res.status(200).json({
      ok: true,
      delivered: tgRes.ok,
      error: tgRes.error || null,
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Toggle TOP Featured Giveaway
  // ---------------------------------------------------------------------------
  if (action === 'toggle_featured') {
    const giveawayId =
      typeof body.giveawayId === 'string' ? body.giveawayId.trim() : '';
    if (!giveawayId) {
      return res.status(400).json({ ok: false, error: 'Missing giveawayId' });
    }
    const nextFeatured = Boolean(body.isFeatured);
    const { error } = await supabase
      .from('giveaways')
      .update({ is_featured: nextFeatured })
      .eq('id', giveawayId);
    if (error) {
      return res.status(500).json({ ok: false, error: error.message });
    }
    return res.status(200).json({ ok: true, isFeatured: nextFeatured });
  }

  // ---------------------------------------------------------------------------
  // 6. Set User PRO (lifetime | 30d | revoke)
  // ---------------------------------------------------------------------------
  if (action === 'set_user_pro') {
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    const mode =
      body.mode === 'lifetime' || body.mode === '30d' || body.mode === 'revoke'
        ? body.mode
        : null;
    if (!userId || !mode) {
      return res.status(400).json({ ok: false, error: 'Invalid parameters' });
    }

    const { data: targetUser } = await supabase
      .from('users')
      .select('id, telegram_id, role')
      .eq('id', userId)
      .maybeSingle();
    if (!targetUser) {
      return res.status(404).json({ ok: false, error: 'Пользователь не найден' });
    }
    if (
      mode === 'revoke' &&
      Number(targetUser.telegram_id) === OWNER_ADMIN_TELEGRAM_ID
    ) {
      return res.status(400).json({
        ok: false,
        error: 'Нельзя снять премиум у главного администратора',
      });
    }

    const updatePayload =
      mode === 'revoke'
        ? { is_pro: false, pro_until: null }
        : mode === 'lifetime'
        ? { is_pro: true, pro_until: null }
        : {
            is_pro: true,
            pro_until: new Date(Date.now() + 30 * 86_400_000).toISOString(),
          };

    const { error } = await supabase
      .from('users')
      .update(updatePayload)
      .eq('id', userId);
    if (error) {
      return res.status(500).json({ ok: false, error: error.message });
    }
    return res.status(200).json({ ok: true, mode });
  }

  // ---------------------------------------------------------------------------
  // 7. Add Creator Credits / Bonus Tickets
  // ---------------------------------------------------------------------------
  if (action === 'add_user_credits') {
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    const deltaCredits = Math.trunc(Number(body.deltaCredits) || 0);
    const deltaTickets = Math.trunc(Number(body.deltaTickets) || 0);
    if (!userId || (deltaCredits === 0 && deltaTickets === 0)) {
      return res.status(400).json({ ok: false, error: 'Invalid parameters' });
    }

    const { data: targetUser } = await supabase
      .from('users')
      .select('id, creator_credits, bonus_tickets')
      .eq('id', userId)
      .maybeSingle();
    if (!targetUser) {
      return res.status(404).json({ ok: false, error: 'Пользователь не найден' });
    }

    const nextCredits = Math.max(
      0,
      (Number(targetUser.creator_credits) || 0) + deltaCredits
    );
    const nextTickets = Math.max(
      0,
      (Number(targetUser.bonus_tickets) || 0) + deltaTickets
    );

    const { error } = await supabase
      .from('users')
      .update({
        creator_credits: nextCredits,
        bonus_tickets: nextTickets,
      })
      .eq('id', userId);
    if (error) {
      return res.status(500).json({ ok: false, error: error.message });
    }

    return res.status(200).json({
      ok: true,
      creatorCredits: nextCredits,
      bonusTickets: nextTickets,
    });
  }

  // ---------------------------------------------------------------------------
  // 8. Reply to Support Message (sends reply directly via Telegram Bot)
  // ---------------------------------------------------------------------------
  if (action === 'support_reply') {
    const messageId =
      typeof body.messageId === 'string' ? body.messageId.trim() : '';
    const replyText =
      typeof body.replyText === 'string' ? body.replyText.trim() : '';
    if (!messageId || replyText.length < 1 || replyText.length > 1000) {
      return res.status(400).json({
        ok: false,
        error: 'Введите текст ответа (до 1000 символов)',
      });
    }

    const { data: msgRow, error: msgErr } = await supabase
      .from('support_messages')
      .select('id, telegram_id, first_name')
      .eq('id', messageId)
      .maybeSingle();
    if (msgErr || !msgRow) {
      return res.status(404).json({ ok: false, error: 'Обращение не найдено' });
    }

    const { error: updErr } = await supabase
      .from('support_messages')
      .update({
        admin_reply: replyText,
        status: 'replied',
        replied_at: new Date().toISOString(),
      })
      .eq('id', messageId);

    if (updErr) {
      return res.status(500).json({ ok: false, error: updErr.message });
    }

    const tgRes = await sendTelegramDirectMessage(
      botToken,
      Number(msgRow.telegram_id),
      `👑 <b>Ответ администратора PRIZMA (@MikySauce):</b>\n\n${escapeHtml(
        replyText
      )}`,
      {
        inline_keyboard: [
          [{ text: '🎁 Открыть PRIZMA', url: buildMiniAppStartLink('home') }],
        ],
      }
    );

    return res.status(200).json({
      ok: true,
      deliveredToTelegram: tgRes.ok,
      telegramError: tgRes.error || null,
    });
  }

  // ---------------------------------------------------------------------------
  // 9. Close Support Message
  // ---------------------------------------------------------------------------
  if (action === 'support_close') {
    const messageId =
      typeof body.messageId === 'string' ? body.messageId.trim() : '';
    if (!messageId) {
      return res.status(400).json({ ok: false, error: 'Missing messageId' });
    }
    const { error } = await supabase
      .from('support_messages')
      .update({ status: 'closed' })
      .eq('id', messageId);
    if (error) {
      return res.status(500).json({ ok: false, error: error.message });
    }
    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ ok: false, error: 'Unsupported action' });
}
