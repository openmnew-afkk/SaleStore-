import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  DEFAULT_ROOM_IDS,
  ensureGameProfileAndRooms,
  isSchemaMissingError,
  MAX_LIVES,
  type BoostersInventory,
  type RoomSlotState,
} from './_lib/gameProfile.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from './_lib/telegramAuth.js';

type LevelAction = 'start' | 'complete' | 'use_booster' | 'renovate';
type BoosterKey = keyof BoostersInventory;

interface LevelRequestBody {
  initData?: unknown;
  action?: unknown;
  levelNumber?: unknown;
  won?: unknown;
  movesLeft?: unknown;
  score?: unknown;
  booster?: unknown;
  roomId?: unknown;
  slotId?: unknown;
  styleId?: unknown;
  costStars?: unknown;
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
    body.action === 'use_booster' ||
    body.action === 'renovate'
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

    if (action === 'renovate') {
      const roomId = typeof body.roomId === 'string' ? body.roomId : '';
      const slotId = typeof body.slotId === 'string' ? body.slotId.trim() : '';
      const styleId = typeof body.styleId === 'string' ? body.styleId.trim() : '';

      const validRoomSet = new Set<string>(DEFAULT_ROOM_IDS);
      if (!validRoomSet.has(roomId) || !slotId || !styleId) {
        return res.status(400).json({ ok: false, error: 'Неверные параметры зоны ремонта' });
      }

      const roomIdx = initial.rooms.findIndex((r) => r.room_id === roomId);
      const targetRoom = initial.rooms[roomIdx];
      if (!targetRoom || !targetRoom.unlocked) {
        return res.status(400).json({ ok: false, error: 'Комната ещё не открыта' });
      }

      const existingSlots = targetRoom.slots_json || {};
      const existingSlot: RoomSlotState = existingSlots[slotId] || {
        activeStyle: null,
        unlockedStyles: [],
      };
      const alreadyUnlocked = existingSlot.unlockedStyles.includes(styleId);
      const rawCost = Number(body.costStars);
      const requestedCost = alreadyUnlocked
        ? 0
        : Number.isFinite(rawCost)
        ? Math.max(1, Math.min(5, Math.trunc(rawCost)))
        : 1;

      const isAdmin = userRecord.role === 'admin';
      if (profile.stars < requestedCost && !isAdmin) {
        return res.status(400).json({
          ok: false,
          error: `Недостаточно звёзд! Нужно ещё ${requestedCost - profile.stars} ⭐`,
          profile,
        });
      }

      const actualSpend = Math.min(profile.stars, requestedCost);
      const nextStars = profile.stars - actualSpend;
      const nextSaveVersion = profile.save_version + 1;

      const nextSlotState: RoomSlotState = {
        activeStyle: styleId,
        unlockedStyles: alreadyUnlocked
          ? existingSlot.unlockedStyles
          : [...existingSlot.unlockedStyles, styleId],
      };

      const nextSlotsJson: Record<string, RoomSlotState> = {
        ...existingSlots,
        [slotId]: nextSlotState,
      };
      const completedZones = Object.keys(nextSlotsJson).filter((k) =>
        Boolean(nextSlotsJson[k]?.activeStyle)
      ).length;
      const roomCompleted = completedZones >= 7;

      const updatedRooms = initial.rooms.map((r) => ({ ...r }));
      updatedRooms[roomIdx] = {
        ...targetRoom,
        completed: roomCompleted,
        slots_json: nextSlotsJson,
        updated_at: nowIso,
      };

      const nextRoomMap: Record<string, string> = {
        living_room: 'bedroom',
        bedroom: 'conservatory',
      };
      const nextUnlockId = roomCompleted ? nextRoomMap[roomId] : undefined;
      if (nextUnlockId) {
        const unlockIdx = updatedRooms.findIndex((r) => r.room_id === nextUnlockId);
        if (unlockIdx >= 0 && !updatedRooms[unlockIdx].unlocked) {
          updatedRooms[unlockIdx] = {
            ...updatedRooms[unlockIdx],
            unlocked: true,
            updated_at: nowIso,
          };
        }
      }

      const fallbackProfile = {
        ...profile,
        stars: nextStars,
        save_version: nextSaveVersion,
        updated_at: nowIso,
      };

      if (initial.dbSchemaPending) {
        return res.status(200).json({
          ok: true,
          user: userRecord,
          profile: fallbackProfile,
          rooms: updatedRooms,
          dbSchemaPending: true,
          serverTime: nowIso,
        });
      }

      const { data: savedProf, error: profUpdErr } = await supabase
        .from('game_profiles')
        .update({
          stars: nextStars,
          save_version: nextSaveVersion,
          updated_at: nowIso,
        })
        .eq('user_id', userRecord.id)
        .select('*')
        .single();

      if (profUpdErr && isSchemaMissingError(profUpdErr)) {
        return res.status(200).json({
          ok: true,
          user: userRecord,
          profile: fallbackProfile,
          rooms: updatedRooms,
          dbSchemaPending: true,
          serverTime: nowIso,
        });
      }

      const { data: savedRoom } = await supabase
        .from('game_room_states')
        .update({
          slots_json: nextSlotsJson,
          completed: roomCompleted,
          updated_at: nowIso,
        })
        .eq('user_id', userRecord.id)
        .eq('room_id', roomId)
        .select('*')
        .single();

      if (savedRoom) {
        updatedRooms[roomIdx] = savedRoom as (typeof updatedRooms)[number];
      }

      if (nextUnlockId) {
        const { data: unlockedRow } = await supabase
          .from('game_room_states')
          .update({ unlocked: true, updated_at: nowIso })
          .eq('user_id', userRecord.id)
          .eq('room_id', nextUnlockId)
          .select('*')
          .single();

        if (unlockedRow) {
          const uIdx = updatedRooms.findIndex((r) => r.room_id === nextUnlockId);
          if (uIdx >= 0) {
            updatedRooms[uIdx] = unlockedRow as (typeof updatedRooms)[number];
          }
        }
      }

      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: savedProf || fallbackProfile,
        rooms: updatedRooms,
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
      const isSuperBoss = safeLevel >= 40 && safeLevel % 10 === 0;
      const isHard =
        (safeLevel % 10 === 0 && safeLevel < 40) ||
        (safeLevel >= 35 && safeLevel % 10 === 5);
      const starsEarned = isSuperBoss ? 3 : isHard ? 2 : 1;
      const coinsEarned = isSuperBoss
        ? Math.min(340, 160 + Math.min(15, safeMovesLeft) * 8)
        : isHard
        ? Math.min(240, 95 + Math.min(15, safeMovesLeft) * 7)
        : Math.min(160, 45 + Math.min(15, safeMovesLeft) * 5);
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
