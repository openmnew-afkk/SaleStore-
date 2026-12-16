export type UserRole = 'participant' | 'creator' | 'admin';

export interface PlayerUser {
  id: string;
  telegram_id: number;
  username: string | null;
  first_name: string;
  photo_url: string | null;
  role: UserRole;
  created_at: string;
}

export interface BoostersInventory {
  hammer: number;
  glove: number;
  shuffle: number;
}

export interface GameSettings {
  sound: boolean;
  music: boolean;
  haptics: boolean;
}

export interface GameProfile {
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

export interface RoomStateRecord {
  id: string;
  user_id: string;
  room_id: string;
  unlocked: boolean;
  completed: boolean;
  slots_json: Record<string, RoomSlotState>;
  updated_at: string;
}

export interface FurnitureStyleOption {
  id: string;
  name: string;
  paletteLabel: string;
  accentHex: string;
  costStars: number;
  altCoins: number;
  spriteUrl?: string;
}

export interface RoomSlotBlueprint {
  id: string;
  title: string;
  order: number;
  styles: [FurnitureStyleOption, FurnitureStyleOption, FurnitureStyleOption];
}

export interface RoomBlueprint {
  id: 'living_room' | 'bedroom' | 'conservatory';
  order: number;
  title: string;
  subtitle: string;
  unlockRequirementText: string;
  beforeImage?: string;
  afterImages?: {
    neo?: string;
    scandi?: string;
    luxe?: string;
  };
  slots: RoomSlotBlueprint[];
}

export interface Match3SpriteItem {
  id: string;
  label: string;
  kind: 'gem' | 'booster' | 'blocker';
  src: string;
}

export type CloudStorageSource = 'telegram_cloud' | 'local_fallback';

export type SyncStatus =
  | 'initializing'
  | 'synced'
  | 'syncing'
  | 'cloud_only'
  | 'error';

export interface CloudSaveEnvelope {
  version: number;
  savedAt: string;
  telegramId: number | null;
  profile: GameProfile;
  rooms: RoomStateRecord[];
}
