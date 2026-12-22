import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  ensureGameProfileAndRooms,
  isSchemaMissingError,
  type BoostersInventory,
} from './_lib/gameProfile.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  parseJsonBody,
  setCorsHeaders,
  upsertTelegramUser,
  verifyTelegramInitData,
} from './_lib/telegramAuth.js';

type HeistAction =
  | 'spin'
  | 'wheel_spin'
  | 'safe_pick'
  | 'upgrade_building'
  | 'raid_complete'
  | 'boss_complete'
  | 'save_state';

type SlotSymbolId =
  | 'gold'
  | 'dust'
  | 'crystal'
  | 'energy'
  | 'raid'
  | 'safe'
  | 'wheel'
  | 'shard'
  | 'jackpot';

const HERO_IDS = ['jax', 'nova', 'rex', 'pip'] as const;
const BUILDING_BASE_COSTS = [
  [350, 480, 620, 780, 950],
  [900, 1200, 1550, 1950, 2400],
  [2100, 2650, 3300, 4050, 4900],
  [4200, 5200, 6500, 7900, 9600],
];

const WHEEL_SEGMENTS = [
  { label: 'МЕГА КЭШ', gold: 4500, dust: 80, crystals: 0, energy: 0, shards: 0, isJackpot: false },
  { label: 'ПЫЛЬ', gold: 0, dust: 350, crystals: 0, energy: 0, shards: 0, isJackpot: false },
  { label: 'КРИСТАЛЛЫ', gold: 0, dust: 0, crystals: 200, energy: 0, shards: 0, isJackpot: false },
  { label: 'ЗАРЯД', gold: 0, dust: 0, crystals: 0, energy: 30, shards: 0, isJackpot: false },
  { label: 'ЧИПЫ БАНДЫ', gold: 0, dust: 0, crystals: 0, energy: 0, shards: 25, isJackpot: false },
  { label: 'ГОРА ПЫЛИ', gold: 0, dust: 500, crystals: 0, energy: 0, shards: 0, isJackpot: false },
  { label: 'АЛМАЗЫ', gold: 0, dust: 0, crystals: 500, energy: 0, shards: 0, isJackpot: false },
  { label: 'ДЖЕКПОТ!', gold: 5000, dust: 400, crystals: 1000, energy: 25, shards: 15, isJackpot: true },
];

const SYMBOL_WEIGHTS: Array<[SlotSymbolId, number]> = [
  ['gold', 28],
  ['dust', 22],
  ['crystal', 12],
  ['energy', 12],
  ['raid', 10],
  ['safe', 7],
  ['wheel', 4],
  ['shard', 4],
  ['jackpot', 1.8],
];

function pickSym(): SlotSymbolId {
  const total = SYMBOL_WEIGHTS.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [id, w] of SYMBOL_WEIGHTS) {
    r -= w;
    if (r <= 0) return id;
  }
  return 'gold';
}

function getSafeHeist(existing: BoostersInventory | null | undefined): Record<string, unknown> {
  if (existing?.heist && typeof existing.heist === 'object') {
    return { ...(existing.heist as Record<string, unknown>) };
  }
  return {
    dust: 160,
    fever: 18,
    feverUntil: 0,
    vaultCoins: 600,
    vaultCrystals: 80,
    vaultDust: 90,
    locationIndex: 0,
    prestigeLevel: 0,
    buildingLevels: [0, 0, 0, 0, 0],
    bossDefeatedOnLocation: false,
    heroes: {
      jax: { level: 1, stars: 1, shards: 4, gearLevel: 0 },
      nova: { level: 1, stars: 1, shards: 4, gearLevel: 0 },
      rex: { level: 1, stars: 1, shards: 2, gearLevel: 0 },
      pip: { level: 1, stars: 1, shards: 2, gearLevel: 0 },
    },
    totalSpins: 0,
    totalRaidsWon: 0,
    jackpotsHit: 0,
    dailyLastClaimDate: null,
    dailyDayIndex: 0,
    betMultiplier: 1,
  };
}

function addShards(heist: Record<string, unknown>, heroId: string, amount: number) {
  if (amount <= 0) return;
  const heroes =
    heist.heroes && typeof heist.heroes === 'object'
      ? { ...(heist.heroes as Record<string, Record<string, number>>) }
      : {};
  const cur =
    heroes[heroId] && typeof heroes[heroId] === 'object'
      ? { ...heroes[heroId] }
      : { level: 1, stars: 1, shards: 0, gearLevel: 0 };
  cur.shards = Number(cur.shards || 0) + amount;
  heroes[heroId] = cur;
  heist.heroes = heroes;
}

