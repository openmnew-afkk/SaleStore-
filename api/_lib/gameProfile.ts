import type { SupabaseClient } from '@supabase/supabase-js';
import type { DbUserRecord } from './telegramAuth.js';

export const MAX_LIVES = 5;
export const LIFE_REGEN_MS = 20 * 60 * 1000;
export const MAX_HEIST_ENERGY = 50;
export const HEIST_ENERGY_REGEN_MS = 4 * 60 * 1000;
export const DEFAULT_ROOM_IDS = ['living_room', 'bedroom', 'conservatory'] as const;

export interface BoostersInventory {
  hammer: number;
  glove: number;
  shuffle: number;
  rpg?: Record<string, unknown>;
  heist?: Record<string, unknown>;
}

export interface GameSettings {
  sound: boolean;
  music: boolean;
  haptics: boolean;
}

export interface DbGameProfile {
  user_id: string;
  telegram_id: number;
  current_level: number;
  stars: number;
  coins: number;
  lives: number;
  lives_updated_at: string;
  active_room_id: string;
  boosters_json: BoostersInventory;
  settings_json: GameSettings;
  save_version: number;
  updated_at: string;
}

export interface RoomSlotState {
  activeStyle: string | null;
  unlockedStyles: string[];
}

export interface DbRoomState {
  id: string;
  user_id: string;
  room_id: string;
  unlocked: boolean;
  completed: boolean;
  slots_json: Record<string, RoomSlotState>;
  updated_at: string;
}

export function buildDefaultGameProfile(user: DbUserRecord): DbGameProfile {
  const nowIso = new Date().toISOString();
  return {
    user_id: user.id,
    telegram_id: user.telegram_id,
    current_level: 1,
    stars: 250,
    coins: 1200,
    lives: MAX_HEIST_ENERGY,
    lives_updated_at: nowIso,
    active_room_id: 'living_room',
    boosters_json: { hammer: 2, glove: 2, shuffle: 2 },
    settings_json: { sound: true, music: true, haptics: true },
    save_version: 1,
    updated_at: nowIso,
  };
}

export function buildDefaultRooms(userId: string): DbRoomState[] {
  const nowIso = new Date().toISOString();
  return DEFAULT_ROOM_IDS.map((roomId, idx) => ({
    id: `local-${roomId}`,
    user_id: userId,
    room_id: roomId,
    unlocked: idx === 0,
    completed: false,
    slots_json: {},
    updated_at: nowIso,
  }));
}

export function computeRegeneratedLives(
  lives: number,
  livesUpdatedAt: string
): { lives: number; livesUpdatedAt: string; changed: boolean } {
  const safeLives = Math.max(0, Math.min(MAX_LIVES, Math.trunc(lives)));
  if (safeLives >= MAX_LIVES) {
    return {
      lives: MAX_LIVES,
      livesUpdatedAt,
      changed: safeLives !== lives,
    };
  }

  const lastMs = new Date(livesUpdatedAt).getTime();
  if (!Number.isFinite(lastMs)) {
    return {
      lives: safeLives,
      livesUpdatedAt: new Date().toISOString(),
      changed: true,
    };
  }

  const elapsed = Math.max(0, Date.now() - lastMs);
  const gained = Math.floor(elapsed / LIFE_REGEN_MS);
  if (gained <= 0) {
    return { lives: safeLives, livesUpdatedAt, changed: false };
  }

  const nextLives = Math.min(MAX_LIVES, safeLives + gained);
  const nextUpdatedAt =
    nextLives >= MAX_LIVES
      ? new Date().toISOString()
      : new Date(lastMs + gained * LIFE_REGEN_MS).toISOString();

  return {
    lives: nextLives,
    livesUpdatedAt: nextUpdatedAt,
    changed: true,
  };
}

