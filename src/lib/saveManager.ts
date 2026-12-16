import { MANSION_ROOMS } from '../data/rooms';
import type {
  CloudSaveEnvelope,
  CloudStorageSource,
  GameProfile,
  PlayerUser,
  RoomStateRecord,
} from '../types/game';
import { tgCloudGetItem, tgCloudSetItem } from './telegram';

const CLOUD_SAVE_KEY = 'aura_home_save_v1';

export interface BackendAuthSyncResponse {
  ok: boolean;
  user: PlayerUser;
  profile: GameProfile;
  rooms: RoomStateRecord[];
  dbSchemaPending?: boolean;
  serverTime?: string;
  error?: string;
}

export function createDefaultGuestEnvelope(
  partialUser?: Partial<PlayerUser> | null
): CloudSaveEnvelope {
  const nowIso = new Date().toISOString();
  const userId = partialUser?.id || 'guest-local';
  const telegramId = partialUser?.telegram_id ?? null;

  return {
    version: 1,
    savedAt: nowIso,
    telegramId,
    profile: {
      user_id: userId,
      telegram_id: telegramId ?? 0,
      current_level: 1,
      stars: 3,
      coins: 500,
      lives: 5,
      lives_updated_at: nowIso,
      active_room_id: 'living_room',
      boosters_json: { hammer: 2, glove: 2, shuffle: 2 },
      settings_json: { sound: true, music: true, haptics: true },
      save_version: 1,
      updated_at: nowIso,
    },
    rooms: MANSION_ROOMS.map((room, idx) => ({
      id: `local-${room.id}`,
      user_id: userId,
      room_id: room.id,
      unlocked: idx === 0,
      completed: false,
      slots_json: {},
      updated_at: nowIso,
    })),
  };
}

export async function loadFromTelegramCloud(): Promise<{
  envelope: CloudSaveEnvelope | null;
  source: CloudStorageSource;
}> {
  const { value, source } = await tgCloudGetItem(CLOUD_SAVE_KEY);
  if (!value) {
    return { envelope: null, source };
  }
  try {
    const parsed = JSON.parse(value) as CloudSaveEnvelope;
    if (!parsed?.profile || !Array.isArray(parsed?.rooms)) {
      return { envelope: null, source };
    }
    return { envelope: parsed, source };
  } catch {
    return { envelope: null, source };
  }
}

export async function writeToTelegramCloud(
  envelope: CloudSaveEnvelope
): Promise<CloudStorageSource> {
  const payload = JSON.stringify(envelope);
  return tgCloudSetItem(CLOUD_SAVE_KEY, payload);
}

async function postJson<T>(
  url: string,
  body: Record<string, unknown>
): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json: (T & { ok?: boolean; error?: string }) | null = null;
  if (text) {
    try {
      json = JSON.parse(text) as T & { ok?: boolean; error?: string };
    } catch {
      json = null;
    }
  }
  if (!json || !res.ok || json.ok === false) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  return json;
}

export interface BackendLevelResponse extends BackendAuthSyncResponse {
  reward?: {
    stars: number;
    coins: number;
  };
}

export async function authenticateGameBackend(
  initData: string
): Promise<BackendAuthSyncResponse> {
  return postJson<BackendAuthSyncResponse>('/api/auth', { initData });
}

export async function startLevelOnBackend(
  initData: string,
  levelNumber: number
): Promise<BackendLevelResponse> {
  return postJson<BackendLevelResponse>('/api/level', {
    initData,
    action: 'start',
    levelNumber,
  });
}

export async function completeLevelOnBackend(
  initData: string,
  payload: {
    levelNumber: number;
    won: boolean;
    movesLeft: number;
    score: number;
  }
): Promise<BackendLevelResponse> {
  return postJson<BackendLevelResponse>('/api/level', {
    initData,
    action: 'complete',
    levelNumber: payload.levelNumber,
    won: payload.won,
    movesLeft: payload.movesLeft,
    score: payload.score,
  });
}

export async function useBoosterOnBackend(
  initData: string,
  booster: 'hammer' | 'glove' | 'shuffle'
): Promise<BackendLevelResponse> {
  return postJson<BackendLevelResponse>('/api/level', {
    initData,
    action: 'use_booster',
    booster,
  });
}

export async function renovateSlotOnBackend(
  initData: string,
  payload: {
    roomId: string;
    slotId: string;
    styleId: string;
    costStars: number;
  }
): Promise<BackendLevelResponse> {
  return postJson<BackendLevelResponse>('/api/level', {
    initData,
    action: 'renovate',
    roomId: payload.roomId,
    slotId: payload.slotId,
    styleId: payload.styleId,
    costStars: payload.costStars,
  });
}

export async function syncGameWithBackend(
  initData: string,
  action: 'load' | 'save',
  envelope?: CloudSaveEnvelope
): Promise<BackendAuthSyncResponse> {
  return postJson<BackendAuthSyncResponse>('/api/sync', {
    initData,
    action,
    clientState: envelope
      ? {
          active_room_id: envelope.profile.active_room_id,
          settings_json: envelope.profile.settings_json,
          save_version: envelope.profile.save_version,
          rooms: envelope.rooms.map((r) => ({
            room_id: r.room_id,
            slots_json: r.slots_json,
          })),
        }
      : undefined,
  });
}

export async function buyCoinShopItemOnBackend(
  initData: string,
  itemId: string
): Promise<BackendLevelResponse> {
  return postJson<BackendLevelResponse>('/api/shop', {
    initData,
    action: 'buy_coins',
    itemId,
  });
}

export async function createStarsInvoiceOnBackend(
  initData: string,
  itemId: string
): Promise<{ ok: boolean; invoiceUrl: string }> {
  return postJson<{ ok: boolean; invoiceUrl: string }>('/api/shop', {
    initData,
    action: 'create_stars_invoice',
    itemId,
  });
}

export async function claimStarsPurchaseOnBackend(
  initData: string,
  itemId: string
): Promise<BackendLevelResponse> {
  return postJson<BackendLevelResponse>('/api/shop', {
    initData,
    action: 'claim_stars_purchase',
    itemId,
  });
}
