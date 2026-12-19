import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  ensureGameProfileAndRooms,
  isSchemaMissingError,
  MAX_LIVES,
  type BoostersInventory,
} from './_lib/gameProfile.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from './_lib/telegramAuth.js';

type ShopAction = 'buy_coins' | 'create_stars_invoice' | 'claim_stars_purchase';

interface CatalogRewards {
  coins?: number;
  stars?: number;
  refillLives?: boolean;
  hammer?: number;
  glove?: number;
  shuffle?: number;
}

interface ServerShopItem {
  currency: 'coins' | 'stars';
  title: string;
  description: string;
  priceCoins?: number;
  priceStars?: number;
  rewards: CatalogRewards;
}

const SHOP_CATALOG: Record<string, ServerShopItem> = {
  refill_lives: {
    currency: 'coins',
    title: 'Полные жизни (5/5)',
    description: 'Восстанавливает все 5 жизней',
    priceCoins: 280,
    rewards: { refillLives: true },
  },
  pack_hammer: {
    currency: 'coins',
    title: 'Золотой Молоток ×2',
    description: '+2 бустера Молоток',
    priceCoins: 260,
    rewards: { hammer: 2 },
  },
  pack_glove: {
    currency: 'coins',
    title: 'Перчатка Солы ×2',
    description: '+2 бустера Перчатка',
    priceCoins: 260,
    rewards: { glove: 2 },
  },
  pack_shuffle: {
    currency: 'coins',
    title: 'Звёздный Микс ×3',
    description: '+3 бустера Микс',
    priceCoins: 200,
    rewards: { shuffle: 3 },
  },
  pack_mechanic: {
    currency: 'coins',
    title: 'Набор Механика',
    description: '+2 Молотка, +2 Перчатки и +2 Микса',
    priceCoins: 590,
    rewards: { hammer: 2, glove: 2, shuffle: 2 },
  },
  pack_boss_kit: {
    currency: 'coins',
    title: 'Комплект Штурма',
    description: '+4 Молотка, +3 Перчатки, +3 Микса и 5/5 жизней',
    priceCoins: 980,
    rewards: { hammer: 4, glove: 3, shuffle: 3, refillLives: true },
  },
  stars_super_start: {
    currency: 'stars',
    title: 'Стартовый Импульс STAR NEST',
    description: '600 монет, 5/5 жизней и по +2 каждого бустера',
    priceStars: 19,
    rewards: {
      coins: 600,
      refillLives: true,
      hammer: 2,
      glove: 2,
      shuffle: 2,
    },
  },
  stars_starter: {
    currency: 'stars',
    title: 'Набор Капитана STAR NEST',
    description: '1 500 монет, +2 звёзды энергии, 5/5 жизней и по +3 бустера',
    priceStars: 49,
    rewards: {
      coins: 1500,
      stars: 2,
      refillLives: true,
      hammer: 3,
      glove: 3,
      shuffle: 3,
    },
  },
  stars_boosters_pro: {
    currency: 'stars',
    title: 'Арсенал Героя STAR NEST',
    description: '1 200 монет и по +6 каждого бустера против боссов',
    priceStars: 79,
    rewards: {
      coins: 1200,
      hammer: 6,
      glove: 6,
      shuffle: 6,
    },
  },
  stars_chest: {
    currency: 'stars',
    title: 'Звёздный Сундук STAR NEST',
    description: '4 000 монет, +5 звёзд энергии, 5/5 жизней и по +6 бустеров',
    priceStars: 119,
    rewards: {
      coins: 4000,
      stars: 5,
      refillLives: true,
      hammer: 6,
      glove: 6,
      shuffle: 6,
    },
  },
  stars_vip: {
    currency: 'stars',
    title: 'Император STAR NEST',
    description: '10 000 монет, +12 звёзд энергии, 5/5 жизней и по +12 бустеров',
    priceStars: 249,
    rewards: {
      coins: 10000,
      stars: 12,
      refillLives: true,
      hammer: 12,
      glove: 12,
      shuffle: 12,
    },
  },
};

interface ShopRequestBody {
  initData?: unknown;
  action?: unknown;
  itemId?: unknown;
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

