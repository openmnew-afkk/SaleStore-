import React from 'react';
import { Check, Clock, Crown, Lock } from 'lucide-react';
import { SpriteButton } from './SpriteButton';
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
          <img src={def?.icon || '/assets/bob/ult/items/wpn_6_dragon.png'} alt="" className="h-10 w-10 object-contain drop-shadow" />
          <span className="line-clamp-1 text-[7.5px] font-black text-[#101E42]">{def ? t(def.nameKey) : ''}</span>
        </div>
      );
    }
    if (r.gems) {
      return (
        <div className="flex flex-col items-center">
          <img src="/assets/bob/ult/currency/cur_gem.png" alt="" className="h-9 w-9 object-contain drop-shadow" />
          <span className="text-[9px] font-black text-[#101E42]">{t('gems_short', { n: r.gems })}</span>
        </div>
      );
    }
    if (r.energy) {
      return (
        <div className="flex flex-col items-center">
          <img src="/assets/bob/ult/currency/cur_energy.png" alt="" className="h-9 w-9 object-contain drop-shadow" />
          <span className="text-[9px] font-black text-[#101E42]">{t('energy_short', { n: r.energy })}</span>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center">
        <img src="/assets/bob/ult/currency/cur_coins.png" alt="" className="h-9 w-9 object-contain drop-shadow" />
        <span className="text-[9px] font-black text-[#101E42]">{(r.coins || 0).toLocaleString()}</span>
      </div>
    );
  };

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 66px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 116px)',
      }}
      className="relative h-[100dvh] w-full overflow-y-auto bg-gradient-to-b from-[#0E74D0] via-[#1399D6] to-[#0A3472] no-scrollbar"
    >
      <div className="bob-bunting pointer-events-none h-5 w-full opacity-95" />

      <div className="mx-auto max-w-[468px] space-y-2.5 px-2.5 pt-1">
        {/* Title in Studio Gold Banner (#39) — generous safe padding so text clears gold rim */}
        <div className="relative mx-auto flex h-[60px] max-w-[366px] flex-col items-center justify-center px-8 py-2.5 leading-tight">
          <img src="/assets/bob/ult/chrome/banner_gold.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
          <p className="relative z-10 text-[8.5px] font-black uppercase text-[#7C2D12]">{t('pass_title')}</p>
          <h2 className="bob-font relative z-10 text-[13.5px] font-black uppercase text-[#3D1C02]">
            {t('pass_subtitle')}
          </h2>
        </div>

        {/* Gold VIP Pass Card + XP Bar */}
        <div className="bob-panel grid grid-cols-[148px_1fr] items-center gap-2.5 bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A] p-2.5">
          {state.goldPassUnlocked ? (
            <div className="flex flex-col items-center rounded-2xl border-[3px] border-[#101E42] bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] p-2 text-center text-[#3D1C02]">
              <Crown className="h-6 w-6 fill-amber-100" />
              <span className="text-[9.5px] font-black uppercase">{t('pass_vip_active')}</span>
            </div>
          ) : (
            <SpriteButton variant="gold" onClick={unlockGoldPass} className="h-[64px] w-full py-1.5">
              <Crown className="h-3.5 w-3.5" />
              <span className="text-[9px] font-black uppercase leading-tight">{t('pass_unlock_gold')}</span>
              <span className="text-[7.5px] font-extrabold leading-tight">({t('pass_vip_price', { n: 250 })})</span>
            </SpriteButton>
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
            <p className="text-[8.5px] font-extrabold text-cyan-100">
              {t('pass_xp', { cur: passXpInTier, req: passXpReq, next: Math.min(25, passLevel + 1) })}
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0B224B]/85 px-2 py-0.5 text-[8px] font-black text-amber-200">
              <Clock className="h-2.5 w-2.5" /> {t('pass_days_left')}
            </span>
          </div>
        </div>

        {/* Sticky Track Labels + 25-Tier Horizontal Dual Track using Studio card_blue/card_gold (#39) */}
        <div className="bob-panel flex overflow-hidden bg-[#0A4E99]/92">
          <div className="flex w-[64px] shrink-0 flex-col justify-between border-r-[3px] border-[#101E42] bg-gradient-to-b from-[#0284C7] via-[#0B3C82] to-[#B45309] py-2 text-center">
            <div className="flex h-[138px] flex-col items-center justify-center rounded-r-xl border-y-2 border-r-2 border-[#101E42] bg-gradient-to-b from-[#7DD3FC] to-[#0284C7] px-1">
              <span className="bob-font bob-outline-sm text-[8.5px] font-black uppercase leading-tight text-white">
                {t('pass_free_track')}
              </span>
            </div>
            <div className="flex h-8 items-center justify-center bg-[#091F46]/90">
              <span className="text-[7.5px] font-black uppercase text-cyan-100">{t('pass_lvl_marks')}</span>
            </div>
            <div className="flex h-[142px] flex-col items-center justify-center gap-0.5 rounded-r-xl border-y-2 border-r-2 border-[#101E42] bg-gradient-to-b from-[#FEF08A] to-[#D97706] px-1">
              <Crown className="h-4 w-4 text-[#3D1C02]" />
              <span className="bob-font text-[8px] font-black uppercase leading-tight text-[#3D1C02]">
                {t('pass_gold_track')}
              </span>
            </div>
          </div>

          <div className="flex flex-1 gap-2 overflow-x-auto p-2 no-scrollbar">
            {BATTLE_PASS_25.map((row) => {
              const reached = row.tier <= passLevel;
              const freeClaimed = state.claimedFreeTiers.includes(row.tier);
              const goldClaimed = state.claimedGoldTiers.includes(row.tier);
              const canClaimFree = reached && !freeClaimed;
              const canClaimGold = reached && state.goldPassUnlocked && !goldClaimed;
              const isTier25 = row.tier === 25;

              return (
                <div key={row.tier} className={`flex shrink-0 flex-col items-center gap-1.5 ${isTier25 ? 'w-[106px]' : 'w-[96px]'}`}>
                  {/* FREE TRACK — Real PNG card_blue.png with safe inner padding */}
                  <div className={`relative flex h-[138px] w-full flex-col items-center justify-between px-3.5 py-4 text-center ${canClaimFree ? 'drop-shadow-[0_0_8px_rgba(74,222,128,0.8)]' : ''}`}>
                    <img src="/assets/bob/ult/chrome/card_blue.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
                    <span className="relative z-10 text-[7.5px] font-black text-[#0E3675]">{t('pass_tier', { n: row.tier })}</span>
                    <div className="relative z-10">{renderRewardPreview(row.free)}</div>
                    <div className="relative z-10 w-full">
                      {freeClaimed ? (
                        <span className="inline-flex w-full items-center justify-center gap-0.5 rounded-lg bg-emerald-600 py-0.5 text-[7px] font-black text-white">
                          <Check className="h-2.5 w-2.5" /> {t('pass_claimed')}
                        </span>
                      ) : canClaimFree ? (
                        <SpriteButton variant="green" onClick={() => claimPassReward(row.tier, 'free')} className="h-6 w-full text-[7px] uppercase">
                          {t('pass_claim')}
                        </SpriteButton>
                      ) : (
                        <span className="block w-full rounded-lg bg-slate-600/70 py-0.5 text-[6.5px] font-black text-white">
                          {t('pass_locked')}
                        </span>
                      )}
                    </div>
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

                  {/* GOLD TRACK — Real PNG card_gold.png with safe inner padding */}
                  <div className={`relative flex h-[142px] w-full flex-col items-center justify-between px-3.5 py-4 text-center ${canClaimGold || isTier25 ? 'drop-shadow-[0_0_10px_rgba(250,204,21,0.85)]' : ''}`}>
                    <img
                      src={row.gold.itemId && !isTier25 ? '/assets/bob/ult/chrome/card_purple.png' : '/assets/bob/ult/chrome/card_gold.png'}
                      alt=""
                      className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                    />
                    {!state.goldPassUnlocked && (
                      <Lock className="absolute right-3.5 top-3.5 z-20 h-3 w-3 text-[#78350F]" />
                    )}
                    <span className="relative z-10 text-[7px] font-black text-[#78350F]">
                      {isTier25 ? t('pass_max_reward') : t('pass_vip')}
                    </span>
                    <div className="relative z-10">{renderRewardPreview(row.gold)}</div>
                    <div className="relative z-10 w-full">
                      {goldClaimed ? (
                        <span className="inline-flex w-full items-center justify-center gap-0.5 rounded-lg bg-emerald-700 py-0.5 text-[7px] font-black text-white">
                          <Check className="h-2.5 w-2.5" /> {t('pass_claimed')}
                        </span>
                      ) : canClaimGold ? (
                        <SpriteButton variant="green" onClick={() => claimPassReward(row.tier, 'gold')} className="h-6 w-full text-[7px] uppercase">
                          {t('pass_claim')}
                        </SpriteButton>
                      ) : (
                        <span className="block w-full rounded-lg bg-[#78350F]/65 py-0.5 text-[6.5px] font-black text-amber-100">
                          {t('pass_locked')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tier 25 Ultimate Prize Showcase (Dragon Gatling!) */}
        <div className="bob-panel flex items-center gap-3 bg-gradient-to-r from-[#0F2A5C] via-[#1E3A8A] to-[#0F2A5C] p-2.5">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <img src="/assets/bob/ult/frames/frame_legendary.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
            <img src="/assets/bob/ult/items/wpn_6_dragon.png" alt="" className="relative z-10 h-12 w-12 object-contain" />
          </div>
          <div className="leading-tight">
            <p className="text-[9px] font-black uppercase text-amber-300">{t('pass_ultimate_title')}</p>
            <p className="bob-font bob-outline-sm text-sm font-black uppercase text-white">
              {t('pass_ultimate_name')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
