import React from 'react';
import { Check, Clock, Crown, Lock } from 'lucide-react';
import { useBobGame } from '../context/BobGameContext';
import { BATTLE_PASS_25, getEquipmentDef } from '../data/bobData';
import type { PassReward } from '../types/bobGame';

export const BattlePassTab: React.FC = () => {
  const { state, passLevel, passXpInTier, passXpReq, unlockGoldPass, claimPassReward, t } = useBobGame();
  const xpPct = Math.min(100, Math.round((passXpInTier / Math.max(1, passXpReq)) * 100));

  const renderRewardPreview = (r: PassReward) => {
    if (r.itemId) {
      const def = getEquipmentDef(r.itemId);
      return (
        <div className="flex flex-col items-center">
          <img src={def?.icon || '/assets/bob/extras/weapon_gold_gatling.png'} alt="" className="h-10 w-10 object-contain drop-shadow" />
          <span className="line-clamp-1 text-[8px] font-black text-white">{def ? t(def.nameKey) : ''}</span>
        </div>
      );
    }
    if (r.gems) {
      return (
        <div className="flex flex-col items-center">
          <img src="/assets/bob/slot/gem.png" alt="" className="h-9 w-9 object-contain drop-shadow" />
          <span className="text-[9.5px] font-black text-white">{t('gems_short', { n: r.gems })}</span>
        </div>
      );
    }
    if (r.energy) {
      return (
        <div className="flex flex-col items-center">
          <img src="/assets/bob/shop/energy_can.png" alt="" className="h-9 w-9 object-contain drop-shadow" />
          <span className="text-[9.5px] font-black text-white">{t('energy_short', { n: r.energy })}</span>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center">
        <img src="/assets/bob/slot/coins.png" alt="" className="h-9 w-9 object-contain drop-shadow" />
        <span className="text-[9px] font-black text-white">{(r.coins || 0).toLocaleString()}</span>
      </div>
    );
  };

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 46px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 74px)',
      }}
      className="relative h-[100dvh] w-full overflow-y-auto bg-gradient-to-b from-[#0E74D0] via-[#1399D6] to-[#0A3472] no-scrollbar"
    >
      {/* Festive Carnival Bunting Banner */}
      <div className="bob-bunting pointer-events-none h-5 w-full opacity-95" />

      <div className="mx-auto max-w-[468px] space-y-2.5 px-2.5 pt-1">
        {/* Bold 2-Line Header (matching input_file_10.png) */}
        <div className="text-center leading-tight">
          <p className="bob-outline-sm text-[11px] font-black uppercase tracking-wider text-white">
            {t('pass_title')}
          </p>
          <h2 className="bob-font bob-outline-text text-xl font-black uppercase text-[#FFE654]">
            {t('pass_subtitle')}
          </h2>
        </div>

        {/* Gold VIP Pass Card + XP Bar + Countdown */}
        <div className="bob-panel grid grid-cols-[142px_1fr] items-center gap-2.5 bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A] p-2.5">
          {state.goldPassUnlocked ? (
            <div className="flex flex-col items-center rounded-2xl border-[3px] border-[#101E42] bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] p-2 text-center text-[#3D1C02] shadow-[0_4px_0_#78350F]">
              <Crown className="h-6 w-6 fill-amber-100" />
              <span className="text-[10px] font-black uppercase">{t('pass_vip_active')}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={unlockGoldPass}
              className="bob-btn bob-btn-gold bob-chamfer flex flex-col items-center justify-center px-2 py-2 leading-tight"
            >
              <Crown className="h-5 w-5" />
              <span className="text-[9.5px] font-black uppercase">{t('pass_unlock_gold')}</span>
              <span className="text-[8.5px] font-extrabold">({t('pass_vip_price', { n: 250 })})</span>
            </button>
          )}

          <div className="space-y-1">
            <p className="bob-font bob-outline-sm text-sm font-black uppercase text-white">
              {t('pass_level', { cur: passLevel })}
            </p>
            <div className="h-4 overflow-hidden rounded-full border-2 border-[#101E42] bg-[#0B2A5B]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#E879F9] to-[#FDE047] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[8.5px] font-extrabold text-cyan-100">
              <span>{t('pass_xp', { cur: passXpInTier, req: passXpReq, next: Math.min(25, passLevel + 1) })}</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0B224B]/85 px-2 py-0.5 text-[8px] font-black text-amber-200">
              <Clock className="h-2.5 w-2.5" /> {t('pass_days_left')}
            </span>
          </div>
        </div>

        {/* Sticky Left Track Labels + 25-Tier Horizontal Dual Track */}
        <div className="bob-panel flex overflow-hidden bg-[#0A4E99]/92">
          {/* Left Sticky Flags Column (matching input_file_10.png) */}
          <div className="flex w-[64px] shrink-0 flex-col justify-between border-r-[3px] border-[#101E42] bg-gradient-to-b from-[#0284C7] via-[#0B3C82] to-[#B45309] py-2 text-center">
            <div className="flex h-[108px] flex-col items-center justify-center rounded-r-xl border-y-2 border-r-2 border-[#101E42] bg-gradient-to-b from-[#7DD3FC] to-[#0284C7] px-1">
              <span className="bob-font bob-outline-sm text-[9px] font-black uppercase leading-tight text-white">
                {t('pass_free_track')}
              </span>
            </div>

            <div className="flex h-8 items-center justify-center bg-[#091F46]/90">
              <span className="text-[7.5px] font-black uppercase text-cyan-100">{t('pass_lvl_marks')}</span>
            </div>

            <div className="flex h-[112px] flex-col items-center justify-center gap-0.5 rounded-r-xl border-y-2 border-r-2 border-[#101E42] bg-gradient-to-b from-[#FEF08A] to-[#D97706] px-1">
              <Crown className="h-4.5 w-4.5 text-[#3D1C02]" />
              <span className="bob-font text-[8.5px] font-black uppercase leading-tight text-[#3D1C02]">
                {t('pass_gold_track')}
              </span>
            </div>
          </div>

          {/* Scrollable 25 Tiers */}
          <div className="flex flex-1 gap-2 overflow-x-auto p-2 no-scrollbar">
            {BATTLE_PASS_25.map((row) => {
              const reached = row.tier <= passLevel;
              const freeClaimed = state.claimedFreeTiers.includes(row.tier);
              const goldClaimed = state.claimedGoldTiers.includes(row.tier);
              const canClaimFree = reached && !freeClaimed;
              const canClaimGold = reached && state.goldPassUnlocked && !goldClaimed;
              const isTier25 = row.tier === 25;

              return (
                <div key={row.tier} className={`flex shrink-0 flex-col items-center gap-1.5 ${isTier25 ? 'w-[100px]' : 'w-[84px]'}`}>
                  {/* FREE TRACK */}
                  <div
                    className={`flex h-[108px] w-full flex-col items-center justify-between rounded-2xl border-2 border-[#101E42] bg-gradient-to-b from-[#38BDF8] to-[#0284C7] p-1.5 text-center ${
                      canClaimFree ? 'ring-2 ring-[#4ADE80] shadow-[0_0_12px_rgba(74,222,128,0.65)]' : ''
                    }`}
                  >
                    <span className="text-[8px] font-black text-white">{t('pass_tier', { n: row.tier })}</span>
                    {renderRewardPreview(row.free)}
                    {freeClaimed ? (
                      <span className="inline-flex w-full items-center justify-center gap-0.5 rounded-lg bg-emerald-600 py-0.5 text-[7.5px] font-black text-white">
                        <Check className="h-2.5 w-2.5" /> {t('pass_claimed')}
                      </span>
                    ) : canClaimFree ? (
                      <button
                        type="button"
                        onClick={() => claimPassReward(row.tier, 'free')}
                        className="bob-btn bob-btn-green w-full py-0.5 text-[7.5px] uppercase"
                      >
                        {t('pass_claim')}
                      </button>
                    ) : (
                      <span className="w-full rounded-lg bg-black/30 py-0.5 text-[7.5px] font-black text-white/75">
                        {t('pass_locked')}
                      </span>
                    )}
                  </div>

                  {/* LEVEL NODE */}
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#101E42] text-xs font-black ${
                      isTier25
                        ? 'bg-gradient-to-b from-[#FDE047] to-[#EA580C] text-white'
                        : reached
                        ? 'bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] text-[#3D1C02]'
                        : 'bg-[#1E293B] text-slate-300'
                    }`}
                  >
                    {row.tier}
                  </div>

                  {/* GOLD TRACK */}
                  <div
                    className={`relative flex h-[112px] w-full flex-col items-center justify-between rounded-2xl border-2 border-[#101E42] p-1.5 text-center ${
                      isTier25
                        ? 'bg-gradient-to-b from-[#FFF57A] via-[#F59E0B] to-[#9A3412] shadow-[0_0_16px_rgba(250,204,21,0.75)]'
                        : 'bg-gradient-to-b from-[#FDE047] via-[#F59E0B] to-[#C2410C]'
                    } ${canClaimGold ? 'ring-2 ring-[#4ADE80]' : ''}`}
                  >
                    {!state.goldPassUnlocked && (
                      <Lock className="absolute right-1 top-1 h-3 w-3 text-[#3D1C02]" />
                    )}
                    <span className="text-[8px] font-black text-[#3D1C02]">
                      {isTier25 ? t('pass_max_reward') : t('pass_vip')}
                    </span>
                    {renderRewardPreview(row.gold)}
                    {goldClaimed ? (
                      <span className="inline-flex w-full items-center justify-center gap-0.5 rounded-lg bg-emerald-700 py-0.5 text-[7.5px] font-black text-white">
                        <Check className="h-2.5 w-2.5" /> {t('pass_claimed')}
                      </span>
                    ) : canClaimGold ? (
                      <button
                        type="button"
                        onClick={() => claimPassReward(row.tier, 'gold')}
                        className="bob-btn bob-btn-green w-full py-0.5 text-[7.5px] uppercase"
                      >
                        {t('pass_claim')}
                      </button>
                    ) : (
                      <span className="w-full rounded-lg bg-black/25 py-0.5 text-[7.5px] font-black text-white">
                        {t('pass_locked')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Tier 25 Ultimate Prize Showcase (matching input_file_10.png) */}
        <div className="bob-panel flex items-center gap-3 bg-gradient-to-r from-[#0F2A5C] via-[#1E3A8A] to-[#0F2A5C] p-2.5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-[3px] border-[#FDE047] bg-gradient-to-b from-[#F59E0B] to-[#92400E] shadow-[0_0_16px_rgba(250,204,21,0.55)]">
            <img src="/assets/bob/extras/weapon_gold_gatling.png" alt="" className="h-14 w-14 object-contain" />
          </div>
          <div className="leading-tight">
            <p className="text-[9.5px] font-black uppercase text-amber-300">{t('pass_ultimate_title')}</p>
            <p className="bob-font bob-outline-sm text-sm font-black uppercase text-white">
              {t('pass_ultimate_name')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