  let body: ShopRequestBody;
  try {
    body = parseJsonBody<ShopRequestBody>(req);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  const action: ShopAction | null =
    body.action === 'buy_coins' ||
    body.action === 'create_stars_invoice' ||
    body.action === 'claim_stars_purchase'
      ? body.action
      : null;

  if (!action) {
    return res.status(400).json({ ok: false, error: 'Unsupported shop action' });
  }

  const itemId = typeof body.itemId === 'string' ? body.itemId.trim() : '';
  const item = SHOP_CATALOG[itemId];
  if (!item) {
    return res.status(400).json({ ok: false, error: 'Неизвестный товар магазина' });
  }

  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    const supabase = getSupabaseAdmin();
    const userRecord = await upsertTelegramUser(supabase, verified.user);
    const initial = await ensureGameProfileAndRooms(supabase, userRecord);
    const profile = initial.profile;
    const nowIso = new Date().toISOString();
    const isAdmin = userRecord.role === 'admin';

    if (action === 'create_stars_invoice') {
      if (item.currency !== 'stars' || !item.priceStars) {
        return res.status(400).json({ ok: false, error: 'Товар не за Telegram Stars' });
      }

      const payloadStr = JSON.stringify({
        t: 'starnest_shop',
        itemId,
        uid: verified.user.id,
        ts: Date.now(),
      });

      const tgRes = await fetch(
        `https://api.telegram.org/bot${botToken}/createInvoiceLink`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: item.title,
            description: item.description,
            payload: payloadStr,
            provider_token: '',
            currency: 'XTR',
            prices: [{ label: item.title, amount: item.priceStars }],
          }),
        }
      );

      const tgJson = (await tgRes.json()) as {
        ok?: boolean;
        result?: string;
        description?: string;
      };

      if (!tgRes.ok || !tgJson.ok || !tgJson.result) {
        return res.status(400).json({
          ok: false,
          error: tgJson.description || 'Не удалось создать счёт Telegram Stars',
        });
      }

      return res.status(200).json({
        ok: true,
        invoiceUrl: tgJson.result,
      });
    }

    if (action === 'buy_coins') {
      if (item.currency !== 'coins' || typeof item.priceCoins !== 'number') {
        return res.status(400).json({ ok: false, error: 'Товар не продаётся за монеты' });
      }
      if (profile.coins < item.priceCoins && !isAdmin) {
        return res.status(400).json({
          ok: false,
          error: `Недостаточно монет! Нужно ${item.priceCoins}, у вас ${profile.coins}.`,
          profile,
        });
      }
      if (item.rewards.refillLives && profile.lives >= MAX_LIVES && !isAdmin) {
        return res.status(400).json({
          ok: false,
          error: 'У вас уже полный запас жизней (5/5)!',
          profile,
        });
      }
    }

    const coinDelta =
      action === 'buy_coins' && !isAdmin
        ? -(item.priceCoins || 0)
        : item.rewards.coins || 0;

    const nextCoins = Math.max(0, profile.coins + coinDelta);
    const nextStars = profile.stars + (item.rewards.stars || 0);
    const nextLives = item.rewards.refillLives ? MAX_LIVES : profile.lives;
    const nextLivesUpdatedAt = item.rewards.refillLives
      ? nowIso
      : profile.lives_updated_at;

    const nextBoosters: BoostersInventory = {
      hammer: Number(profile.boosters_json?.hammer ?? 0) + (item.rewards.hammer || 0),
      glove: Number(profile.boosters_json?.glove ?? 0) + (item.rewards.glove || 0),
      shuffle: Number(profile.boosters_json?.shuffle ?? 0) + (item.rewards.shuffle || 0),
    };

    const nextSaveVersion = profile.save_version + 1;

    if (initial.dbSchemaPending) {
      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: {
          ...profile,
          coins: nextCoins,
          stars: nextStars,
          lives: nextLives,
          lives_updated_at: nextLivesUpdatedAt,
          boosters_json: nextBoosters,
          save_version: nextSaveVersion,
          updated_at: nowIso,
        },
        rooms: initial.rooms,
        dbSchemaPending: true,
        serverTime: nowIso,
      });
    }

    const { data: updatedProfile, error: updErr } = await supabase
      .from('game_profiles')
      .update({
        coins: nextCoins,
        stars: nextStars,
        lives: nextLives,
        lives_updated_at: nextLivesUpdatedAt,
        boosters_json: nextBoosters,
        save_version: nextSaveVersion,
        updated_at: nowIso,
      })
      .eq('user_id', userRecord.id)
      .select('*')
      .single();

    if (updErr && isSchemaMissingError(updErr)) {
      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: {
          ...profile,
          coins: nextCoins,
          stars: nextStars,
          lives: nextLives,
          lives_updated_at: nextLivesUpdatedAt,
          boosters_json: nextBoosters,
          save_version: nextSaveVersion,
          updated_at: nowIso,
        },
        rooms: initial.rooms,
        dbSchemaPending: true,
        serverTime: nowIso,
      });
    }

    if (updErr || !updatedProfile) {
      throw new Error(updErr?.message ?? 'Failed to apply shop purchase');
    }

    return res.status(200).json({
      ok: true,
      user: userRecord,
      profile: updatedProfile,
      rooms: initial.rooms,
      dbSchemaPending: false,
      serverTime: nowIso,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Shop request failed';
    return res.status(500).json({ ok: false, error: message });
  }
}
