import React from 'react';
import { Check, Clock, Crown, Star, X } from 'lucide-react';
import { CornerDiamond } from './ui/GamePrimitives';
import {
  countClaimablePassRewards,
  STAR_PASS_MAX_XP,
  STAR_PASS_PRICE_COINS,
  STAR_PASS_TIERS,
  type RetentionState,
  type RewardPayload,
} from '../lib/retentionState';
import { soundEngine } from '../game/soundEngine';

interface StarPassModalProps {
  retention: RetentionState;
  playerCoins: number;
  isAdmin: boolean;
  onActivatePass: () => void;
  onClaimTier: (tier: number, track: 'free' | 'premium', reward: RewardPayload) => void;
  onClaimAll: () => void;
  onClose: () => void;
}

export const StarPassModal: React.FC<StarPassModalProps> = ({
  retention,
  playerCoins,
  isAdmin,
  onActivatePass,
  onClaimTier,
  onClaimAll,
  onClose,
}) => {
  const clampedXp = Math.min(STAR_PASS_MAX_XP, retention.passXp);
  const xpPct = Math.round((clampedXp / STAR_PASS_MAX_XP) * 100);
  const currentTier = Math.min(STAR_PASS_TIERS.length, clampedXp);
  const nextTier = Math.min(STAR_PASS_TIERS.length, clampedXp + 1);
  const claimableCount = countClaimablePassRewards(retention);
  const canAffordPass = isAdmin || playerCoins >= STAR_PASS_PRICE_COINS;

  return (
    <div
      onClick={onClose}
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 32px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 86px)',
      }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#05081A]/78 px-3.5 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="sn-window relative flex max-h-full w-full max-w-[440px] flex-col"
      >
        {/* 4 Corner Diamond Jewels */}
        <CornerDiamond className="-left-2 -top-2" color="#38E0F0" />
        <CornerDiamond className="-right-2 -top-2" color="#C084FC" />
        <CornerDiamond className="-bottom-2 -left-2" color="#E5B95C" />
        <CornerDiamond className="-bottom-2 -right-2" color="#E5B95C" />

        {/* Protruding Golden STAR PASS Banner (Photo 2!) */}
        <div className="pointer-events-none absolute -top-6 inset-x-0 z-20 flex flex-col items-center">
          <div className="sn-header-plaque px-7 py-1.5">
            <Crown className="h-4 w-4 fill-amber-300 text-amber-200" />
            <h2 className="sn-gold-text text-lg font-black uppercase tracking-wider">
              STAR PASS
            </h2>
          </div>
          <span className="-mt-1 inline-flex items-center gap-1 rounded-full border border-[#E5B95C]/80 bg-[#1B1740] px-2.5 py-0.5 text-[9.5px] font-black text-amber-100 shadow">
            <Clock className="h-2.5 w-2.5 text-cyan-300" />
            ОСТАЛОСЬ: 14Д 08Ч
          </span>
        </div>

        {/* Purple-Gold Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть STAR PASS"
          className="sn-circle-btn sn-circle-purple absolute -right-2.5 -top-3 z-30 h-9 w-9"
        >
          <X className="h-4 w-4 stroke-[3]" />
        </button>

        {/* Compact Gold-Framed Hero Banner (Leaves generous room for 4-5 tiers!) */}
        <div className="relative mx-2.5 mt-8 shrink-0 overflow-hidden rounded-2xl border-2 border-[#E5B95C] shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
          <img
            src="/assets/ui/star_pass_hero_v2.jpg"
            alt="Экипаж STAR NEST"
            className="h-[98px] w-full object-cover object-center"
          />
        </div>

        {/* Photo 2 XP Bar Row: TIER | Glowing Cyan XP Bar | NEXT */}
        <div className="mx-2.5 mt-2 flex shrink-0 items-center gap-2">
          <span className="shrink-0 text-[11px] font-black uppercase text-amber-100">
            УР. {currentTier}
          </span>
          <div className="relative h-5 flex-1 overflow-hidden rounded-full border-2 border-[#E5B95C] bg-[#0B1E34] shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] via-[#38BDF8] to-[#5EEAD4] shadow-[0_0_12px_rgba(56,224,240,0.75)] transition-all duration-500"
              style={{ width: `${Math.max(8, xpPct)}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              XP: {clampedXp} / {STAR_PASS_MAX_XP}
            </span>
          </div>
          <span className="shrink-0 rounded-lg border border-[#F0C76B] bg-gradient-to-b from-[#FFE684] to-[#CA8214] px-2 py-0.5 text-[9.5px] font-black uppercase text-[#3A1E02] shadow">
            СЛ.: {nextTier}
          </span>
        </div>

        {/* Dual Column Headers: FREE | VIP */}
        <div className="mx-2.5 mt-2.5 grid shrink-0 grid-cols-[1fr_28px_1fr] items-center">
          <div className="flex items-center justify-center gap-1 rounded-t-xl border-x-2 border-t-2 border-[#94A3B8]/70 bg-gradient-to-b from-[#6C88A8] to-[#3B536E] py-1 shadow">
            <Star className="h-3.5 w-3.5 fill-cyan-100 text-white" />
            <span className="text-[11px] font-black uppercase tracking-wider text-white">
              БЕСПЛАТНО
            </span>
          </div>
          <div className="flex items-center justify-center">
            <span className="h-3.5 w-3.5 rotate-45 border border-[#FFF4BF] bg-[#F5B93A] shadow-[0_0_10px_#F5B93A]" />
          </div>
          <div className="flex items-center justify-center gap-1 rounded-t-xl border-x-2 border-t-2 border-[#FDE68A]/85 bg-gradient-to-b from-[#F5C542] to-[#C07B10] py-1 shadow">
            <Crown className="h-3.5 w-3.5 fill-amber-100 text-white" />
            <span className="text-[11px] font-black uppercase tracking-wider text-white drop-shadow">
              VIP
            </span>
          </div>
        </div>

        {/* Scrollable Dual-Track Reward Ladder with Central Glowing Cyan Rail */}
        <div className="relative mx-2.5 flex-1 space-y-2 overflow-y-auto rounded-b-2xl border-2 border-[#E5B95C]/65 bg-gradient-to-b from-[#172146]/94 to-[#0E2440]/96 p-2 no-scrollbar">
          {STAR_PASS_TIERS.map((tier) => {
            const reached = clampedXp >= tier.xpRequired;
            const freeClaimed = retention.claimedFreeTiers.includes(tier.tier);
            const premClaimed = retention.claimedPremiumTiers.includes(tier.tier);
            const freeClaimable = reached && !freeClaimed;
            const premClaimable = reached && retention.passPremium && !premClaimed;

            return (
              <div
                key={tier.tier}
                className="relative grid grid-cols-[1fr_28px_1fr] items-stretch gap-0.5"
              >
                {/* FREE Track Tile */}
                <button
                  type="button"
                  disabled={!freeClaimable}
                  onClick={() => {
                    if (!freeClaimable) return;
                    soundEngine.unlock();
                    soundEngine.play('win');
                    onClaimTier(tier.tier, 'free', tier.free.reward);
                  }}
                  className={`relative flex items-center gap-1.5 overflow-hidden rounded-xl border-2 px-1.5 py-1.5 text-left transition-transform ${
                    freeClaimed
                      ? 'border-[#C99B4E]/60 bg-[#273854]/85 opacity-85'
                      : freeClaimable
                      ? 'border-[#67E8F9] bg-gradient-to-r from-[#1D4E73] to-[#1A6B8A] shadow-[0_0_16px_rgba(56,224,240,0.45)] active:scale-95'
                      : 'border-[#C99B4E]/45 bg-[#1B2C49]/85'
                  }`}
                >
                  <div className="flex w-7 shrink-0 flex-col items-center justify-center rounded-lg bg-[#0D1E34]/85 py-1 text-[8px] font-black leading-tight text-amber-200">
                    <span>УР</span>
                    <span className="text-[11px] text-white">{tier.tier}</span>
                  </div>
                  <img
                    src={tier.free.icon}
                    alt={tier.free.label}
                    className="h-8 w-8 shrink-0 object-contain drop-shadow"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-[10.5px] font-black text-white">
                      {tier.free.label}
                    </p>
                    {tier.free.sublabel && (
                      <p className="truncate text-[8.5px] font-semibold text-cyan-100/75">
                        {tier.free.sublabel}
                      </p>
                    )}
                  </div>
                  {freeClaimed && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-500 text-white shadow">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  )}
                </button>

                {/* Central Vertical Glowing Cyan Energy Rail */}
                <div className="relative flex flex-col items-center justify-center">
                  <div
                    className={`absolute inset-y-[-4px] w-1.5 rounded-full ${
                      reached
                        ? 'bg-gradient-to-b from-[#67E8F9] to-[#22D3EE] shadow-[0_0_10px_rgba(56,224,240,0.85)]'
                        : 'bg-white/16'
                    }`}
                  />
                  <span
                    className={`relative z-10 flex h-5 w-5 items-center justify-center rounded-full border-2 shadow ${
                      reached
                        ? 'border-[#FFF3B0] bg-[#1D9AB5] shadow-[0_0_8px_#38E0F0]'
                        : 'border-[#E5B95C]/60 bg-[#1B1F3F]'
                    }`}
                  >
                    {tier.isGrand ? (
                      <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-200" />
                    ) : null}
                  </span>
                </div>

                {/* VIP Track Tile */}
                <button
                  type="button"
                  disabled={!premClaimable}
                  onClick={() => {
                    if (!premClaimable) return;
                    soundEngine.unlock();
                    soundEngine.play('win');
                    onClaimTier(tier.tier, 'premium', tier.premium.reward);
                  }}
                  className={`relative flex items-center gap-1.5 overflow-hidden rounded-xl border-2 px-1.5 py-1.5 text-left transition-transform ${
                    premClaimed
                      ? 'border-[#E5B95C]/65 bg-gradient-to-r from-[#3B2668]/85 to-[#213B66]/85 opacity-85'
                      : premClaimable
                      ? 'border-[#FDE68A] bg-gradient-to-r from-[#7C3AED]/85 to-[#0EA5E9]/70 shadow-[0_0_18px_rgba(250,204,21,0.5)] active:scale-95'
                      : 'border-[#E5B95C]/70 bg-gradient-to-r from-[#58287C]/85 via-[#3B2B6E]/85 to-[#1E4B78]/85'
                  }`}
                >
                  <div className="flex w-7 shrink-0 flex-col items-center justify-center rounded-lg bg-[#120D2D]/80 py-1 text-[8px] font-black leading-tight text-amber-200">
                    <span>УР</span>
                    <span className="text-[11px] text-white">{tier.tier}</span>
                  </div>
                  <img
                    src={tier.premium.icon}
                    alt={tier.premium.label}
                    className="h-8 w-8 shrink-0 object-contain drop-shadow"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-[10.5px] font-black text-amber-100">
                      {tier.premium.label}
                    </p>
                    {tier.premium.sublabel && (
                      <p className="truncate text-[8.5px] font-semibold text-violet-100/80">
                        {tier.premium.sublabel}
                      </p>
                    )}
                  </div>
                  {premClaimed ? (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-500 text-white shadow">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  ) : !retention.passPremium ? (
                    <img
                      src="/assets/ui/icon_lock.png"
                      alt="Закрыто"
                      className="h-4 w-4 shrink-0 object-contain drop-shadow"
                    />
                  ) : null}
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom Dual CTA Bar (Exact Photo 2!) */}
        <div className="shrink-0 space-y-1.5 px-3 pb-3 pt-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={claimableCount === 0}
              onClick={() => {
                if (claimableCount === 0) return;
                soundEngine.unlock();
                soundEngine.play('win');
                onClaimAll();
              }}
              className="sn-btn-green relative flex h-11 items-center justify-center gap-1.5 text-sm uppercase disabled:opacity-55"
            >
              <span>ЗАБРАТЬ</span>
              {claimableCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-300 px-1 text-[10px] font-black text-[#261202] shadow">
                  {claimableCount}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={retention.passPremium}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play(canAffordPass ? 'renovate' : 'ui_click');
                onActivatePass();
              }}
              className="sn-btn-gold flex h-11 flex-col items-center justify-center leading-none disabled:opacity-80"
            >
              <span className="inline-flex items-center gap-1 text-[12px] font-black uppercase">
                <Crown className="h-3.5 w-3.5 fill-amber-100 text-amber-100" />
                {retention.passPremium ? 'VIP АКТИВЕН' : 'ОТКРЫТЬ VIP'}
              </span>
              {!retention.passPremium && (
                <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9.5px] font-black text-[#4F2802]">
                  {isAdmin ? 'ADMIN' : (
                    <>
                      <img src="/assets/ui/icon_coin.png" alt="М" className="h-3 w-3 object-contain" />
                      {STAR_PASS_PRICE_COINS.toLocaleString('ru-RU')}
                    </>
                  )}
                </span>
              )}
            </button>
          </div>

          <p className="text-center text-[9.5px] font-bold uppercase tracking-widest text-amber-200/80">
            Сезон 1: Космическое Гнездо
          </p>
        </div>
      </div>
    </div>
  );
};
