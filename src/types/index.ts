export type UserRole = 'participant' | 'creator' | 'admin';

export type ThemeMode = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';

export type TabId = 'home' | 'giveaways' | 'create' | 'profile';
export type GiveawayFilter = 'all' | 'active' | 'mine' | 'ended';
export type GiveawayStatus = 'active' | 'ended' | 'draft' | 'cancelled';

export type ProductType =
  | 'pro_monthly'
  | 'creator_standard'
  | 'creator_pro_pack'
  | 'featured_boost';

export type PaymentProvider = 'telegram_stars' | 'sbp';

export interface UserProfile {
  id: string;
  telegram_id: number;
  username: string | null;
  first_name: string;
  photo_url: string | null;
  role: UserRole;
  bonus_tickets: number;
  is_pro: boolean;
  pro_until: string | null;
  creator_credits: number;
  created_at: string;
}

export interface SponsorChannel {
  id: string;
  title: string;
  username: string;
  chat_id: string;
  url: string;
  subscribed?: boolean;
  missing?: boolean;
  checkError?: string;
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
  creatorTelegramId: number | null;
  creatorName: string;
  creatorUsername: string | null;
  title: string;
  description: string;
  image_url: string;
  channels: SponsorChannel[];
  ends_at: string;
  winners_count: number;
  allow_referrals: boolean;
  is_featured: boolean;
  is_pro_only: boolean;
  use_parallax: boolean;
  status: GiveawayStatus;
  created_at: string;
  participantsCount: number;
  totalTickets: number;
  userJoined: boolean;
  userTickets: number;
  userReferrals: number;
  winners: GiveawayWinner[];
}

export interface GiveawayDraft {
  title: string;
  description: string;
  image_url: string;
  channels: Array<{
    id: string;
    title: string;
    chat_id: string;
  }>;
  allow_referrals: boolean;
  is_pro_only?: boolean;
  use_parallax?: boolean;
  ends_at: string;
  winners_count: number;
}

export interface ChannelCheckStatus {
  id: string;
  title: string;
  username: string;
  chat_id: string;
  url: string;
  subscribed: boolean;
  status?: string;
  error?: string;
}

export interface HumanChallengeOption {
  id: string;
  emoji: string;
  label: string;
}

export interface HumanChallengePayload {
  targetId: string;
  targetEmoji: string;
  targetLabel: string;
  options: HumanChallengeOption[];
  challengeToken: string;
  minHoldMs: number;
}

export interface JoinGiveawayResult {
  ok: boolean;
  joined: boolean;
  alreadyJoined?: boolean;
  needsChallenge?: boolean;
  challenge?: HumanChallengePayload;
  missingChannels?: ChannelCheckStatus[];
  channelStatuses?: ChannelCheckStatus[];
  entry?: {
    id: string;
    tickets_count: number;
  };
  error?: string;
  code?: string;
}

export interface CreateGiveawayResult {
  giveawayId: string;
  shareUrl: string;
}

export interface WheelStatusResponse {
  ok: boolean;
  referralsCount: number;
  referralsPerSpin: number;
  availableSpins: number;
  totalSpinsUsed: number;
  bonusTickets: number;
}

export interface WheelSpinResult {
  ok: boolean;
  sectorIndex: number;
  rewardTickets: number;
  availableSpins: number;
  bonusTickets: number;
  referralsCount: number;
  referralsPerSpin: number;
}

export interface CheckoutResult {
  ok: boolean;
  provider: PaymentProvider;
  paymentId: string;
  invoiceUrl?: string;
  confirmationUrl?: string;
}

export interface GiveawayParticipant {
  id: string;
  userId: string;
  telegramId: number;
  firstName: string;
  username: string | null;
  photoUrl: string | null;
  ticketsCount: number;
  referralsBrought: number;
  isWinner: boolean;
  isHumanVerified: boolean;
  trustScore: number;
  createdAt: string;
}

export interface ParticipantsListResponse {
  ok: boolean;
  totalParticipants: number;
  totalTickets: number;
  verifiedCount: number;
  participants: GiveawayParticipant[];
}

export interface StartAppPayload {
  giveawayId: string;
  referrerTelegramId: number | null;
}

export interface ToastMessage {
  id: string;
  text: string;
  variant: 'success' | 'info' | 'warning';
}

export type SupportCategory =
  | 'question'
  | 'payment'
  | 'partnership'
  | 'bug'
  | 'idea';

export interface SupportMessageRecord {
  id: string;
  user_id: string | null;
  telegram_id: number;
  username: string | null;
  first_name: string;
  category: SupportCategory | string;
  message: string;
  status: 'open' | 'replied' | 'closed';
  admin_reply: string | null;
  created_at: string;
  replied_at: string | null;
}

export interface WebhookInfoSummary {
  ok: boolean;
  url: string;
  pendingUpdateCount: number;
  lastErrorMessage: string | null;
  allowedUpdates: string[];
}

export interface AdminGiveawayRow {
  id: string;
  title: string;
  status: string;
  endsAt: string;
  winnersCount: number;
  isFeatured: boolean;
  isProOnly: boolean;
  useParallax: boolean;
  participantsCount: number;
  creatorName: string;
  creatorUsername: string | null;
  createdAt: string;
}

export interface AdminPaymentRow {
  id: string;
  provider: string;
  productType: string;
  amount: number;
  currency: string;
  status: string;
  buyerName: string;
  buyerUsername: string | null;
  buyerTelegramId: number | null;
  createdAt: string;
  paidAt: string | null;
}

export interface AdminOverviewResponse {
  ok: boolean;
  stats: {
    totalUsers: number;
    proUsers: number;
    totalGiveaways: number;
    activeGiveaways: number;
    totalEntries: number;
    openSupport: number;
    totalStarsRevenue: number;
    totalRubRevenue: number;
  };
  webhook: WebhookInfoSummary;
  expectedWebhookUrl: string;
  users: UserProfile[];
  giveaways: AdminGiveawayRow[];
  payments: AdminPaymentRow[];
  supportMessages: SupportMessageRecord[];
}
