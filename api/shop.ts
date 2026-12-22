import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  ensureGameProfileAndRooms,
  isSchemaMissingError,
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
  energy?: number;
  gold?: number;
  crystals?: number;
  dust?: number;
  shards?: number;
  breakVault?: boolean;
}

interface ServerShopItem {
  currency: 'coins' | 'stars';
  title: string;
  description: string;
  priceCoins?: number;
  priceStars?: number;
  rewards: CatalogRewards;
}

const HERO_IDS = ['jax', 'nova', 'rex', 'pip'] as const;

const SHOP_CATALOG: Record<string, ServerShopItem> = {
  heist_energy_coins: {
    currency: 'coins',
    title: 'Батарея ×25',
    description: 'Мгновенно +25 энергии для спинов NEON HEIST',
    priceCoins: 800,
    rewards: { energy: 25 },
  },
  heist_dust_crystals: {
    currency: 'coins',
    title: 'Синдикат-Кейс',
    description: '+450 звёздной пыли и +12 чипов банды',
    priceCoins: 1200,
    rewards: { dust: 450, shards: 12 },
  },
  heist_energy_pack_s: {
    currency: 'stars',
    title: 'Форсаж ×60 NEON HEIST',
    description: '+60 энергии и +180 звёздной пыли',
    priceStars: 15,
    rewards: { energy: 60, dust: 180 },
  },
  heist_vault_break: {
    currency: 'stars',
    title: 'Копилка Джекпота NEON HEIST',
    description: 'Забери весь накопленный куш (мин. 2500🪙 / 350💎 / 350✨)',
    priceStars: 29,
    rewards: { breakVault: true },
  },
  heist_starter_mega: {
    currency: 'stars',
    title: 'Неоновый Куш NEON HEIST',
    description: '+150 ⚡, +1 200 💎, +800 ✨ и +5 000 🪙',
    priceStars: 49,
    rewards: { energy: 150, crystals: 1200, dust: 800, gold: 5000 },
  },
  heist_vip_whale: {
    currency: 'stars',
    title: 'Король Вегаса NEON HEIST',
    description: '+500 ⚡, +4 500 💎, +3 000 ✨ и +25 000 🪙',
    priceStars: 149,
    rewards: { energy: 500, crystals: 4500, dust: 3000, gold: 25000 },
  },
};

interface ShopRequestBody {
  initData?: unknown;
  action?: unknown;
  itemId?: unknown;
}

