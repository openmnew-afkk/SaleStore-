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

type RpgAction = 'save_state' | 'battle_start' | 'battle_complete' | 'gacha_spin';
type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

interface ServerItemMeta {
  id: string;
  name: string;
  slot: string;
  rarity: Rarity;
  icon: string;
}

const SERVER_ITEMS: ServerItemMeta[] = [
  { id: 'wpn_blaster', name: 'Пиратский плазменный бластер', slot: 'Оружие', rarity: 'common', icon: '/assets/rpg/equipment/weapons/pirate_plasma_blaster.png' },
  { id: 'armor_leather', name: 'Куртка космического искателя', slot: 'Броня', rarity: 'common', icon: '/assets/rpg/equipment/outfits/adventurer_leather_jacket.png' },
  { id: 'hat_beret', name: 'Пиратская треуголка с кристаллом', slot: 'Голова', rarity: 'common', icon: '/assets/rpg/equipment/helmets/pirate_tricorne_hat.png' },
  { id: 'art_amulet', name: 'Сапфировый звёздный амулет', slot: 'Артефакт', rarity: 'common', icon: '/assets/rpg/equipment/artifacts/sapphire_star_amulet.png' },
  { id: 'wpn_wrench', name: 'Золотой кристальный молот', slot: 'Оружие', rarity: 'rare', icon: '/assets/rpg/equipment/weapons/golden_crystal_hammer.png' },
  { id: 'armor_sapphire', name: 'Куртка космического искателя II', slot: 'Броня', rarity: 'rare', icon: '/assets/rpg/equipment/outfits/adventurer_leather_jacket.png' },
  { id: 'hat_bandana', name: 'Пиратская треуголка капитана', slot: 'Голова', rarity: 'rare', icon: '/assets/rpg/equipment/helmets/pirate_tricorne_hat.png' },
  { id: 'art_emerald', name: 'Сапфировый звёздный амулет II', slot: 'Артефакт', rarity: 'rare', icon: '/assets/rpg/equipment/artifacts/sapphire_star_amulet.png' },
  { id: 'wpn_corsair', name: 'Пиратский плазменный бластер II', slot: 'Оружие', rarity: 'epic', icon: '/assets/rpg/equipment/weapons/pirate_plasma_blaster.png' },
  { id: 'wpn_staff', name: 'Сапфировый посох мага', slot: 'Оружие', rarity: 'epic', icon: '/assets/rpg/equipment/weapons/sapphire_mage_staff.png' },
  { id: 'armor_noir', name: 'Смокинг мафии с золотым лацканом', slot: 'Броня', rarity: 'epic', icon: '/assets/rpg/equipment/outfits/mafia_pinstripe_tuxedo.png' },
  { id: 'armor_winter', name: 'Морозный меховой плащ', slot: 'Броня', rarity: 'epic', icon: '/assets/rpg/equipment/outfits/frost_fur_cloak.png' },
  { id: 'hat_fedora', name: 'Нуар-федора со светящейся лентой', slot: 'Голова', rarity: 'epic', icon: '/assets/rpg/equipment/helmets/noir_detective_fedora.png' },
  { id: 'hat_tricorne', name: 'Королевская корона мага', slot: 'Голова', rarity: 'epic', icon: '/assets/rpg/equipment/helmets/royal_mage_crown.png' },
  { id: 'art_watch', name: 'Космические карманные часы', slot: 'Артефакт', rarity: 'epic', icon: '/assets/rpg/equipment/artifacts/cosmic_pocket_watch.png' },
  { id: 'art_ring', name: 'Кольцо с фиолетовой туманностью', slot: 'Артефакт', rarity: 'epic', icon: '/assets/rpg/equipment/artifacts/purple_nebula_ring.png' },
  { id: 'wpn_nova_hammer', name: 'Золотой кристальный молот II', slot: 'Оружие', rarity: 'legendary', icon: '/assets/rpg/equipment/weapons/golden_crystal_hammer.png' },
  { id: 'armor_gold_paladin', name: 'Броня космического паладина', slot: 'Броня', rarity: 'legendary', icon: '/assets/rpg/equipment/outfits/cosmic_paladin_armor.png' },
  { id: 'hat_crown', name: 'Королевская корона мага II', slot: 'Голова', rarity: 'legendary', icon: '/assets/rpg/equipment/helmets/royal_mage_crown.png' },
  { id: 'art_solar', name: 'Кольцо с фиолетовой туманностью II', slot: 'Артефакт', rarity: 'legendary', icon: '/assets/rpg/equipment/artifacts/purple_nebula_ring.png' },
  { id: 'wpn_mythic_blade', name: 'Плазменный меч северного сияния', slot: 'Оружие', rarity: 'mythic', icon: '/assets/rpg/equipment/weapons/aurora_plasma_sword.png' },
  { id: 'armor_mythic_aegis', name: 'Броня космического паладина EX', slot: 'Броня', rarity: 'mythic', icon: '/assets/rpg/equipment/outfits/cosmic_paladin_armor.png' },
  { id: 'hat_mythic_helm', name: 'Шлем со звёздным визором', slot: 'Голова', rarity: 'mythic', icon: '/assets/rpg/equipment/helmets/starlight_visor_helmet.png' },
  { id: 'art_mythic_orb', name: 'Мифическая сфера галактики', slot: 'Артефакт', rarity: 'mythic', icon: '/assets/rpg/equipment/artifacts/rainbow_galaxy_orb.png' },
];