export function computeRegeneratedHeistEnergy(
  energy: number,
  updatedAt: string
): { energy: number; updatedAt: string; changed: boolean } {
  const safeEnergy = Math.max(0, Math.trunc(energy));
  // Allow overflow above MAX_HEIST_ENERGY (from purchases/wins) without clamping down!
  if (safeEnergy >= MAX_HEIST_ENERGY) {
    return { energy: safeEnergy, updatedAt, changed: safeEnergy !== energy };
  }

  const lastMs = new Date(updatedAt).getTime();
  if (!Number.isFinite(lastMs)) {
    return { energy: safeEnergy, updatedAt: new Date().toISOString(), changed: true };
  }

  const elapsed = Math.max(0, Date.now() - lastMs);
  const gained = Math.floor(elapsed / HEIST_ENERGY_REGEN_MS);
  if (gained <= 0) {
    return { energy: safeEnergy, updatedAt, changed: false };
  }

  const nextEnergy = Math.min(MAX_HEIST_ENERGY, safeEnergy + gained);
  const nextUpdatedAt =
    nextEnergy >= MAX_HEIST_ENERGY
      ? new Date().toISOString()
      : new Date(lastMs + gained * HEIST_ENERGY_REGEN_MS).toISOString();

  return { energy: nextEnergy, updatedAt: nextUpdatedAt, changed: true };
}

export function isSchemaMissingError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = err.code || '';
  const msg = (err.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache')
  );
}

export async function ensureGameProfileAndRooms(
  supabase: SupabaseClient,
  user: DbUserRecord
): Promise<{
  profile: DbGameProfile;
  rooms: DbRoomState[];
  dbSchemaPending: boolean;
}> {
  const { data: existingProfile, error: profErr } = await supabase
    .from('game_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (profErr) {
    if (isSchemaMissingError(profErr)) {
      return {
        profile: buildDefaultGameProfile(user),
        rooms: buildDefaultRooms(user.id),
        dbSchemaPending: true,
      };
    }
    throw new Error(profErr.message);
  }

  let profile: DbGameProfile;

  if (!existingProfile) {
    const defaults = buildDefaultGameProfile(user);
    const { data: created, error: insertErr } = await supabase
      .from('game_profiles')
      .insert({
        user_id: user.id,
        telegram_id: user.telegram_id,
        current_level: defaults.current_level,
        stars: defaults.stars,
        coins: defaults.coins,
        lives: defaults.lives,
        lives_updated_at: defaults.lives_updated_at,
        active_room_id: defaults.active_room_id,
        boosters_json: defaults.boosters_json,
        settings_json: defaults.settings_json,
        save_version: defaults.save_version,
      })
      .select('*')
      .single();

    if (insertErr || !created) {
      if (isSchemaMissingError(insertErr)) {
        return {
          profile: defaults,
          rooms: buildDefaultRooms(user.id),
          dbSchemaPending: true,
        };
      }
      throw new Error(insertErr?.message ?? 'Failed to initialize game profile');
    }
    profile = created as DbGameProfile;
  } else {
    profile = existingProfile as DbGameProfile;
  }

  const regen = computeRegeneratedHeistEnergy(profile.lives, profile.lives_updated_at);
  if (regen.changed) {
    const { data: updatedProf } = await supabase
      .from('game_profiles')
      .update({
        lives: regen.energy,
        lives_updated_at: regen.updatedAt,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (updatedProf) {
      profile = updatedProf as DbGameProfile;
    } else {
      profile = {
        ...profile,
        lives: regen.energy,
        lives_updated_at: regen.updatedAt,
      };
    }
  }

  const { data: existingRooms, error: roomsErr } = await supabase
    .from('game_room_states')
    .select('*')
    .eq('user_id', user.id);

  if (roomsErr) {
    if (isSchemaMissingError(roomsErr)) {
      return {
        profile,
        rooms: buildDefaultRooms(user.id),
        dbSchemaPending: true,
      };
    }
    throw new Error(roomsErr.message);
  }

  const existingById = new Map<string, DbRoomState>();
  for (const row of (existingRooms || []) as DbRoomState[]) {
    existingById.set(row.room_id, row);
  }

  const missingDefaults = DEFAULT_ROOM_IDS.filter(
    (roomId) => !existingById.has(roomId)
  ).map((roomId) => ({
    user_id: user.id,
    room_id: roomId,
    unlocked: roomId === 'living_room',
    completed: false,
    slots_json: {},
  }));

  if (missingDefaults.length > 0) {
    const { data: insertedRooms } = await supabase
      .from('game_room_states')
      .insert(missingDefaults)
      .select('*');

    for (const row of (insertedRooms || []) as DbRoomState[]) {
      existingById.set(row.room_id, row);
    }
  }

  const orderedRooms = DEFAULT_ROOM_IDS.map(
    (roomId) =>
      existingById.get(roomId) ||
      buildDefaultRooms(user.id).find((r) => r.room_id === roomId)!
  );

  return {
    profile,
    rooms: orderedRooms,
    dbSchemaPending: false,
  };
}
