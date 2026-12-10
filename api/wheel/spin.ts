import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomInt } from 'node:crypto';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import {
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from '../_lib/telegramAuth.js';

const REFERRALS_PER_SPIN = 5;
const WELCOME_FREE_SPINS = 1;

interface SpinBody {
  initData?: unknown;
  action?: unknown;
  giveawayId?: unknown;
}

const WHEEL_SECTORS = [
  { index: 0, reward: 0, maxRoll: 449 }, // 45.0% -> +0
  { index: 1, reward: 1, maxRoll: 789 }, // 34.0% -> +1
  { index: 2, reward: 2, maxRoll: 914 }, // 12.5% -> +2
  { index: 3, reward: 3, maxRoll: 969 }, // 5.5%  -> +3
  { index: 4, reward: 4, maxRoll: 991 }, // 2.2%  -> +4
  { index: 5, reward: 5, maxRoll: 999 }, // 0.8%  -> +5
] as const;

function rollWheelSector(): { sectorIndex: number; rewardTickets: number } {
  const roll = randomInt(1000);
  for (const sector of WHEEL_SECTORS) {
    if (roll <= sector.maxRoll) {
      return { sectorIndex: sector.index, rewardTickets: sector.reward };
    }
  }
  return { sectorIndex: 0, rewardTickets: 0 };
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

  let body: SpinBody;
  try {
    body = parseJsonBody<SpinBody>(req);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  const action = body.action === 'spin' ? 'spin' : 'status';
  const supabase = getSupabaseAdmin();

  let dbUser;
  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    dbUser = await upsertTelegramUser(supabase, verified.user);
  } catch (err) {
    return res.status(401).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unauthorized',
    });
  }

  const [referralsRes, spinsRes] = await Promise.all([
    supabase
      .from('entries')
      .select('id', { count: 'exact', head: true })
      .eq('referred_by', dbUser.id),
    supabase
      .from('wheel_spins')
      .select('id, reward_tickets, sector_index, source, created_at')
      .eq('user_id', dbUser.id)
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  const referralsCount = referralsRes.count ?? 0;
  const usedSpinsList = spinsRes.data ?? [];
  const totalSpinsUsed = usedSpinsList.length;

  const proActive =
    Boolean(dbUser.is_pro) &&
    (!dbUser.pro_until || new Date(dbUser.pro_until).getTime() > Date.now());

  const earnedFromReferrals = Math.floor(referralsCount / REFERRALS_PER_SPIN);
  const proBonusSpins = proActive ? 1 : 0;
  const totalEarnedSpins =
    WELCOME_FREE_SPINS + earnedFromReferrals + proBonusSpins;
  const availableSpins = Math.max(0, totalEarnedSpins - totalSpinsUsed);

  if (action === 'status') {
    return res.status(200).json({
      ok: true,
      referralsCount,
      referralsPerSpin: REFERRALS_PER_SPIN,
      availableSpins,
      totalSpinsUsed,
      bonusTickets: dbUser.bonus_tickets,
      recentSpins: usedSpinsList.slice(0, 6),
    });
  }

  if (availableSpins <= 0) {
    return res.status(400).json({
      ok: false,
      error: `Нет доступных вращений. Пригласите ещё ${
        REFERRALS_PER_SPIN - (referralsCount % REFERRALS_PER_SPIN)
      } друзей, чтобы открыть прокрут!`,
    });
  }

  const { sectorIndex, rewardTickets } = rollWheelSector();
  const source =
    totalSpinsUsed === 0
      ? 'promo'
      : proActive && totalSpinsUsed === earnedFromReferrals + WELCOME_FREE_SPINS
      ? 'pro_weekly'
      : 'referral';

  const giveawayId =
    typeof body.giveawayId === 'string' && body.giveawayId.trim()
      ? body.giveawayId.trim()
      : null;

  const { error: spinInsertError } = await supabase.from('wheel_spins').insert({
    user_id: dbUser.id,
    giveaway_id: giveawayId,
    reward_tickets: rewardTickets,
    sector_index: sectorIndex,
    source,
  });

  if (spinInsertError) {
    return res.status(500).json({
      ok: false,
      error: spinInsertError.message,
    });
  }

  const nextBonusTickets = dbUser.bonus_tickets + rewardTickets;
  if (rewardTickets > 0) {
    await supabase
      .from('users')
      .update({ bonus_tickets: nextBonusTickets })
      .eq('id', dbUser.id);

    if (giveawayId) {
      const { data: entry } = await supabase
        .from('entries')
        .select('id, tickets_count')
        .eq('giveaway_id', giveawayId)
        .eq('user_id', dbUser.id)
        .maybeSingle();

      if (entry) {
        await supabase
          .from('entries')
          .update({ tickets_count: entry.tickets_count + rewardTickets })
          .eq('id', entry.id);
      }
    }
  }

  return res.status(200).json({
    ok: true,
    sectorIndex,
    rewardTickets,
    availableSpins: availableSpins - 1,
    bonusTickets: nextBonusTickets,
    referralsCount,
    referralsPerSpin: REFERRALS_PER_SPIN,
  });
}
