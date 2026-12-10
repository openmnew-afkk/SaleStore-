import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomInt } from 'node:crypto';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import {
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from '../_lib/telegramAuth.js';

interface ManageBody {
  initData?: unknown;
  giveawayId?: unknown;
  action?: unknown;
  hours?: unknown;
}

interface EntryCandidate {
  id: string;
  user_id: string;
  tickets_count: number;
  is_winner: boolean;
}

function drawWeightedWinners(
  candidates: EntryCandidate[],
  count: number,
  excludeUserIds: string[] = []
): EntryCandidate[] {
  const filtered = candidates.filter((c) => !excludeUserIds.includes(c.user_id));
  const pool = filtered.length > 0 ? [...filtered] : [...candidates];
  const winners: EntryCandidate[] = [];
  const targetCount = Math.min(Math.max(1, count), pool.length);

  for (let i = 0; i < targetCount; i++) {
    const totalTickets = pool.reduce((sum, item) => sum + item.tickets_count, 0);
    if (totalTickets <= 0) break;
    let roll = randomInt(totalTickets);
    let chosenIdx = 0;

    for (let j = 0; j < pool.length; j++) {
      roll -= pool[j].tickets_count;
      if (roll < 0) {
        chosenIdx = j;
        break;
      }
    }

    const [picked] = pool.splice(chosenIdx, 1);
    winners.push(picked);
  }

  return winners;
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

  let body: ManageBody;
  try {
    body = parseJsonBody<ManageBody>(req);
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

  if (
    body.action !== 'extend' &&
    body.action !== 'finish' &&
    body.action !== 'reroll' &&
    body.action !== 'delete' &&
    body.action !== 'participants'
  ) {
    return res.status(400).json({ ok: false, error: 'Unsupported action' });
  }

  const supabase = getSupabaseAdmin();
  let user;

  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    user = await upsertTelegramUser(supabase, verified.user);
  } catch (err) {
    return res.status(401).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unauthorized',
    });
  }

  const { data: giveaway, error: gwError } = await supabase
    .from('giveaways')
    .select('*')
    .eq('id', body.giveawayId.trim())
    .single();

  if (gwError || !giveaway) {
    return res.status(404).json({ ok: false, error: 'Розыгрыш не найден' });
  }

  if (giveaway.creator_id !== user.id && user.role !== 'admin') {
    return res.status(403).json({
      ok: false,
      error: 'Управлять розыгрышем может только его создатель',
    });
  }

  if (body.action === 'delete') {
    const { data: deletedRows, error: deleteError } = await supabase
      .from('giveaways')
      .delete()
      .eq('id', giveaway.id)
      .select('id');

    if (deleteError || !deletedRows || deletedRows.length === 0) {
      return res.status(500).json({
        ok: false,
        error: deleteError?.message || 'Не удалось удалить розыгрыш из базы данных',
      });
    }

    return res.status(200).json({
      ok: true,
      action: 'delete',
      deletedId: giveaway.id,
    });
  }

  if (body.action === 'participants') {
    interface RawParticipantRow {
      id: string;
      user_id: string;
      tickets_count: number;
      referred_by: string | null;
      is_winner: boolean;
      is_human_verified?: boolean | null;
      trust_score?: number | null;
      created_at: string;
      users?:
        | {
            id: string;
            telegram_id: number;
            first_name: string;
            username: string | null;
            photo_url: string | null;
          }
        | Array<{
            id: string;
            telegram_id: number;
            first_name: string;
            username: string | null;
            photo_url: string | null;
          }>
        | null;
    }

    const { data: rawEntries, error: partError } = await supabase
      .from('entries')
      .select(
        `
        id,
        user_id,
        tickets_count,
        referred_by,
        is_winner,
        is_human_verified,
        trust_score,
        created_at,
        users!entries_user_id_fkey (
          id,
          telegram_id,
          first_name,
          username,
          photo_url
        )
      `
      )
      .eq('giveaway_id', giveaway.id)
      .order('tickets_count', { ascending: false })
      .order('created_at', { ascending: true });

    if (partError) {
      return res.status(500).json({ ok: false, error: partError.message });
    }

    const rows = (rawEntries || []) as unknown as RawParticipantRow[];
    const referralsMap = new Map<string, number>();
    for (const r of rows) {
      if (r.referred_by) {
        referralsMap.set(r.referred_by, (referralsMap.get(r.referred_by) ?? 0) + 1);
      }
    }

    let totalTickets = 0;
    let verifiedCount = 0;

    const participants = rows.map((row) => {
      const u = Array.isArray(row.users) ? row.users[0] : row.users;
      const tickets = Number(row.tickets_count) || 1;
      const isHuman = row.is_human_verified !== false;
      totalTickets += tickets;
      if (isHuman) verifiedCount += 1;

      return {
        id: row.id,
        userId: row.user_id,
        telegramId: u?.telegram_id ?? 0,
        firstName: u?.first_name || 'Участник',
        username: u?.username ?? null,
        photoUrl: u?.photo_url ?? null,
        ticketsCount: tickets,
        referralsBrought: referralsMap.get(row.user_id) ?? 0,
        isWinner: Boolean(row.is_winner),
        isHumanVerified: isHuman,
        trustScore:
          typeof row.trust_score === 'number' ? row.trust_score : 100,
        createdAt: row.created_at,
      };
    });

    return res.status(200).json({
      ok: true,
      action: 'participants',
      totalParticipants: participants.length,
      totalTickets,
      verifiedCount,
      participants,
    });
  }

  if (body.action === 'extend') {
    const hours =
      typeof body.hours === 'number' && Number.isFinite(body.hours) && body.hours > 0
        ? Math.min(720, body.hours)
        : 24;
    const baseMs = Math.max(Date.now(), new Date(giveaway.ends_at as string).getTime());
    const nextEndsAt = new Date(baseMs + hours * 3_600_000).toISOString();

    const { error: updateError } = await supabase
      .from('giveaways')
      .update({ status: 'active', ends_at: nextEndsAt })
      .eq('id', giveaway.id);

    if (updateError) {
      return res.status(500).json({ ok: false, error: updateError.message });
    }

    return res.status(200).json({
      ok: true,
      action: 'extend',
      ends_at: nextEndsAt,
    });
  }

  const { data: entries, error: entriesError } = await supabase
    .from('entries')
    .select('id, user_id, tickets_count, is_winner')
    .eq('giveaway_id', giveaway.id);

  if (entriesError) {
    return res.status(500).json({ ok: false, error: entriesError.message });
  }

  const list = (entries || []) as EntryCandidate[];
  if (list.length === 0) {
    return res.status(400).json({
      ok: false,
      error: 'Пока нет ни одного участника для выбора победителя',
    });
  }

  const excludeUserIds =
    body.action === 'reroll'
      ? list.filter((e) => e.is_winner).map((e) => e.user_id)
      : [];

  const winners = drawWeightedWinners(
    list,
    Number(giveaway.winners_count) || 1,
    excludeUserIds
  );
  const winnerEntryIds = winners.map((w) => w.id);

  await supabase
    .from('entries')
    .update({ is_winner: false })
    .eq('giveaway_id', giveaway.id);

  if (winnerEntryIds.length > 0) {
    await supabase
      .from('entries')
      .update({ is_winner: true })
      .in('id', winnerEntryIds);
  }

  const endedAt = new Date().toISOString();
  await supabase
    .from('giveaways')
    .update({ status: 'ended', ends_at: endedAt })
    .eq('id', giveaway.id);

  return res.status(200).json({
    ok: true,
    action: body.action,
    winnersCount: winnerEntryIds.length,
  });
}
