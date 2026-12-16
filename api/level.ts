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

type LevelAction = 'start' | 'complete' | 'use_booster';
type BoosterKey = keyof BoostersInventory;

interface LevelRequestBody {
  initData?: unknown;
  action?: unknown;
  levelNumber?: unknown;
  won?: unknown;
  movesLeft?: unknown;
  score?: unknown;
  booster?: unknown;
}

const VALID_BOOSTERS = new Set<BoosterKey>(['hammer', 'glove', 'shuffle']);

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

  let body: LevelRequestBody;
  try {
    body = parseJsonBody<LevelRequestBody>(req);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  const action: LevelAction | null =
    body.action === 'start' ||
    body.action === 'complete' ||
    body.action === 'use_booster'
      ? body.action
      : null;

  if (!action) {
    return res.status(400).json({ ok: false, error: 'Unsupported level action' });
  }

  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    const supabase = getSupabaseAdmin();
    const userRecord = await upsertTelegramUser(supabase, verified.user);
    const initial = await ensureGameProfileAndRooms(supabase, userRecord);
    const profile = initial.profile;
    const nowIso = new Date().toISOString();

    if (action === 'start') {
      if (profile.lives <= 0 && userRecord.role !== 'admin') {
        return res.status(400).json({
          ok: false,
          error: 'Недостаточно жизней. Подождите восстановления!',
          profile,
        });
      }

      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile,
        rooms: initial.rooms,
        dbSchemaPending: initial.dbSchemaPending,
        serverTime: nowIso,
      });
    }

    if (action === 'use_booster') {
      const booster =
        typeof body.booster === 'string' &&
        VALID_BOOSTERS.has(body.booster as BoosterKey)
          ? (body.booster as BoosterKey)
          : null;

      if (!booster) {
        return res.status(400).json({ ok: false, error: 'Invalid booster type' });
      }

      const currentCount = Number(profile.boosters_json?.[booster] ?? 0);
      if (currentCount <= 0 && userRecord.role !== 'admin') {
        return res.status(400).json({
          ok: false,
          error: 'Этот бустер закончился',
          profile,
        });
      }

      const nextBoosters: BoostersInventory = {
        hammer: Number(profile.boosters_json?.hammer ?? 0),
        glove: Number(profile.boosters_json?.glove ?? 0),
        shuffle: Number(profile.boosters_json?.shuffle ?? 0),
      };
      if (currentCount > 0) {
        nextBoosters[booster] = Math.max(0, currentCount - 1);
      }

      const nextSaveVersion = profile.save_version + 1;

      if (initial.dbSchemaPending) {
        return res.status(200).json({
          ok: true,
          user: userRecord,
          profile: {
            ...profile,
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
        throw new Error(updErr?.message ?? 'Failed to update booster count');
      }

      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: updatedProfile,
        rooms: initial.rooms,
        dbSchemaPending: false,
        serverTime: nowIso,
      });
    }

    // action === 'complete'
    const won = body.won === true;
    const rawLevel = Number(body.levelNumber);
    const safeLevel = Number.isFinite(rawLevel)
      ? Math.max(1, Math.trunc(rawLevel))
      : profile.current_level;

    const rawMovesLeft = Number(body.movesLeft);
    const safeMovesLeft = Number.isFinite(rawMovesLeft)
      ? Math.max(0, Math.min(40, Math.trunc(rawMovesLeft)))
      : 0;

    if (won) {
      const isHard = safeLevel % 5 === 0;
      const starsEarned = isHard ? 2 : 1;
      const coinsEarned = Math.min(450, 50 + Math.min(30, safeMovesLeft) * 10);
      const nextLevel =
        safeLevel === profile.current_level
          ? profile.current_level + 1
          : profile.current_level;
      const nextStars = profile.stars + starsEarned;
      const nextCoins = profile.coins + coinsEarned;
      const nextSaveVersion = profile.save_version + 1;

      if (initial.dbSchemaPending) {
        return res.status(200).json({
          ok: true,
          user: userRecord,
          profile: {
            ...profile,
            current_level: nextLevel,
            stars: nextStars,
            coins: nextCoins,
            save_version: nextSaveVersion,
            updated_at: nowIso,
          },
          rooms: initial.rooms,
          reward: { stars: starsEarned, coins: coinsEarned },
          dbSchemaPending: true,
          serverTime: nowIso,
        });
      }

      const { data: updatedProfile, error: updErr } = await supabase
        .from('game_profiles')
        .update({
          current_level: nextLevel,
          stars: nextStars,
          coins: nextCoins,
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
            current_level: nextLevel,
            stars: nextStars,
            coins: nextCoins,
            save_version: nextSaveVersion,
            updated_at: nowIso,
          },
          rooms: initial.rooms,
          reward: { stars: starsEarned, coins: coinsEarned },
          dbSchemaPending: true,
          serverTime: nowIso,
        });
      }

      if (updErr || !updatedProfile) {
        throw new Error(updErr?.message ?? 'Failed to save level victory');
      }

      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: updatedProfile,
        rooms: initial.rooms,
        reward: { stars: starsEarned, coins: coinsEarned },
        dbSchemaPending: false,
        serverTime: nowIso,
      });
    }

    // Loss handling
    const isAdmin = userRecord.role === 'admin';
    const nextLives = isAdmin ? profile.lives : Math.max(0, profile.lives - 1);
    const nextLivesUpdatedAt =
      !isAdmin && profile.lives >= MAX_LIVES && nextLives < MAX_LIVES
        ? nowIso
        : profile.lives_updated_at;
    const nextSaveVersion = profile.save_version + 1;

    if (initial.dbSchemaPending) {
      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: {
          ...profile,
          lives: nextLives,
          lives_updated_at: nextLivesUpdatedAt,
          save_version: nextSaveVersion,
          updated_at: nowIso,
        },
        rooms: initial.rooms,
        reward: { stars: 0, coins: 0 },
        dbSchemaPending: true,
        serverTime: nowIso,
      });
    }

    const { data: updatedProfile, error: updErr } = await supabase
      .from('game_profiles')
      .update({
        lives: nextLives,
        lives_updated_at: nextLivesUpdatedAt,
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
          lives: nextLives,
          lives_updated_at: nextLivesUpdatedAt,
          save_version: nextSaveVersion,
          updated_at: nowIso,
        },
        rooms: initial.rooms,
        reward: { stars: 0, coins: 0 },
        dbSchemaPending: true,
        serverTime: nowIso,
      });
    }

    if (updErr || !updatedProfile) {
      throw new Error(updErr?.message ?? 'Failed to save level loss');
    }

    return res.status(200).json({
      ok: true,
      user: userRecord,
      profile: updatedProfile,
      rooms: initial.rooms,
      reward: { stars: 0, coins: 0 },
      dbSchemaPending: false,
      serverTime: nowIso,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Level update failed';
    return res.status(401).json({ ok: false, error: message });
  }
}