function getSafeHeist(existing: BoostersInventory | null | undefined): Record<string, unknown> {
  if (existing?.heist && typeof existing.heist === 'object') {
    return { ...(existing.heist as Record<string, unknown>) };
  }
  return {
    dust: 160,
    fever: 18,
    feverUntil: 0,
    vaultCoins: 600,
    vaultCrystals: 80,
    vaultDust: 90,
    locationIndex: 0,
    prestigeLevel: 0,
    buildingLevels: [0, 0, 0, 0, 0],
    bossDefeatedOnLocation: false,
    heroes: {
      jax: { level: 1, stars: 1, shards: 4, gearLevel: 0 },
      nova: { level: 1, stars: 1, shards: 4, gearLevel: 0 },
      rex: { level: 1, stars: 1, shards: 2, gearLevel: 0 },
      pip: { level: 1, stars: 1, shards: 2, gearLevel: 0 },
    },
    totalSpins: 0,
    totalRaidsWon: 0,
    jackpotsHit: 0,
    dailyLastClaimDate: null,
    dailyDayIndex: 0,
    betMultiplier: 1,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const botToken = process.env.BOT_TOKEN;
  if (!botToken) return res.status(500).json({ ok: false, error: 'Missing BOT_TOKEN' });

  let body: ShopRequestBody;
  try {
    body = parseJsonBody<ShopRequestBody>(req);
  } catch (err) {
    return res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Invalid JSON' });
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
        t: 'neon_heist_shop',
        itemId,
        uid: verified.user.id,
        ts: Date.now(),
      });

      const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/createInvoiceLink`, {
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
      });

      const tgJson = (await tgRes.json()) as { ok?: boolean; result?: string; description?: string };
      if (!tgRes.ok || !tgJson.ok || !tgJson.result) {
        return res.status(400).json({ ok: false, error: tgJson.description || 'Не удалось создать счёт Telegram Stars' });
      }

      return res.status(200).json({ ok: true, invoiceUrl: tgJson.result });
    }

    if (action === 'buy_coins') {
      if (item.currency !== 'coins' || typeof item.priceCoins !== 'number') {
        return res.status(400).json({ ok: false, error: 'Товар не продаётся за золото' });
      }
      if (profile.coins < item.priceCoins && !isAdmin) {
        return res.status(400).json({
          ok: false,
          error: `Недостаточно золота! Нужно ${item.priceCoins}, у вас ${profile.coins}.`,
          profile,
        });
      }
    }

    const heist = getSafeHeist(profile.boosters_json);
    let goldDelta = action === 'buy_coins' && !isAdmin ? -(item.priceCoins || 0) : item.rewards.gold || 0;
    let crystalDelta = item.rewards.crystals || 0;
    let dustDelta = item.rewards.dust || 0;
    const energyDelta = item.rewards.energy || 0;

    if (item.rewards.breakVault) {
      const vCoins = Math.max(2500, Math.round(Number(heist.vaultCoins || 0)));
      const vCryst = Math.max(350, Math.round(Number(heist.vaultCrystals || 0)));
      const vDust = Math.max(350, Math.round(Number(heist.vaultDust || 0)));
      goldDelta += vCoins;
      crystalDelta += vCryst;
      dustDelta += vDust;
      heist.vaultCoins = 0;
      heist.vaultCrystals = 0;
      heist.vaultDust = 0;
    }

    heist.dust = Math.max(0, Math.round(Number(heist.dust || 0)) + dustDelta);

    if (item.rewards.shards && item.rewards.shards > 0) {
      const heroes =
        heist.heroes && typeof heist.heroes === 'object'
          ? { ...(heist.heroes as Record<string, Record<string, number>>) }
          : {};
      const perHero = Math.max(1, Math.floor(item.rewards.shards / HERO_IDS.length));
      for (const hid of HERO_IDS) {
        const cur = heroes[hid] && typeof heroes[hid] === 'object' ? { ...heroes[hid] } : { level: 1, stars: 1, shards: 0, gearLevel: 0 };
        cur.shards = Number(cur.shards || 0) + perHero;
        heroes[hid] = cur;
      }
      heist.heroes = heroes;
    }

    const nextCoins = Math.max(0, profile.coins + goldDelta);
    const nextStars = profile.stars + crystalDelta;
    const nextLives = Math.max(0, profile.lives + energyDelta);
    const nextBoosters: BoostersInventory = {
      ...profile.boosters_json,
      hammer: Number(profile.boosters_json?.hammer ?? 0),
      glove: Number(profile.boosters_json?.glove ?? 0),
      shuffle: Number(profile.boosters_json?.shuffle ?? 0),
      heist,
    };
    const nextSaveVersion = profile.save_version + 1;

    if (initial.dbSchemaPending) {
      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: { ...profile, coins: nextCoins, stars: nextStars, lives: nextLives, boosters_json: nextBoosters, save_version: nextSaveVersion, updated_at: nowIso },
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
        lives_updated_at: energyDelta > 0 ? nowIso : profile.lives_updated_at,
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
        profile: { ...profile, coins: nextCoins, stars: nextStars, lives: nextLives, boosters_json: nextBoosters, save_version: nextSaveVersion, updated_at: nowIso },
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
      dbSchemaPending: false,
      serverTime: nowIso,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Shop request failed' });
  }
}
