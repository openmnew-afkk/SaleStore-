import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_COVER_URL } from './constants';
import type {
  Giveaway,
  GiveawayStatus,
  GiveawayWinner,
  SponsorChannel,
  UserProfile,
} from '../types';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabaseClient: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    })
  : null;

interface RawChannelJson {
  id?: string;
  title?: string;
  username?: string;
  chat_id?: string;
  url?: string;
}

interface RawUserJoin {
  id?: string;
  telegram_id?: number;
  first_name?: string;
  username?: string | null;
}

interface RawEntryRow {
  id: string;
  user_id: string;
  tickets_count: number;
  referred_by: string | null;
  is_winner: boolean;
  created_at: string;
  users?: RawUserJoin | RawUserJoin[] | null;
}

interface RawGiveawayRow {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  image_url: string | null;
  channels_json: RawChannelJson[] | null;
  ends_at: string;
  winners_count: number;
  allow_referrals: boolean;
  is_featured?: boolean | null;
  is_pro_only?: boolean | null;
  use_parallax?: boolean | null;
  status: GiveawayStatus;
  created_at: string;
  creator?: RawUserJoin | RawUserJoin[] | null;
  entries?: RawEntryRow[] | null;
}

function unwrapSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? val[0] ?? null : val;
}

function normalizeChannel(raw: RawChannelJson, idx: number): SponsorChannel {
  const chatId = (raw.chat_id || raw.username || '').trim();
  const cleanUsername = (raw.username || chatId)
    .replace(/^@/, '')
    .trim();
  const url =
    raw.url && /^https?:\/\//i.test(raw.url)
      ? raw.url
      : cleanUsername && !/^-?\d+$/.test(cleanUsername)
      ? `https://t.me/${cleanUsername}`
      : 'https://t.me/';

  return {
    id: raw.id || `ch-${idx + 1}`,
    title: raw.title?.trim() || (cleanUsername ? `@${cleanUsername}` : 'Канал'),
    username: cleanUsername,
    chat_id: chatId || (cleanUsername ? `@${cleanUsername}` : ''),
    url,
  };
}

function mapGiveawayRow(
  row: RawGiveawayRow,
  currentUserId?: string | null
): Giveaway {
  const creator = unwrapSingle(row.creator);
  const entries = Array.isArray(row.entries) ? row.entries : [];

  const totalTickets = entries.reduce(
    (sum, item) => sum + (Number(item.tickets_count) || 1),
    0
  );

  const userEntry = currentUserId
    ? entries.find((e) => e.user_id === currentUserId)
    : undefined;

  const userReferrals = currentUserId
    ? entries.filter((e) => e.referred_by === currentUserId).length
    : 0;

  const winners: GiveawayWinner[] = entries
    .filter((e) => e.is_winner)
    .map((e) => {
      const winnerUser = unwrapSingle(e.users);
      return {
        userId: e.user_id,
        firstName: winnerUser?.first_name || 'Победитель',
        username: winnerUser?.username ?? null,
        tickets: Number(e.tickets_count) || 1,
        pickedAt: row.ends_at,
      };
    });

  const channels = Array.isArray(row.channels_json)
    ? row.channels_json.map(normalizeChannel)
    : [];

  return {
    id: row.id,
    creator_id: row.creator_id,
    creatorTelegramId: creator?.telegram_id ?? null,
    creatorName: creator?.first_name || 'Организатор',
    creatorUsername: creator?.username ?? null,
    title: row.title,
    description: row.description || '',
    image_url: row.image_url || DEFAULT_COVER_URL,
    channels,
    ends_at: row.ends_at,
    winners_count: row.winners_count,
    allow_referrals: row.allow_referrals,
    is_featured: Boolean(row.is_featured),
    is_pro_only: Boolean(row.is_pro_only),
    use_parallax: row.use_parallax !== false,
    status: row.status,
    created_at: row.created_at,
    participantsCount: entries.length,
    totalTickets,
    userJoined: Boolean(userEntry),
    userTickets: userEntry ? Number(userEntry.tickets_count) || 1 : 0,
    userReferrals,
    winners,
  };
}

const GIVEAWAY_SELECT_QUERY = `
  id,
  creator_id,
  title,
  description,
  image_url,
  channels_json,
  ends_at,
  winners_count,
  allow_referrals,
  is_featured,
  is_pro_only,
  use_parallax,
  status,
  created_at,
  creator:users!giveaways_creator_id_fkey (
    id,
    telegram_id,
    first_name,
    username
  ),
  entries (
    id,
    user_id,
    tickets_count,
    referred_by,
    is_winner,
    created_at,
    users!entries_user_id_fkey (
      id,
      first_name,
      username
    )
  )
`;

export async function fetchPublicGiveaways(
  currentUserId?: string | null
): Promise<Giveaway[]> {
  if (!supabaseClient) return [];

  const { data, error } = await supabaseClient
    .from('giveaways')
    .select(GIVEAWAY_SELECT_QUERY)
    .in('status', ['active', 'ended'])
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return ((data || []) as unknown as RawGiveawayRow[]).map((row) =>
    mapGiveawayRow(row, currentUserId)
  );
}

export async function fetchPublicGiveawayById(
  giveawayId: string,
  currentUserId?: string | null
): Promise<Giveaway | null> {
  if (!supabaseClient) return null;

  const { data, error } = await supabaseClient
    .from('giveaways')
    .select(GIVEAWAY_SELECT_QUERY)
    .eq('id', giveawayId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) return null;
  return mapGiveawayRow(data as unknown as RawGiveawayRow, currentUserId);
}

export async function fetchUserByTelegramId(
  telegramId: number
): Promise<UserProfile | null> {
  if (!supabaseClient || !telegramId) return null;

  const { data, error } = await supabaseClient
    .from('users')
    .select(
      'id, telegram_id, username, first_name, photo_url, role, bonus_tickets, is_pro, pro_until, creator_credits, created_at'
    )
    .eq('telegram_id', telegramId)
    .maybeSingle();

  if (error || !data) return null;
  return data as UserProfile;
}