interface HeistBody {
  initData?: unknown;
  action?: unknown;
  bet?: unknown;
  payCrystals?: unknown;
  buildingIndex?: unknown;
  pickIndex?: unknown;
  won?: unknown;
  coins?: unknown;
  stars?: unknown;
  heist?: unknown;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method Not Allowed' });

  const botToken = process.env.BOT_TOKEN;
  if (!botToken) return res.status(500).json({ ok: false, error: 'Missing BOT_TOKEN' });

  let body: HeistBody;
  try {
    body = parseJsonBody<HeistBody>(req);
  } catch (err) {
    return res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Invalid JSON' });
  }

  if (typeof body.initData !== 'string' || !body.initData.trim()) {
    return res.status(400).json({ ok: false, error: 'Missing initData' });
  }

  const validActions = new Set<HeistAction>([
    'spin',
    'wheel_spin',
    'safe_pick',
    'upgrade_building',
    'raid_complete',
    'boss_complete',
    'save_state',
  ]);
  const action = typeof body.action === 'string' && validActions.has(body.action as HeistAction)
    ? (body.action as HeistAction)
    : null;
  if (!action) return res.status(400).json({ ok: false, error: 'Unsupported heist action' });

  try {
    const verified = verifyTelegramInitData(body.initData, botToken);
    const supabase = getSupabaseAdmin();
    const userRecord = await upsertTelegramUser(supabase, verified.user);
    const initial = await ensureGameProfileAndRooms(supabase, userRecord);
    const profile = initial.profile;
    const isAdmin = userRecord.role === 'admin';
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const heist = getSafeHeist(profile.boosters_json);

    let nextCoins = profile.coins;
    let nextStars = profile.stars;
    let nextLives = profile.lives;
    let nextLevel = profile.current_level;
    let extraPayload: Record<string, unknown> = {};

    const locIdx = Math.max(0, Math.min(3, Math.trunc(Number(heist.locationIndex || 0))));
    const prestige = Math.max(0, Math.trunc(Number(heist.prestigeLevel || 0)));
    const locTier = locIdx + prestige * 4;

    if (action === 'spin') {
      const rawBet = Number(body.bet || 1);
      const bet = rawBet === 2 || rawBet === 5 || rawBet === 10 ? rawBet : 1;
      if (!isAdmin && nextLives < bet) {
        return res.status(400).json({ ok: false, error: 'Недостаточно энергии!', profile });
      }
      if (!isAdmin) nextLives -= bet;

      const feverActive = Number(heist.feverUntil || 0) > nowMs;
      const feverMult = feverActive ? 3 : 1;
      const locMult = 1 + locTier * 0.45;
      const mult = bet * locMult * feverMult;

      const r = Math.random();
      let reels: [SlotSymbolId, SlotSymbolId, SlotSymbolId];
      let nearMiss = false;
      let matchKind = 'consolation';
      let gold = 0;
      let dust = 0;
      let crystals = 0;
      let energy = 0;
      let shardHeroId: string | undefined;
      let shards = 0;
      let headline = 'Удача копится!';

      if (r < 0.025) {
        reels = ['jackpot', 'jackpot', 'jackpot'];
        matchKind = 'jackpot';
        gold = Math.round(1400 * mult);
        dust = Math.round(140 * mult);
        crystals = Math.round(120 * Math.max(1, bet * 0.65) * feverMult);
        energy = Math.round(6 * Math.min(bet, 5));
        headline = 'НЕОНОВЫЙ ДЖЕКПОТ!';
        heist.jackpotsHit = Number(heist.jackpotsHit || 0) + 1;
      } else if (r < 0.075) {
        reels = ['wheel', 'wheel', 'wheel'];
        matchKind = 'wheel';
        gold = Math.round(350 * mult);
        headline = 'КОЛЕСО ФОРТУНЫ!';
      } else if (r < 0.145) {
        reels = ['raid', 'raid', 'raid'];
        matchKind = 'raid';
        gold = Math.round(280 * mult);
        dust = Math.round(45 * mult);
        headline = 'РЕЙД НА СИНДИКАТ!';
      } else if (r < 0.215) {
        reels = ['safe', 'safe', 'safe'];
        matchKind = 'safe';
        gold = Math.round(300 * mult);
        headline = 'ВЗЛОМ СЕЙФА!';
      } else if (r < 0.36) {
        const pool: SlotSymbolId[] = ['gold', 'dust', 'crystal', 'energy', 'shard'];
        const sym = pool[Math.floor(Math.random() * pool.length)];
        reels = [sym, sym, sym];
        matchKind = 'triple';
        if (sym === 'gold') { gold = Math.round(460 * mult); headline = 'ТРОЙНОЙ КУШ!'; }
        else if (sym === 'dust') { dust = Math.round(68 * mult); gold = Math.round(110 * mult); headline = 'ЛИВЕНЬ ПЫЛИ!'; }
        else if (sym === 'crystal') { crystals = Math.round(42 * Math.max(1, bet * 0.7) * feverMult); headline = 'КРИСТАЛЬНЫЙ СРЫВ!'; }
        else if (sym === 'energy') { energy = Math.round(6 * Math.max(1, Math.min(bet, 5)) * feverMult); headline = 'МЕГА ЗАРЯД!'; }
        else {
          shardHeroId = HERO_IDS[Math.floor(Math.random() * HERO_IDS.length)];
          shards = Math.max(2, Math.round(3 * Math.min(bet, 5) * (feverActive ? 2 : 1)));
          dust = Math.round(25 * mult);
          headline = 'ЧИПЫ БАНДЫ!';
        }
      } else if (r < 0.68) {
        const sym = pickSym();
        let third = pickSym();
        if (third === sym) third = sym === 'gold' ? 'dust' : 'gold';
        reels = [sym, sym, third];
        nearMiss = sym === 'jackpot' || sym === 'wheel' || sym === 'raid' || sym === 'safe' || Math.random() < 0.45;
        matchKind = 'double';
        if (sym === 'dust') { dust = Math.round(28 * mult); gold = Math.round(65 * mult); headline = 'ПЫЛЬ ×2!'; }
        else if (sym === 'crystal') { crystals = Math.round(14 * Math.max(1, bet * 0.5) * feverMult); gold = Math.round(70 * mult); headline = 'КРИСТАЛЛЫ ×2!'; }
        else if (sym === 'energy') { energy = Math.max(2, Math.round(2 * Math.min(bet, 5))); gold = Math.round(50 * mult); headline = '+ЭНЕРГИЯ!'; }
        else if (sym === 'shard') {
          shardHeroId = HERO_IDS[Math.floor(Math.random() * HERO_IDS.length)];
          shards = Math.max(1, Math.min(5, Math.round(bet * 0.6)));
          gold = Math.round(60 * mult);
          headline = 'ЧИПЫ ×2!';
        } else {
          gold = Math.round(175 * mult);
          dust = Math.round(10 * mult);
          headline = sym === 'jackpot' ? 'ПОЧТИ ДЖЕКПОТ!' : 'НЕОНОВЫЙ ВЫИГРЫШ!';
        }
      } else {
        let a = pickSym();
        let b = pickSym();
        let c = pickSym();
        if (a === b) b = a === 'gold' ? 'dust' : 'gold';
        if (b === c) c = b === 'crystal' ? 'energy' : 'crystal';
        reels = [a, b, c];
        gold = Math.round(55 * mult);
        dust = Math.round(8 * mult);
        headline = 'КЭШБЭК';
      }

      const curFever = Math.max(0, Math.min(100, Number(heist.fever || 0)));
      const feverGain = feverActive ? 0 : Math.min(18, 7 + (bet >= 5 ? 5 : 0) + (nearMiss ? 4 : 0));
      const nextFever = feverActive ? 100 : Math.min(100, curFever + feverGain);
      const feverTriggered = !feverActive && nextFever >= 100;

      if (feverTriggered) {
        heist.fever = 0;
        heist.feverUntil = nowMs + 20_000;
        headline = 'ЛИХОРАДКА ×3!';
      } else {
        heist.fever = feverActive ? 0 : nextFever;
      }

      nextCoins += gold;
      nextStars += crystals;
      nextLives += energy;
      heist.dust = Math.max(0, Number(heist.dust || 0) + dust);
      heist.vaultCoins = Number(heist.vaultCoins || 0) + Math.round(45 * bet * locMult);
      heist.vaultCrystals = Number(heist.vaultCrystals || 0) + Math.round(6 * bet);
      heist.vaultDust = Number(heist.vaultDust || 0) + Math.round(8 * bet);
      heist.totalSpins = Number(heist.totalSpins || 0) + 1;
      heist.betMultiplier = bet;

      if (shardHeroId && shards > 0) addShards(heist, shardHeroId, shards);

      extraPayload = {
        outcome: {
          reels,
          nearMiss,
          matchKind,
          gold,
          dust,
          crystals,
          energy,
          shardHeroId,
          shards: shards || undefined,
          feverTriggered,
          feverPct: feverTriggered ? 100 : nextFever,
          headline,
        },
      };
    } else if (action === 'wheel_spin') {
      const payCrystals = Boolean(body.payCrystals);
      if (payCrystals && !isAdmin) {
        if (nextStars < 150) {
          return res.status(400).json({ ok: false, error: 'Нужно 150 кристаллов', profile });
        }
        nextStars -= 150;
      }
      const segIdx = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
      const seg = WHEEL_SEGMENTS[segIdx];
      nextCoins += seg.gold;
      nextStars += seg.crystals;
      nextLives += seg.energy;
      heist.dust = Number(heist.dust || 0) + seg.dust;
      const heroId = HERO_IDS[Math.floor(Math.random() * HERO_IDS.length)];
      if (seg.shards > 0) addShards(heist, heroId, seg.shards);
      if (seg.isJackpot) heist.jackpotsHit = Number(heist.jackpotsHit || 0) + 1;
      extraPayload = {
        wheelResult: {
          segmentIndex: segIdx,
          ...seg,
          shardHeroId: seg.shards > 0 ? heroId : undefined,
        },
      };
    } else if (action === 'safe_pick') {
      const pickIndex = Math.max(0, Math.min(2, Math.trunc(Number(body.pickIndex || 0))));
      const locMult = 1 + locTier * 0.45;
      const pool = [
        { gold: Math.round(1200 * locMult), dust: Math.round(120 * locMult), crystals: 0, energy: 10, shards: 0, label: 'Золотой сейф' },
        { gold: Math.round(450 * locMult), dust: Math.round(240 * locMult), crystals: 65, energy: 0, shards: 0, label: 'Кристальный сейф' },
        { gold: Math.round(600 * locMult), dust: Math.round(90 * locMult), crystals: 0, energy: 15, shards: 12, label: 'Сейф с чипами' },
      ];
      // Shuffle lightly
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const win = pool[pickIndex];
      const shardHeroId = win.shards > 0 ? HERO_IDS[Math.floor(Math.random() * HERO_IDS.length)] : undefined;
      nextCoins += win.gold;
      nextStars += win.crystals;
      nextLives += win.energy;
      heist.dust = Number(heist.dust || 0) + win.dust;
      if (shardHeroId && win.shards > 0) addShards(heist, shardHeroId, win.shards);
      extraPayload = {
        safeResult: {
          pickIndex,
          rewards: pool.map((p) => ({ ...p, shardHeroId: p.shards > 0 ? shardHeroId : undefined })),
        },
      };
    } else if (action === 'upgrade_building') {
      const bIdx = Math.max(0, Math.min(4, Math.trunc(Number(body.buildingIndex || 0))));
      const levels = Array.isArray(heist.buildingLevels) ? heist.buildingLevels.map((n) => Number(n || 0)) : [0, 0, 0, 0, 0];
      while (levels.length < 5) levels.push(0);
      const curLv = levels[bIdx];
      if (curLv >= 3) return res.status(400).json({ ok: false, error: 'Максимум (Ур. 3)', profile });
      const base = BUILDING_BASE_COSTS[locIdx][bIdx];
      const cost = Math.round(base * Math.pow(1.65, curLv) * (1 + prestige * 0.45));
      if (!isAdmin && nextCoins < cost) {
        return res.status(400).json({ ok: false, error: `Нужно ${cost} золота`, profile });
      }
      if (!isAdmin) nextCoins -= cost;
      levels[bIdx] = curLv + 1;
      heist.buildingLevels = levels;
      heist.dust = Number(heist.dust || 0) + 15;
    } else if (action === 'raid_complete') {
      const won = Boolean(body.won);
      const locMult = 1 + locTier * 0.45;
      const gold = Math.round((won ? 950 : 220) * locMult);
      const dust = Math.round((won ? 140 : 35) * locMult);
      const crystals = won ? 35 : 0;
      nextCoins += gold;
      nextStars += crystals;
      heist.dust = Number(heist.dust || 0) + dust;
      if (won) {
        heist.totalRaidsWon = Number(heist.totalRaidsWon || 0) + 1;
        addShards(heist, HERO_IDS[Math.floor(Math.random() * HERO_IDS.length)], 6);
      }
      extraPayload = { raidReward: { gold, dust, crystals, shards: won ? 6 : 0 } };
    } else if (action === 'boss_complete') {
      const won = Boolean(body.won);
      if (won) {
        const gold = Math.round(2800 * (1 + locTier * 0.5));
        const dust = Math.round(360 * (1 + locTier * 0.4));
        const crystals = 240 + locIdx * 60;
        nextCoins += gold;
        nextStars += crystals;
        nextLives += 25;
        heist.dust = Number(heist.dust || 0) + dust;
        heist.totalRaidsWon = Number(heist.totalRaidsWon || 0) + 1;
        for (const hid of HERO_IDS) addShards(heist, hid, 6);
        if (locIdx < 3) {
          heist.locationIndex = locIdx + 1;
        } else {
          heist.locationIndex = 0;
          heist.prestigeLevel = prestige + 1;
        }
        heist.buildingLevels = [0, 0, 0, 0, 0];
        heist.bossDefeatedOnLocation = false;
        nextLevel = Number(heist.locationIndex) + 1 + Number(heist.prestigeLevel) * 4;
        extraPayload = { bossReward: { gold, dust, crystals, energy: 25, shardsEach: 6 } };
      }
    } else if (action === 'save_state') {
      if (body.heist && typeof body.heist === 'object') {
        const incoming = body.heist as Record<string, unknown>;
        if (incoming.heroes && typeof incoming.heroes === 'object') heist.heroes = incoming.heroes;
        if (typeof incoming.dust === 'number' && Number.isFinite(incoming.dust)) {
          heist.dust = Math.max(0, Math.round(incoming.dust));
        }
        if (typeof incoming.dailyLastClaimDate === 'string' || incoming.dailyLastClaimDate === null) {
          heist.dailyLastClaimDate = incoming.dailyLastClaimDate;
        }
        if (typeof incoming.dailyDayIndex === 'number') {
          heist.dailyDayIndex = Math.max(0, Math.min(6, Math.trunc(incoming.dailyDayIndex)));
        }
        if (incoming.betMultiplier === 1 || incoming.betMultiplier === 2 || incoming.betMultiplier === 5 || incoming.betMultiplier === 10) {
          heist.betMultiplier = incoming.betMultiplier;
        }
      }
      if (typeof body.coins === 'number' && Number.isFinite(body.coins)) {
        nextCoins = Math.max(0, Math.round(body.coins));
      }
      if (typeof body.stars === 'number' && Number.isFinite(body.stars)) {
        nextStars = Math.max(0, Math.round(body.stars));
      }
    }

    const nextBoosters: BoostersInventory = {
      ...profile.boosters_json,
      hammer: Number(profile.boosters_json?.hammer ?? 0),
      glove: Number(profile.boosters_json?.glove ?? 0),
      shuffle: Number(profile.boosters_json?.shuffle ?? 0),
      heist,
    };
    const nextSaveVersion = profile.save_version + 1;

    if (initial.dbSchemaPending) {
      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: { ...profile, coins: nextCoins, stars: nextStars, lives: nextLives, current_level: nextLevel, boosters_json: nextBoosters, save_version: nextSaveVersion, updated_at: nowIso },
        ...extraPayload,
        dbSchemaPending: true,
        serverTime: nowIso,
      });
    }

    const { data: updatedProfile, error: updErr } = await supabase
      .from('game_profiles')
      .update({
        coins: nextCoins,
        stars: nextStars,
        lives: nextLives,
        lives_updated_at: nextLives !== profile.lives ? nowIso : profile.lives_updated_at,
        current_level: nextLevel,
        boosters_json: nextBoosters,
        save_version: nextSaveVersion,
        updated_at: nowIso,
      })
      .eq('user_id', userRecord.id)
      .select('*')
      .single();

    if (updErr && isSchemaMissingError(updErr)) {
      return res.status(200).json({
        ok: true,
        user: userRecord,
        profile: { ...profile, coins: nextCoins, stars: nextStars, lives: nextLives, current_level: nextLevel, boosters_json: nextBoosters, save_version: nextSaveVersion, updated_at: nowIso },
        ...extraPayload,
        dbSchemaPending: true,
        serverTime: nowIso,
      });
    }

    if (updErr || !updatedProfile) {
      throw new Error(updErr?.message ?? 'Failed to update heist state');
    }

    return res.status(200).json({
      ok: true,
      user: userRecord,
      profile: updatedProfile,
      ...extraPayload,
      dbSchemaPending: false,
      serverTime: nowIso,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Heist API error' });
  }
}