const SERVER_SKINS: Array<{
  heroId: string;
  skinId: string;
  rarity: Rarity;
  title: string;
  icon: string;
}> = [
  { heroId: 'kvint', skinId: 'pirate', rarity: 'epic', title: 'Квинт · Космо-Пират', icon: '/assets/rpg/heroes_pirates/kvint_pirate_captain.png' },
  { heroId: 'bron', skinId: 'noir', rarity: 'epic', title: 'Брон · Нуар-Мафия', icon: '/assets/characters/medallion_bron.png' },
  { heroId: 'sola', skinId: 'winter', rarity: 'legendary', title: 'Сола · Зимний Страж', icon: '/assets/characters/medallion_sola.png' },
  { heroId: 'keks', skinId: 'pirate', rarity: 'epic', title: 'Кекс · Космо-Пират', icon: '/assets/rpg/heroes_pirates/keks_pirate_mascot.png' },
  { heroId: 'kvint', skinId: 'noir', rarity: 'legendary', title: 'Квинт · Нуар-Мафия', icon: '/assets/characters/medallion_kvint.png' },
  { heroId: 'sola', skinId: 'cosmic', rarity: 'mythic', title: 'Сола · Звёздная Легенда', icon: '/assets/rpg/heroes_pirates/sola_corsair_admiral.png' },
  { heroId: 'bron', skinId: 'cosmic', rarity: 'mythic', title: 'Брон · Звёздная Легенда', icon: '/assets/rpg/heroes_pirates/bron_buccaneer_tank.png' },
  { heroId: 'keks', skinId: 'cosmic', rarity: 'mythic', title: 'Кекс · Звёздная Легенда', icon: '/assets/rpg/heroes_pirates/keks_pirate_mascot.png' },
];

interface RpgRequestBody {
  initData?: unknown;
  action?: unknown;
  stageId?: unknown;
  won?: unknown;
  coins?: unknown;
  stars?: unknown;
  count?: unknown;
  rpg?: unknown;
}

