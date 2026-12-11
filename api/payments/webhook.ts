import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import {
  OWNER_ADMIN_TELEGRAM_ID,
  parseJsonBody,
  setCorsHeaders,
} from '../_lib/telegramAuth.js';
import {
  buildMiniAppStartLink,
  escapeHtml,
  sendTelegramDirectMessage,
} from '../_lib/telegramBot.js';

const PRODUCT_TITLES: Record<string, string> = {
  pro_monthly: 'PRIZMA PRO (30 дней)',
  creator_standard: '+1 запуск розыгрыша',
  creator_pro_pack: 'Пакет создателя (3 запуска)',
  featured_boost: 'Закреп в ТОП карусели',
};

interface TelegramWebhookPayload {
  pre_checkout_query?: {
    id: string;
    invoice_payload?: string;
  };
  message?: {
    successful_payment?: {
      invoice_payload?: string;
      telegram_payment_charge_id?: string;
    };
  };
  event?: string;
  object?: {
    id?: string;
    status?: string;
    metadata?: {
      paymentId?: string;
    };
  };
}

async function fulfillPayment(
  supabase: SupabaseClient,
  botToken: string | undefined,
  paymentId: string,
  externalId?: string
): Promise<boolean> {
  const { data: payment, error } = await supabase
    .from('payments')
    .select('*')
    .eq('id', paymentId)
    .maybeSingle();

  if (error || !payment || payment.status === 'paid') {
    return false;
  }

  const { data: updatedRows, error: markError } = await supabase
    .from('payments')
    .update({
      status: 'paid',
      external_id: externalId ?? payment.external_id ?? null,
      paid_at: new Date().toISOString(),
    })
    .eq('id', payment.id)
    .eq('status', 'pending')
    .select('id');

  if (markError || !updatedRows || updatedRows.length === 0) {
    return false;
  }

  const { data: user } = await supabase
    .from('users')
    .select('id, telegram_id, first_name, username, role, is_pro, pro_until, creator_credits')
    .eq('id', payment.user_id)
    .maybeSingle();

  if (!user) return false;

  if (payment.product_type === 'pro_monthly') {
    if (user.role === 'admin') {
      await supabase
        .from('users')
        .update({ is_pro: true, pro_until: null })
        .eq('id', user.id);
    } else {
      const baseMs = Math.max(
        Date.now(),
        user.pro_until ? new Date(user.pro_until as string).getTime() : 0
      );
      const nextProUntil = new Date(baseMs + 30 * 86_400_000).toISOString();
      await supabase
        .from('users')
        .update({ is_pro: true, pro_until: nextProUntil })
        .eq('id', user.id);
    }
  } else if (payment.product_type === 'creator_standard') {
    await supabase
      .from('users')
      .update({
        creator_credits: (Number(user.creator_credits) || 0) + 1,
        role: user.role === 'participant' ? 'creator' : user.role,
      })
      .eq('id', user.id);
  } else if (payment.product_type === 'creator_pro_pack') {
    await supabase
      .from('users')
      .update({
        creator_credits: (Number(user.creator_credits) || 0) + 3,
        role: user.role === 'participant' ? 'creator' : user.role,
      })
      .eq('id', user.id);
  } else if (
    payment.product_type === 'featured_boost' &&
    payment.target_giveaway_id
  ) {
    await supabase
      .from('giveaways')
      .update({ is_featured: true })
      .eq('id', payment.target_giveaway_id);
  }

  if (botToken) {
    const productLabel =
      PRODUCT_TITLES[String(payment.product_type)] || String(payment.product_type);
    const currencyLabel = payment.currency === 'XTR' ? '★' : '₽';
    const buyerHandle = user.username
      ? `@${escapeHtml(String(user.username))}`
      : `ID ${user.telegram_id}`;
    const buyerName = escapeHtml(String(user.first_name || 'Пользователь'));

    await sendTelegramDirectMessage(
      botToken,
      OWNER_ADMIN_TELEGRAM_ID,
      `💎 <b>Новая оплата в PRIZMA!</b>\n\n` +
        `👤 Покупатель: <b>${buyerName}</b> (${buyerHandle})\n` +
        `🛍 Тариф: <b>${escapeHtml(productLabel)}</b>\n` +
        `💰 Сумма: <b>${payment.amount} ${currencyLabel}</b>\n` +
        `✅ Статус: <b>Автоматически зачислено</b>`,
      {
        inline_keyboard: [
          [{ text: '👑 Открыть админ-панель', url: buildMiniAppStartLink('admin') }],
        ],
      }
    );

    if (user.telegram_id && Number(user.telegram_id) !== OWNER_ADMIN_TELEGRAM_ID) {
      await sendTelegramDirectMessage(
        botToken,
        Number(user.telegram_id),
        `✨ <b>Оплата подтверждена!</b>\n\n` +
          `Тариф <b>${escapeHtml(productLabel)}</b> (${payment.amount} ${currencyLabel}) уже активирован в вашем аккаунте PRIZMA.`
      );
    }
  }

  return true;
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
  let body: TelegramWebhookPayload;

  try {
    body = parseJsonBody<TelegramWebhookPayload>(req);
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid JSON' });
  }

  // 1. Telegram Stars Pre-Checkout Query (must answer within 10s)
  if (body.pre_checkout_query?.id && botToken) {
    await fetch(
      `https://api.telegram.org/bot${botToken}/answerPreCheckoutQuery`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pre_checkout_query_id: body.pre_checkout_query.id,
          ok: true,
        }),
      }
    );
    return res.status(200).json({ ok: true });
  }

  const supabase = getSupabaseAdmin();

  // 2. Telegram Stars Successful Payment
  const tgPayment = body.message?.successful_payment;
  if (tgPayment?.invoice_payload) {
    await fulfillPayment(
      supabase,
      botToken,
      tgPayment.invoice_payload,
      tgPayment.telegram_payment_charge_id
    );
    return res.status(200).json({ ok: true });
  }

  // 3. YooKassa SBP Webhook
  if (body.event === 'payment.succeeded' && body.object?.metadata?.paymentId) {
    await fulfillPayment(
      supabase,
      botToken,
      body.object.metadata.paymentId,
      body.object.id
    );
    return res.status(200).json({ ok: true });
  }

  return res.status(200).json({ ok: true });
}
