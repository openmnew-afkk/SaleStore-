import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseJsonBody, setCorsHeaders } from '../_lib/telegramAuth.js';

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
  paymentId: string,
  externalId?: string
): Promise<void> {
  const { data: payment, error } = await supabase
    .from('payments')
    .select('*')
    .eq('id', paymentId)
    .maybeSingle();

  if (error || !payment || payment.status === 'paid') {
    return;
  }

  const { error: markError } = await supabase
    .from('payments')
    .update({
      status: 'paid',
      external_id: externalId ?? payment.external_id ?? null,
      paid_at: new Date().toISOString(),
    })
    .eq('id', payment.id)
    .eq('status', 'pending');

  if (markError) return;

  const { data: user } = await supabase
    .from('users')
    .select('id, role, is_pro, pro_until, creator_credits')
    .eq('id', payment.user_id)
    .maybeSingle();

  if (!user) return;

  if (payment.product_type === 'pro_monthly') {
    const baseMs = Math.max(
      Date.now(),
      user.pro_until ? new Date(user.pro_until as string).getTime() : 0
    );
    const nextProUntil = new Date(baseMs + 30 * 86_400_000).toISOString();
    await supabase
      .from('users')
      .update({ is_pro: true, pro_until: nextProUntil })
      .eq('id', user.id);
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
      tgPayment.invoice_payload,
      tgPayment.telegram_payment_charge_id
    );
    return res.status(200).json({ ok: true });
  }

  // 3. YooKassa SBP Webhook
  if (body.event === 'payment.succeeded' && body.object?.metadata?.paymentId) {
    await fulfillPayment(supabase, body.object.metadata.paymentId, body.object.id);
    return res.status(200).json({ ok: true });
  }

  return res.status(200).json({ ok: true });
}
