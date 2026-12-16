import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  DEFAULT_ROOM_IDS,
  ensureGameProfileAndRooms,
  isSchemaMissingError,
  type GameSettings,
  type RoomSlotState,
} from './_lib/gameProfile.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from './_lib/telegramAuth.js';

interface ClientRoomSyncPayload {
  room_id?: unknown;
  slots_json?: unknown;
}

interface SyncRequestBody {
  initData?: unknown;
  action?: unknown;
  clientState?: {
    active_room_id?: unknown;
    settings_json?: unknown;
    rooms?: unknown;
    save_version?: unknown;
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

  let body: SyncRequestBody;
  try {
    body = parseJsonBody<SyncRequestBody>(req);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  const action =
    body.action === 'load' || body.action === 'save' ? body.action : null;
  if (!action) {
    return res.status(400).json({ ok: false, error: 'Unsupported sync action' });
  }

  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    const supabase = getSupabaseAdmin();
    const userRecord = await upsertTelegramUser(supabase, verified.user);
    const initial = await ensureGameProfileAndRooms(supabase, userRecord);

    if (action === 'load' || initial.dbSchemaPending || !body.clientState) {
      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: initial.profile,
        rooms: initial.rooms,
        dbSchemaPending: initial.dbSchemaPending,
        serverTime: new Date().toISOString(),
      });
    }

    const client = body.clientState;
    const validRoomSet = new Set<string>(DEFAULT_ROOM_IDS);

    let nextActiveRoomId = initial.profile.active_room_id;
    if (
      typeof client.active_room_id === 'string' &&
      validRoomSet.has(client.active_room_id)
    ) {
      const targetRoom = initial.rooms.find(
        (r) => r.room_id === client.active_room_id
      );
      if (targetRoom?.unlocked) {
        nextActiveRoomId = client.active_room_id;
      }
    }

    const currentSettings = initial.profile.settings_json;
    const rawSettings =
      client.settings_json && typeof client.settings_json === 'object'
        ? (client.settings_json as Record<string, unknown>)
        : {};

    const nextSettings: GameSettings = {
      sound:
        typeof rawSettings.sound === 'boolean'
          ? rawSettings.sound
          : currentSettings.sound,
      music:
        typeof rawSettings.music === 'boolean'
          ? rawSettings.music
          : currentSettings.music,
      haptics:
        typeof rawSettings.haptics === 'boolean'
          ? rawSettings.haptics
          : currentSettings.haptics,
    };

    const nextSaveVersion = initial.profile.save_version + 1;
    const nowIso = new Date().toISOString();

    const { data: updatedProfile, error: updErr } = await supabase
      .from('game_profiles')
      .update({
        active_room_id: nextActiveRoomId,
        settings_json: nextSettings,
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
          ...initial.profile,
          active_room_id: nextActiveRoomId,
          settings_json: nextSettings,
          save_version: nextSaveVersion,
          updated_at: nowIso,
        },
        rooms: initial.rooms,
        dbSchemaPending: true,
        serverTime: nowIso,
      });
    }

    // Safely allow switching between ALREADY UNLOCKED furniture styles per room slot
    const nextRooms = [...initial.rooms];
    if (Array.isArray(client.rooms)) {
      for (const item of client.rooms as ClientRoomSyncPayload[]) {
        if (
          typeof item?.room_id !== 'string' ||
          !item.slots_json ||
          typeof item.slots_json !== 'object'
        ) {
          continue;
        }
        const roomIdx = nextRooms.findIndex((r) => r.room_id === item.room_id);
        if (roomIdx < 0 || !nextRooms[roomIdx].unlocked) continue;

        const existingSlots = nextRooms[roomIdx].slots_json || {};
        const incomingSlots = item.slots_json as Record<string, unknown>;
        const mergedSlots: Record<string, RoomSlotState> = { ...existingSlots };
        let roomChanged = false;

        for (const [slotId, slotVal] of Object.entries(existingSlots)) {
          const incoming = incomingSlots[slotId];
          if (!incoming || typeof incoming !== 'object') continue;
          const requestedStyle = (incoming as Record<string, unknown>)
            .activeStyle;
          if (
            typeof requestedStyle === 'string' &&
            slotVal.unlockedStyles.includes(requestedStyle) &&
            slotVal.activeStyle !== requestedStyle
          ) {
            mergedSlots[slotId] = {
              ...slotVal,
              activeStyle: requestedStyle,
            };
            roomChanged = true;
          }
        }

        if (roomChanged) {
          const { data: updRoom } = await supabase
            .from('game_room_states')
            .update({ slots_json: mergedSlots, updated_at: nowIso })
            .eq('user_id', userRecord.id)
            .eq('room_id', nextRooms[roomIdx].room_id)
            .select('*')
            .single();

          if (updRoom) {
            nextRooms[roomIdx] = updRoom as (typeof nextRooms)[number];
          }
        }
      }
    }

    return res.status(200).json({
      ok: true,
      user: userRecord,
      profile: updatedProfile || initial.profile,
      rooms: nextRooms,
      dbSchemaPending: false,
      serverTime: nowIso,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sync failed';
    return res.status(401).json({ ok: false, error: message });
  }
}
