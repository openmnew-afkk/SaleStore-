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

export interface GameSettings {
  sound: boolean;
  music: boolean;
  haptics: boolean;
}

export type CloudStorageSource = 'telegram_cloud' | 'local_fallback';
