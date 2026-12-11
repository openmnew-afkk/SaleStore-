import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomUUID } from 'node:crypto';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import {
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from '../_lib/telegramAuth.js';
import { ensureTelegramPaymentWebhook } from '../_lib/telegramBot.js';

let webhookEnsuredInWarmLambda = false;

type ProductType =
  | 'pro_monthly'
  | 'creator_standard'
  | 'creator_pro_pack'
  | 'featured_boost';

interface ProductSpec {
  title: string;
  description: string;
  starsAmount: number;
  rubAmount: number;
}

const PRODUCTS: Record<ProductType, ProductSpec> = {
  pro_monthly: {
    title: 'PRIZMA PRO (30 дней)',
    description:
      'Открывает полный список всех розыгрышей без лимита (вместо 3), закрытые PRO-призы и бейдж PRIZMA PRO на 30 дней',
    starsAmount: 149,
    rubAmount: 200,
  },
  creator_standard: {
    title: '+1 запуск розыгрыша',
    description:
      'Добавляет 1 слот создания розыгрыша с 2.5D-обложкой и публикацией поста в канал',
    starsAmount: 99,
    rubAmount: 149,
  },
  creator_pro_pack: {
    title: 'Пакет создателя (3 запуска)',
    description:
      '3 запуска розыгрышей, поддержка PRO-призов и расширенные возможности для организаторов',
    starsAmount: 249,
    rubAmount: 399,
  },
  featured_boost: {
    title: 'Закреп в ТОП карусели',
    description:
      'Поднимает выбранный розыгрыш на первые позиции главной карусели PRIZMA',
    starsAmount: 349,
    rubAmount: 499,
  },
};

interface CheckoutBody {
  initData?: unknown;
  action?: unknown;
  paymentId?: unknown;
  provider?: unknown;
  productType?: unknown;
  targetGiveawayId?: unknown;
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

  let body: CheckoutBody;
  try {
    body = parseJsonBody<CheckoutBody>(req);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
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

  if (body.action === 'status') {
    const paymentId =
      typeof body.paymentId === 'string' ? body.paymentId.trim() : '';
    if (!paymentId) {
      return res.status(400).json({ ok: false, error: 'Missing paymentId' });
    }
    const { data: paymentRow, error: payErr } = await supabase
      .from('payments')
      .select('id, status, paid_at, product_type, amount, currency')
      .eq('id', paymentId)
      .eq('user_id', dbUser.id)
      .maybeSingle();

    if (payErr || !paymentRow) {
      return res.status(404).json({ ok: false, error: 'Платёж не найден' });
    }

    return res.status(200).json({
      ok: true,
      status: paymentRow.status,
      paidAt: paymentRow.paid_at,
      productType: paymentRow.product_type,
      amount: paymentRow.amount,
      currency: paymentRow.currency,
    });
  }

  const provider =
    body.provider === 'telegram_stars' || body.provider === 'sbp'
      ? body.provider
      : null;
  if (!provider) {
    return res.status(400).json({ ok: false, error: 'Unsupported provider' });
  }

  const productType =
    typeof body.productType === 'string' &&
    body.productType in PRODUCTS
      ? (body.productType as ProductType)
      : null;
  if (!productType) {
    return res.status(400).json({ ok: false, error: 'Unknown productType' });
  }

  const targetGiveawayId =
    typeof body.targetGiveawayId === 'string' && body.targetGiveawayId.trim()
      ? body.targetGiveawayId.trim()
      : null;

  if (productType === 'featured_boost' && !targetGiveawayId) {
    return res.status(400).json({
      ok: false,
      error: 'Выберите розыгрыш для продвижения в ТОП',
    });
  }

  const spec = PRODUCTS[productType];
  const amount = provider === 'telegram_stars' ? spec.starsAmount : spec.rubAmount;
  const currency = provider === 'telegram_stars' ? 'XTR' : 'RUB';

  if (provider === 'sbp') {
    const shopId = process.env.YOOKASSA_SHOP_ID;
    const secretKey = process.env.YOOKASSA_SECRET_KEY;
    if (!shopId || !secretKey) {
      return res.status(400).json({
        ok: false,
        code: 'SBP_NOT_CONFIGURED',
        error:
          'Оплата по СБП подключается после добавления YOOKASSA_SHOP_ID и YOOKASSA_SECRET_KEY в Vercel. Сейчас доступна мгновенная оплата Telegram Stars.',
      });
    }

    const { data: payment, error: insertError } = await supabase
      .from('payments')
      .insert({
        user_id: dbUser.id,
        provider: 'sbp',
        product_type: productType,
        amount,
        currency,
        status: 'pending',
        target_giveaway_id: targetGiveawayId,
      })
      .select('id')
      .single();

    if (insertError || !payment) {
      return res.status(500).json({
        ok: false,
        error: insertError?.message ?? 'Failed to create payment',
      });
    }

    const hostHeader = req.headers.host;
    const returnUrl = hostHeader
      ? `https://${hostHeader}`
      : 'https://salestore-giveaways.vercel.app';

    const authHeader = Buffer.from(`${shopId}:${secretKey}`).toString('base64');
    const ykRes = await fetch('https://api.yookassa.ru/v3/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${authHeader}`,
        'Idempotence-Key': randomUUID(),
      },
      body: JSON.stringify({
        amount: {
          value: `${spec.rubAmount}.00`,
          currency: 'RUB',
        },
        payment_method_data: {
          type: 'sbp',
        },
        confirmation: {
          type: 'redirect',
          return_url: returnUrl,
        },
        capture: true,
        description: `${spec.title} (PRIZMA)`,
        metadata: {
          paymentId: payment.id,
        },
      }),
    });

    const ykData = (await ykRes.json()) as {
      id?: string;
      confirmation?: { confirmation_url?: string };
      description?: string;
    };

    if (!ykRes.ok || !ykData.confirmation?.confirmation_url) {
      return res.status(502).json({
        ok: false,
        error: ykData.description || 'Не удалось создать платёж СБП',
      });
    }

    if (ykData.id) {
      await supabase
        .from('payments')
        .update({ external_id: ykData.id })
        .eq('id', payment.id);
    }

    return res.status(200).json({
      ok: true,
      provider: 'sbp',
      paymentId: payment.id,
      confirmationUrl: ykData.confirmation.confirmation_url,
    });
  }

  // Telegram Stars (XTR)
  if (!webhookEnsuredInWarmLambda) {
    try {
      const hostHeader = req.headers.host;
      const webhookBase = hostHeader
        ? `https://${hostHeader}`
        : 'https://salestore-giveaways.vercel.app';
      const hookRes = await ensureTelegramPaymentWebhook(
        botToken,
        `${webhookBase}/api/payments/webhook`
      );
      if (hookRes.ok) {
        webhookEnsuredInWarmLambda = true;
      }
    } catch {
      // Never block invoice creation if webhook check briefly fails
    }
  }

  const { data: payment, error: insertError } = await supabase
    .from('payments')
    .insert({
      user_id: dbUser.id,
      provider: 'telegram_stars',
      product_type: productType,
      amount,
      currency,
      status: 'pending',
      target_giveaway_id: targetGiveawayId,
    })
    .select('id')
    .single();

  if (insertError || !payment) {
    return res.status(500).json({
      ok: false,
      error: insertError?.message ?? 'Failed to create payment record',
    });
  }

  const tgRes = await fetch(
    `https://api.telegram.org/bot${botToken}/createInvoiceLink`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: spec.title,
        description: spec.description,
        payload: payment.id,
        provider_token: '',
        currency: 'XTR',
        prices: [{ label: spec.title, amount: spec.starsAmount }],
      }),
    }
  );

  const tgPayload = (await tgRes.json()) as {
    ok: boolean;
    result?: string;
    description?: string;
  };

  if (!tgPayload.ok || !tgPayload.result) {
    return res.status(502).json({
      ok: false,
      error:
        tgPayload.description || 'Не удалось создать счёт Telegram Stars',
    });
  }

  return res.status(200).json({
    ok: true,
    provider: 'telegram_stars',
    paymentId: payment.id,
    invoiceUrl: tgPayload.result,
  });
}