function getSafeRpg(existing: BoostersInventory | null | undefined): Record<string, unknown> {
  if (existing?.rpg && typeof existing.rpg === 'object') {
    return { ...(existing.rpg as Record<string, unknown>) };
  }
  return {
    inventory: [],
    unlockedSkins: { bron: ['base'], kvint: ['base'], sola: ['base'], keks: ['base'] },
    tickets: 3,
    pityEpic: 0,
    pityLegendary: 0,
  };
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

  let body: RpgRequestBody;
  try {
    body = parseJsonBody<RpgRequestBody>(req);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  const action: RpgAction | null =
    body.action === 'save_state' ||
    body.action === 'battle_start' ||
    body.action === 'battle_complete' ||
    body.action === 'gacha_spin'
      ? body.action
      : null;

  if (!action) {
    return res.status(400).json({ ok: false, error: 'Unsupported RPG action' });
  }

  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    const supabase = getSupabaseAdmin();
    const userRecord = await upsertTelegramUser(supabase, verified.user);
    const initial = await ensureGameProfileAndRooms(supabase, userRecord);
    const profile = initial.profile;
    const isAdmin = userRecord.role === 'admin';
    const nowIso = new Date().toISOString();

    if (action === 'battle_start') {
      if (profile.lives <= 0 && !isAdmin) {
        return res.status(400).json({
          ok: false,
          error: 'Недостаточно энергии (⚡). Подожди или пополни в Магазине!',
          profile,
        });
      }
      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile,
        dbSchemaPending: initial.dbSchemaPending,
        serverTime: nowIso,
      });
    }

    if (action === 'save_state') {
      const incomingRpg =
        body.rpg && typeof body.rpg === 'object'
          ? (body.rpg as Record<string, unknown>)
          : getSafeRpg(profile.boosters_json);

      const nextCoins =
        typeof body.coins === 'number' && Number.isFinite(body.coins)
          ? Math.max(0, Math.min(9999999, Math.trunc(body.coins)))
          : profile.coins;
      const nextStars =
        typeof body.stars === 'number' && Number.isFinite(body.stars)
          ? Math.max(0, Math.min(999999, Math.trunc(body.stars)))
          : profile.stars;

      const nextBoosters: BoostersInventory = {
        hammer: Number(profile.boosters_json?.hammer ?? 0),
        glove: Number(profile.boosters_json?.glove ?? 0),
        shuffle: Number(profile.boosters_json?.shuffle ?? 0),
        rpg: incomingRpg,
      };
      const nextVersion = profile.save_version + 1;

      if (initial.dbSchemaPending) {
        return res.status(200).json({
          ok: true,
          user: userRecord,
          profile: {
            ...profile,
            coins: nextCoins,
            stars: nextStars,
            boosters_json: nextBoosters,
            save_version: nextVersion,
            updated_at: nowIso,
          },
          dbSchemaPending: true,
          serverTime: nowIso,
        });
      }

      const { data: saved, error: updErr } = await supabase
        .from('game_profiles')
        .update({
          coins: nextCoins,
          stars: nextStars,
          boosters_json: nextBoosters,
          save_version: nextVersion,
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
            boosters_json: nextBoosters,
            save_version: nextVersion,
            updated_at: nowIso,
          },
          dbSchemaPending: true,
          serverTime: nowIso,
        });
      }

      if (updErr || !saved) {
        throw new Error(updErr?.message ?? 'Failed to save RPG state');
      }

      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: saved,
        dbSchemaPending: false,
        serverTime: nowIso,
      });
    }

    if (action === 'battle_complete') {
      const won = body.won === true;
      const rawStage = Number(body.stageId);
      const safeStage = Number.isFinite(rawStage)
        ? Math.max(1, Math.min(40, Math.trunc(rawStage)))
        : profile.current_level;
      const chIdx = Math.floor((safeStage - 1) / 10);
      const isBoss = safeStage % 10 === 0;

      const goldEarned = won ? Math.round(110 + safeStage * 28 + (isBoss ? 220 : 0)) : 0;
      const crystalEarned = won
        ? isBoss
          ? 120 + chIdx * 35
          : ((safeStage - 1) % 10 + 1) % 3 === 0
          ? 35
          : 20
        : 0;

      const nextLevel =
        won && safeStage === profile.current_level && profile.current_level < 40
          ? profile.current_level + 1
          : profile.current_level;
      const nextCoins = profile.coins + goldEarned;
      const nextStars = profile.stars + crystalEarned;
      const nextLives =
        won || isAdmin ? profile.lives : Math.max(0, profile.lives - 1);
      const nextLivesUpdatedAt =
        !won && !isAdmin && profile.lives >= MAX_LIVES && nextLives < MAX_LIVES
          ? nowIso
          : profile.lives_updated_at;
      const nextVersion = profile.save_version + 1;

      const mergedRpg =
        body.rpg && typeof body.rpg === 'object'
          ? (body.rpg as Record<string, unknown>)
          : getSafeRpg(profile.boosters_json);

      const nextBoosters: BoostersInventory = {
        hammer: Number(profile.boosters_json?.hammer ?? 0),
        glove: Number(profile.boosters_json?.glove ?? 0),
        shuffle: Number(profile.boosters_json?.shuffle ?? 0),
        rpg: mergedRpg,
      };

      const fallbackProfile = {
        ...profile,
        current_level: nextLevel,
        coins: nextCoins,
        stars: nextStars,
        lives: nextLives,
        lives_updated_at: nextLivesUpdatedAt,
        boosters_json: nextBoosters,
        save_version: nextVersion,
        updated_at: nowIso,
      };

      if (initial.dbSchemaPending) {
        return res.status(200).json({
          ok: true,
          user: userRecord,
          profile: fallbackProfile,
          reward: { gold: goldEarned, crystals: crystalEarned },
          dbSchemaPending: true,
          serverTime: nowIso,
        });
      }

      const { data: saved, error: updErr } = await supabase
        .from('game_profiles')
        .update({
          current_level: nextLevel,
          coins: nextCoins,
          stars: nextStars,
          lives: nextLives,
          lives_updated_at: nextLivesUpdatedAt,
          boosters_json: nextBoosters,
          save_version: nextVersion,
          updated_at: nowIso,
        })
        .eq('user_id', userRecord.id)
        .select('*')
        .single();

      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: updErr || !saved ? fallbackProfile : saved,
        reward: { gold: goldEarned, crystals: crystalEarned },
        dbSchemaPending: Boolean(updErr && isSchemaMissingError(updErr)),
        serverTime: nowIso,
      });
    }

    // action === 'gacha_spin' (Server-authoritative fair RNG with pity!)
    const count: 1 | 10 = body.count === 10 ? 10 : 1;
    const rpgState = getSafeRpg(profile.boosters_json);
    const curTickets = typeof rpgState.tickets === 'number' ? Math.max(0, Math.trunc(rpgState.tickets)) : 0;
    const crystalCost = count === 10 ? 1350 : 150;

    let nextTickets = curTickets;
    let nextStars = profile.stars;

    if (curTickets >= count) {
      nextTickets = curTickets - count;
    } else if (profile.stars >= crystalCost || isAdmin) {
      if (!isAdmin) {
        nextStars = Math.max(0, profile.stars - crystalCost);
      }
    } else {
      return res.status(400).json({
        ok: false,
        error: `Нужно ${count} билет(ов) или ${crystalCost} 💎 кристаллов!`,
        profile,
      });
    }

    let pityEpic = typeof rpgState.pityEpic === 'number' ? rpgState.pityEpic : 0;
    let pityLegendary = typeof rpgState.pityLegendary === 'number' ? rpgState.pityLegendary : 0;
    const inventory = Array.isArray(rpgState.inventory) ? [...rpgState.inventory] : [];
    const unlockedSkinsRaw =
      rpgState.unlockedSkins && typeof rpgState.unlockedSkins === 'object'
        ? (rpgState.unlockedSkins as Record<string, string[]>)
        : {};
    const unlockedSkins: Record<string, string[]> = {
      bron: Array.isArray(unlockedSkinsRaw.bron) ? [...unlockedSkinsRaw.bron] : ['base'],
      kvint: Array.isArray(unlockedSkinsRaw.kvint) ? [...unlockedSkinsRaw.kvint] : ['base'],
      sola: Array.isArray(unlockedSkinsRaw.sola) ? [...unlockedSkinsRaw.sola] : ['base'],
      keks: Array.isArray(unlockedSkinsRaw.keks) ? [...unlockedSkinsRaw.keks] : ['base'],
    };

    const drops: Array<Record<string, unknown>> = [];
    for (let i = 0; i < count; i++) {
      const roll = Math.random() * 100;
      let rarity: Rarity = 'common';
      if (pityLegendary >= 39 || roll < 2.2) {
        rarity = roll < 0.55 ? 'mythic' : 'legendary';
      } else if (pityEpic >= 9 || roll < 18) {
        rarity = 'epic';
      } else if (roll < 52) {
        rarity = 'rare';
      }

      pityEpic = rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic' ? 0 : pityEpic + 1;
      pityLegendary = rarity === 'legendary' || rarity === 'mythic' ? 0 : pityLegendary + 1;

      if (
        (rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic') &&
        Math.random() < (rarity === 'mythic' ? 0.55 : rarity === 'legendary' ? 0.42 : 0.25)
      ) {
        const skinPool = SERVER_SKINS.filter((s) => s.rarity === rarity);
        if (skinPool.length > 0) {
          const picked = skinPool[Math.floor(Math.random() * skinPool.length)];
          if (!unlockedSkins[picked.heroId].includes(picked.skinId)) {
            unlockedSkins[picked.heroId].push(picked.skinId);
            drops.push({
              kind: 'skin',
              rarity,
              title: picked.title,
              subtitle: 'Новый костюм героя!',
              icon: picked.icon,
              heroId: picked.heroId,
              skinId: picked.skinId,
              isDuplicateSkin: false,
            });
            continue;
          }
          const comp = rarity === 'mythic' ? 350 : rarity === 'legendary' ? 220 : 120;
          nextStars += comp;
          drops.push({
            kind: 'crystals',
            rarity,
            title: `+${comp} кристаллов`,
            subtitle: 'Повтор костюма → возврат 💎',
            icon: '/assets/ui/icon_gem.png',
            amount: comp,
            isDuplicateSkin: true,
          });
          continue;
        }
      }

      const pool = SERVER_ITEMS.filter((it) => it.rarity === rarity);
      const picked = pool[Math.floor(Math.random() * pool.length)] || SERVER_ITEMS[0];
      const owned = {
        uid: `srv-${Date.now()}-${i}-${Math.floor(Math.random() * 100000)}`,
        itemId: picked.id,
        upgradeLevel: 0,
      };
      inventory.push(owned);
      drops.push({
        kind: 'item',
        rarity: picked.rarity,
        title: picked.name,
        subtitle: picked.slot,
        icon: picked.icon,
        item: owned,
      });
    }

    const nextRpg = {
      ...rpgState,
      inventory,
      unlockedSkins,
      tickets: nextTickets,
      pityEpic,
      pityLegendary,
    };

    const nextBoosters: BoostersInventory = {
      hammer: Number(profile.boosters_json?.hammer ?? 0),
      glove: Number(profile.boosters_json?.glove ?? 0),
      shuffle: Number(profile.boosters_json?.shuffle ?? 0),
      rpg: nextRpg,
    };
    const nextVersion = profile.save_version + 1;

    const fallbackProfile = {
      ...profile,
      stars: nextStars,
      boosters_json: nextBoosters,
      save_version: nextVersion,
      updated_at: nowIso,
    };

    if (initial.dbSchemaPending) {
      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: fallbackProfile,
        drops,
        rpg: nextRpg,
        dbSchemaPending: true,
        serverTime: nowIso,
      });
    }

    const { data: saved, error: updErr } = await supabase
      .from('game_profiles')
      .update({
        stars: nextStars,
        boosters_json: nextBoosters,
        save_version: nextVersion,
        updated_at: nowIso,
      })
      .eq('user_id', userRecord.id)
      .select('*')
      .single();

    return res.status(200).json({
      ok: true,
      user: userRecord,
      profile: updErr || !saved ? fallbackProfile : saved,
      drops,
      rpg: nextRpg,
      dbSchemaPending: Boolean(updErr && isSchemaMissingError(updErr)),
      serverTime: nowIso,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'RPG request failed';
    return res.status(500).json({ ok: false, error: message });
  }
}
