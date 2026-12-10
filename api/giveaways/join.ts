import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  computeUserTrustScore,
  createHumanChallenge,
  verifyHumanChallenge,
} from '../_lib/antiBot.js';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import {
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from '../_lib/telegramAuth.js';
import {
  buildChannelUrl,
  checkChannelMembership,
  extractChannelUsername,
  normalizeChatId,
} from '../_lib/telegramBot.js';

interface StoredChannel {
  id?: string;
  title?: string;
  username?: string;
  chat_id?: string;
  url?: string;
}

interface JoinBody {
  initData?: unknown;
  giveawayId?: unknown;
  referrerTelegramId?: unknown;
  action?: unknown;
  challengeToken?: unknown;
  challengeAnswer?: unknown;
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

  let body: JoinBody;
  try {
    body = parseJsonBody<JoinBody>(req);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  if (typeof body.giveawayId !== 'string' || !body.giveawayId.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing giveawayId' });
  }

  const supabase = getSupabaseAdmin();
  let verifiedUser;
  let dbUser;

  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    verifiedUser = verified.user;
    dbUser = await upsertTelegramUser(supabase, verified.user);
  } catch (err) {
    return res.status(401).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unauthorized',
    });
  }

  const { data: giveaway, error: giveawayError } = await supabase
    .from('giveaways')
    .select('id, status, ends_at, channels_json, allow_referrals, is_pro_only')
    .eq('id', body.giveawayId.trim())
    .single();

  if (giveawayError || !giveaway) {
    return res.status(404).json({ ok: false, error: 'Розыгрыш не найден' });
  }

  if (giveaway.is_pro_only) {
    const proActive =
      Boolean(dbUser.is_pro) &&
      (!dbUser.pro_until || new Date(dbUser.pro_until).getTime() > Date.now());
    if (!proActive) {
      return res.status(403).json({
        ok: false,
        code: 'PRO_REQUIRED',
        error: 'Этот розыгрыш доступен подписчикам PRIZMA PRO',
      });
    }
  }

  if (giveaway.status !== 'active' || new Date(giveaway.ends_at).getTime() <= Date.now()) {
    return res.status(400).json({
      ok: false,
      error: 'Приём заявок в этот розыгрыш уже завершён',
    });
  }

  const rawChannels = Array.isArray(giveaway.channels_json)
    ? (giveaway.channels_json as StoredChannel[])
    : [];

  const channelStatuses = await Promise.all(
    rawChannels.map(async (ch, index) => {
      const target = normalizeChatId(ch.chat_id || ch.username || '');
      const check = await checkChannelMembership(
        botToken,
        target,
        verifiedUser.id
      );
      const username =
        ch.username?.replace(/^@/, '') || extractChannelUsername(target) || target;
      return {
        id: ch.id || `ch-${index + 1}`,
        title: ch.title || `@${username}`,
        username,
        chat_id: target,
        url: buildChannelUrl(target, ch.url),
        subscribed: check.subscribed,
        status: check.status,
        error: check.error,
      };
    })
  );

  const missingChannels = channelStatuses.filter((c) => !c.subscribed);
  if (missingChannels.length > 0) {
    return res.status(200).json({
      ok: true,
      joined: false,
      missingChannels,
      channelStatuses,
    });
  }

  const { data: existingEntry } = await supabase
    .from('entries')
    .select('id, giveaway_id, user_id, tickets_count, referred_by, is_winner, created_at')
    .eq('giveaway_id', giveaway.id)
    .eq('user_id', dbUser.id)
    .maybeSingle();

  if (existingEntry) {
    return res.status(200).json({
      ok: true,
      joined: true,
      alreadyJoined: true,
      entry: existingEntry,
      channelStatuses,
    });
  }

  const challengeToken =
    typeof body.challengeToken === 'string' ? body.challengeToken.trim() : '';
  const challengeAnswer =
    typeof body.challengeAnswer === 'string' ? body.challengeAnswer.trim() : '';

  if (body.action === 'challenge' || !challengeToken) {
    const challenge = createHumanChallenge(
      verifiedUser.id,
      giveaway.id as string,
      botToken
    );
    return res.status(200).json({
      ok: true,
      joined: false,
      needsChallenge: true,
      challenge,
      channelStatuses,
    });
  }

  const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();
  const { count: recentAttempts } = await supabase
    .from('entries')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', dbUser.id)
    .gte('created_at', oneMinuteAgo);

  if ((recentAttempts ?? 0) >= 10) {
    return res.status(429).json({
      ok: false,
      error: 'Слишком много попыток за минуту. Подождите немного.',
    });
  }

  const challengeCheck = verifyHumanChallenge(
    challengeToken,
    challengeAnswer,
    verifiedUser.id,
    giveaway.id as string,
    botToken
  );

  if (!challengeCheck.ok) {
    return res.status(400).json({
      ok: false,
      code: 'CHALLENGE_FAILED',
      error: challengeCheck.error,
    });
  }

  const trustScore = computeUserTrustScore(verifiedUser);

  let referredByUserId: string | null = null;
  const referrerTgId =
    typeof body.referrerTelegramId === 'number' &&
    Number.isFinite(body.referrerTelegramId)
      ? body.referrerTelegramId
      : null;

  if (
    giveaway.allow_referrals &&
    referrerTgId &&
    referrerTgId !== verifiedUser.id
  ) {
    const { data: referrerUser } = await supabase
      .from('users')
      .select('id')
      .eq('telegram_id', referrerTgId)
      .maybeSingle();

    if (referrerUser && referrerUser.id !== dbUser.id) {
      referredByUserId = referrerUser.id;
    }
  }

  const { data: insertedEntry, error: insertError } = await supabase
    .from('entries')
    .insert({
      giveaway_id: giveaway.id,
      user_id: dbUser.id,
      tickets_count: 1,
      referred_by: referredByUserId,
      is_human_verified: true,
      trust_score: trustScore,
    })
    .select('id, giveaway_id, user_id, tickets_count, referred_by, is_winner, created_at')
    .single();

  if (insertError || !insertedEntry) {
    return res.status(500).json({
      ok: false,
      error: insertError?.message ?? 'Не удалось сохранить участие',
    });
  }

  if (referredByUserId) {
    const { data: referrerEntry } = await supabase
      .from('entries')
      .select('id, tickets_count')
      .eq('giveaway_id', giveaway.id)
      .eq('user_id', referredByUserId)
      .maybeSingle();

    if (referrerEntry) {
      await supabase
        .from('entries')
        .update({ tickets_count: referrerEntry.tickets_count + 1 })
        .eq('id', referrerEntry.id);
    }
  }

  return res.status(200).json({
    ok: true,
    joined: true,
    alreadyJoined: false,
    entry: insertedEntry,
    channelStatuses,
  });
}
