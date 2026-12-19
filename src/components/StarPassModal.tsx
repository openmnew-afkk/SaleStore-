import React from 'react';
import { Check, Clock, Crown, Lock, Sparkles, X } from 'lucide-react';
import {
  STAR_PASS_MAX_XP,
  STAR_PASS_PRICE_STARS,
  STAR_PASS_TIERS,
  type RetentionState,
  type RewardPayload,
} from '../lib/retentionState';
import { soundEngine } from '../game/soundEngine';

interface StarPassModalProps {
  retention: RetentionState;
  playerStars: number;
  isAdmin: boolean;
  onActivatePass: () => void;
  onClaimTier: (tier: number, track: 'free' | 'premium', reward: RewardPayload) => void;
  onClose: () => void;
}

export const StarPassModal: React.FC<StarPassModalProps> = ({
  retention,
  playerStars,
  isAdmin,
  onActivatePass,
  onClaimTier,
  onClose,
}) => {
  const clampedXp = Math.min(STAR_PASS_MAX_XP, retention.passXp);
  const xpPct = Math.round((clampedXp / STAR_PASS_MAX_XP) * 100);
  const canAffordPass = isAdmin || playerStars >= STAR_PASS_PRICE_STARS;

  return (
    <div
      onClick={onClose}
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 4px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 92px)',
      }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060314]/65 px-3 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="game-console-panel relative flex max-h-full w-full max-w-[460px] flex-col overflow-hidden"
      >
        {/* Close Button Floating Over Hero */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть STAR PASS"
          className="absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#120A2C]/78 text-white shadow-lg backdrop-blur-md transition-transform active:scale-90"
        >
          <X className="h-4 w-4 stroke-[2.8]" />
        </button>

        {/* Hero Treasure Vault Banner (Image 2 SQUAD PASS vibe!) */}
        <div className="relative h-[156px] w-full shrink-0 overflow-hidden">
          <img
            src="/assets/ui/star_pass_hero.jpg"
            alt="STAR PASS Сокровищница"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#160F38] via-[#160F38]/35 to-transparent" />

          {/* Left: Season XP Pill */}
          <div className="absolute bottom-3 left-3 z-10 w-[56%] space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-amber-200/75 bg-gradient-to-b from-amber-300 to-amber-500 text-[11px] font-black text-[#261202] shadow">
                {Math.min(10, clampedXp)}
              </span>
              <span className="text-[11px] font-extrabold text-white drop-shadow">
                Опыт: {clampedXp} / {STAR_PASS_MAX_XP}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/20 bg-black/55 shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${Math.max(4, xpPct)}%` }}
              />
            </div>
          </div>

          {/* Right: Golden STAR PASS Shield */}
          <div className="absolute bottom-2.5 right-3 z-10 flex flex-col items-center rounded-[20px] border-2 border-amber-200/75 bg-gradient-to-b from-[#2E5BFF] via-[#5B21B6] to-[#3B0764] px-3 py-1.5 shadow-[0_8px_24px_rgba(91,33,182,0.85)]">
            <div className="flex items-center gap-1">
              <Crown className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
              <span className="bg-gradient-to-b from-[#FFF7C2] via-[#FACC15] to-[#D97706] bg-clip-text text-[15px] font-black tracking-tight text-transparent drop-shadow">
                STAR PASS
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold text-violet-100">
              <Clock className="h-2.5 w-2.5 text-cyan-300" />
              14д 22ч
            </span>
          </div>
        </div>

        {/* Activate Bar */}
        <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-white/12 bg-[#160F38]/95 px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold text-white">
              {retention.passPremium ? 'Премиум-пропуск активен!' : 'Открыть золотой трек'}
            </p>
            <p className="truncate text-[9.5px] font-medium text-violet-200/75">
              +1 опыт за каждую победу или ремонт зоны
            </p>
          </div>

          {retention.passPremium ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-300/60 bg-emerald-500/25 px-3 py-1.5 text-[11px] font-extrabold text-emerald-200">
              <Check className="h-3.5 w-3.5" />
              Активен
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play(canAffordPass ? 'renovate' : 'ui_click');
                onActivatePass();
              }}
              className="game-btn-play shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold"
            >
              {isAdmin ? 'Открыть (ADMIN)' : `Активировать · ${STAR_PASS_PRICE_STARS}⭐`}
            </button>
          )}
        </div>

        {/* Column Headers */}
        <div className="grid shrink-0 grid-cols-[1fr_44px_1fr] items-center bg-[#120A2C]/92 px-3 py-2 text-center">
          <span className="rounded-xl border border-sky-300/40 bg-gradient-to-b from-sky-500/35 to-blue-700/45 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-sky-100">
            Бесплатно
          </span>
          <span className="inline-flex items-center justify-center text-amber-300">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="rounded-xl border border-amber-300/55 bg-gradient-to-b from-amber-400/40 to-amber-600/45 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-amber-100">
            STAR PASS
          </span>
        </div>

        {/* Scrollable Dual-Track Reward Ladder */}
        <div className="relative flex-1 space-y-2 overflow-y-auto bg-gradient-to-b from-[#0E183D]/85 via-[#180E3B]/92 to-[#12092B]/98 px-3 py-3 no-scrollbar">
          {STAR_PASS_TIERS.map((tier) => {
            const reached = clampedXp >= tier.xpRequired;
            const freeClaimed = retention.claimedFreeTiers.includes(tier.tier);
            const premClaimed = retention.claimedPremiumTiers.includes(tier.tier);
            const freeClaimable = reached && !freeClaimed;
            const premClaimable = reached && retention.passPremium && !premClaimed;

            return (
              <div
                key={tier.tier}
                className="relative grid grid-cols-[1fr_44px_1fr] items-center gap-1"
              >
                {/* Free Track Tile (Blue Theme) */}
                <button
                  type="button"
                  disabled={!freeClaimable}
                  onClick={() => {
                    if (!freeClaimable) return;
                    soundEngine.unlock();
                    soundEngine.play('win');
                    onClaimTier(tier.tier, 'free', tier.free.reward);
                  }}
                  className={`relative flex items-center gap-2 rounded-2xl border-2 px-2.5 py-2 text-left transition-transform ${
                    freeClaimed
                      ? 'border-emerald-400/55 bg-gradient-to-b from-sky-800/45 to-blue-950/70 opacity-80'
                      : freeClaimable
                      ? 'border-cyan-200 bg-gradient-to-b from-sky-400/55 to-blue-600/75 shadow-[0_0_20px_rgba(56,189,248,0.55)] active:scale-95'
                      : 'border-sky-300/25 bg-gradient-to-b from-sky-700/30 to-blue-950/55'
                  }`}
                >
                  <img
                    src={tier.free.icon}
                    alt={tier.free.label}
                    className="h-9 w-9 shrink-0 object-contain drop-shadow"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-xs font-extrabold text-white">
                      {tier.free.label}
                    </p>
                    {tier.free.sublabel && (
                      <p className="truncate text-[9px] font-semibold text-sky-100/80">
                        {tier.free.sublabel}
                      </p>
                    )}
                    {freeClaimable && (
                      <span className="mt-0.5 inline-block rounded-full bg-emerald-400 px-1.5 py-0.5 text-[8px] font-black text-[#052e16]">
                        Забрать
                      </span>
                    )}
                  </div>
                  {freeClaimed && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-[#052e16]">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  )}
                </button>

                {/* Center Vertical Glowing Milestone Rail */}
                <div className="relative flex h-full flex-col items-center justify-center">
                  <div
                    className={`absolute inset-y-0 w-2 rounded-full ${
                      reached
                        ? 'bg-gradient-to-b from-emerald-300 to-emerald-500 shadow-[0_0_12px_rgba(52,211,153,0.75)]'
                        : 'bg-white/15'
                    }`}
                  />
                  <span
                    className={`relative z-10 flex h-8 w-8 rotate-45 items-center justify-center rounded-lg border-2 font-black shadow-lg ${
                      reached
                        ? 'border-emerald-100 bg-gradient-to-br from-emerald-400 to-green-600 text-white'
                        : tier.isGrand
                        ? 'border-amber-200 bg-gradient-to-br from-amber-400 to-purple-600 text-white'
                        : 'border-violet-200/45 bg-gradient-to-br from-[#352668] to-[#1A1240] text-violet-100'
                    }`}
                  >
                    <span className="-rotate-45 text-[11px]">{tier.tier}</span>
                  </span>
                </div>

                {/* Premium Track Tile (Golden Theme) */}
                <button
                  type="button"
                  disabled={!premClaimable}
                  onClick={() => {
                    if (!premClaimable) return;
                    soundEngine.unlock();
                    soundEngine.play('win');
                    onClaimTier(tier.tier, 'premium', tier.premium.reward);
                  }}
                  className={`relative flex items-center gap-2 rounded-2xl border-2 px-2.5 py-2 text-left transition-transform ${
                    premClaimed
                      ? 'border-emerald-400/55 bg-gradient-to-b from-amber-600/35 to-amber-900/55 opacity-80'
                      : premClaimable
                      ? 'border-amber-100 bg-gradient-to-b from-amber-300/65 to-amber-600/80 shadow-[0_0_22px_rgba(251,191,36,0.65)] active:scale-95'
                      : 'border-amber-300/45 bg-gradient-to-b from-amber-400/28 to-purple-900/60'
                  }`}
                >
                  <img
                    src={tier.premium.icon}
                    alt={tier.premium.label}
                    className="h-9 w-9 shrink-0 object-contain drop-shadow"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-xs font-extrabold text-amber-100">
                      {tier.premium.label}
                    </p>
                    {tier.premium.sublabel && (
                      <p className="truncate text-[9px] font-semibold text-amber-100/75">
                        {tier.premium.sublabel}
                      </p>
                    )}
                    {premClaimable && (
                      <span className="mt-0.5 inline-block rounded-full bg-emerald-400 px-1.5 py-0.5 text-[8px] font-black text-[#052e16]">
                        Забрать
                      </span>
                    )}
                  </div>
                  {premClaimed ? (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-[#052e16]">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  ) : !retention.passPremium ? (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-400/90 text-[#3B1E02] shadow">
                      <Lock className="h-3 w-3 stroke-[2.6]" />
                    </span>
                  ) : null}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
