export type UserRole = 'participant' | 'creator' | 'admin';

export type ThemeMode = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';

export type TabId = 'home' | 'giveaways' | 'create' | 'profile';
export type GiveawayFilter = 'all' | 'active' | 'mine' | 'ended';
export type GiveawayStatus = 'active' | 'ended' | 'draft' | 'cancelled';

export interface UserProfile {
  id: string;
  telegram_id: number;
  username: string | null;
  first_name: string;
  photo_url: string | null;
  role: UserRole;
  created_at: string;
}

export interface SponsorChannel {
  id: string;
  title: string;
  username: string;
  url: string;
  subscribed: boolean;
}

export interface GiveawayWinner {
  userId: string;
  firstName: string;
  username: string | null;
  tickets: number;
  pickedAt: string;
}

export interface Giveaway {
  id: string;
  creator_id: string;
  creatorName: string;
  creatorUsername: string;
  title: string;
  description: string;
  image_url: string;
  channels: SponsorChannel[];
  ends_at: string;
  winners_count: number;
  allow_referrals: boolean;
  status: GiveawayStatus;
  created_at: string;
  participantsCount: number;
  totalTickets: number;
  userJoined: boolean;
  userTickets: number;
  userReferrals: number;
  winners: GiveawayWinner[];
  drawHash?: string;
}

export interface GiveawayDraft {
  title: string;
  description: string;
  image_url: string;
  channels: Array<{
    id: string;
    title: string;
    username: string;
  }>;
  allow_referrals: boolean;
  ends_at: string;
  winners_count: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  variant: 'success' | 'info' | 'warning';
}
