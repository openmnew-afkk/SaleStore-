import React from 'react';
import { Check, Crown, Lock } from 'lucide-react';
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
          <img src={def?.icon || '/assets/bob/extras/weapon_gold_gatling.png'} alt="" className="h-10 w-10 object-contain" />
          <span className="line-clamp-1 text-[8px] font-black text-white">{def ? t(def.nameKey) : ''}</span>
        </div>
      );
    }
    if (r.gems) {
      return (
        <div className="flex flex-col items-center">
          <img src="/assets/bob/slot/gem.png" alt="" className="h-9 w-9 object-contain" />
          <span className="text-[9.5px] font-black text-white">{t('gems_short', { n: r.gems })}</span>
        </div>
      );
    }
    if (r.energy) {
      return (
        <div className="flex flex-col items-center">
          <img src="/assets/bob/slot/shield.png" alt="" className="h-9 w-9 object-contain" />
          <span className="text-[9.5px] font-black text-white">{t('energy_short', { n: r.energy })}</span>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center">
        <img src="/assets/bob/slot/coins.png" alt="" className="h-9 w-9 object-contain" />
        <span className="text-[9px] font-black text-white">{(r.coins || 0).toLocaleString()}</span>
      </div>
    );
  };

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 48px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 84px)',
      }}
      className="h-[100dvh] w-full overflow-y-auto bg-gradient-to-b from-[#0C66B8] via-[#1399D6] to-[#0B3C82] px-2.5 no-scrollbar"
    >
      <div className="mx-auto max-w-[468px] space-y-3 pt-1">
        {/* Header */}
        <div className="text-center">
          <p className="bob-outline-sm text-[11px] font-black uppercase text-cyan-100">{t('pass_title')}</p>
          <h2 className="bob-font bob-outline-text text-xl font-black uppercase text-[#FFE654]">
            {t('pass_subtitle')}
          </h2>
        </div>

        {/* Gold VIP Pass Card + XP Progress */}
        <div className="bob-panel grid grid-cols-[138px_1fr] items-center gap-2.5 bg-gradient-to-r from-[#2563EB] to-[#1E3A8A] p-2.5">
          {state.goldPassUnlocked ? (
            <div className="flex flex-col items-center rounded-2xl border-2 border-[#101E42] bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] p-2 text-center text-[#3D1C02]">
              <Crown className="h-6 w-6 fill-amber-100" />
              <span className="text-[10px] font-black uppercase">{t('pass_vip_active')}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={unlockGoldPass}
              className="bob-btn bob-btn-gold flex flex-col items-center justify-center px-2 py-2.5 leading-tight"
            >
              <Crown className="h-5 w-5" />
              <span className="text-[10px] font-black uppercase">{t('pass_unlock_gold')}</span>
              <span className="text-[9px] font-extrabold">({t('pass_vip_price', { n: 250 })})</span>
            </button>
          )}

          <div className="space-y-1">
            <p className="bob-font bob-outline-sm text-sm font-black text-white">
              {t('pass_level', { cur: passLevel })}
            </p>
            <div className="h-4 overflow-hidden rounded-full border-2 border-[#101E42] bg-[#0B2A5B]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#E879F9] to-[#FDE047] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <p className="text-[9.5px] font-bold text-cyan-100">
              {t('pass_xp', { cur: passXpInTier, req: passXpReq, next: Math.min(25, passLevel + 1) })}
            </p>
          </div>
        </div>

        {/* Tier 25 Ultimate Prize Banner */}
        <div className="bob-panel flex items-center gap-3 bg-gradient-to-r from-[#F59E0B] via-[#EAB308] to-[#D97706] p-2.5">
          <img
            src="/assets/bob/extras/weapon_gold_gatling.png"
            alt=""
            className="h-14 w-14 shrink-0 rounded-2xl border-2 border-[#101E42] bg-amber-100/30 object-contain p-1"
          />
          <div>
            <p className="text-[9px] font-black uppercase text-[#3D1C02]">{t('pass_ultimate_title')}</p>
            <p className="bob-font bob-outline-sm text-xs font-black uppercase text-white">
              {t('pass_ultimate_name')}
            </p>
          </div>
        </div>

        {/* 25-Tier Horizontal Scrollable Dual Track */}
        <div className="bob-panel bg-[#0A4E99]/90 p-2.5">
          <div className="mb-2 flex items-center justify-between text-[10px] font-black uppercase">
            <span className="rounded-full border-2 border-[#101E42] bg-[#38BDF8] px-2.5 py-0.5 text-white">
              {t('pass_free_track')}
            </span>
            <span className="rounded-full border-2 border-[#101E42] bg-[#FACC15] px-2.5 py-0.5 text-[#3D1C02]">
              {t('pass_gold_track')}
            </span>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            {BATTLE_PASS_25.map((row) => {
              const reached = row.tier <= passLevel;
              const freeClaimed = state.claimedFreeTiers.includes(row.tier);
              const goldClaimed = state.claimedGoldTiers.includes(row.tier);
              const canClaimFree = reached && !freeClaimed;
              const canClaimGold = reached && state.goldPassUnlocked && !goldClaimed;

              return (
                <div key={row.tier} className="flex w-[86px] shrink-0 flex-col items-center gap-1.5">
                  {/* FREE TRACK */}
                  <div className="flex h-[108px] w-full flex-col items-center justify-between rounded-2xl border-2 border-[#101E42] bg-gradient-to-b from-[#38BDF8] to-[#0284C7] p-1.5 text-center">
                    <span className="text-[8.5px] font-black text-white">{t('pass_tier', { n: row.tier })}</span>
                    {renderRewardPreview(row.free)}
                    {freeClaimed ? (
                      <span className="inline-flex w-full items-center justify-center gap-0.5 rounded-lg bg-emerald-600 py-0.5 text-[8px] font-black text-white">
                        <Check className="h-2.5 w-2.5" /> {t('pass_claimed')}
                      </span>
                    ) : canClaimFree ? (
                      <button
                        type="button"
                        onClick={() => claimPassReward(row.tier, 'free')}
                        className="bob-btn bob-btn-green w-full py-0.5 text-[8px] uppercase"
                      >
                        {t('pass_claim')}
                      </button>
                    ) : (
                      <span className="w-full rounded-lg bg-black/30 py-0.5 text-[8px] font-black text-white/75">
                        {t('pass_locked')}
                      </span>
                    )}
                  </div>

                  {/* LEVEL NODE */}
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#101E42] text-xs font-black ${
                      reached
                        ? 'bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] text-[#3D1C02]'
                        : 'bg-[#1E293B] text-slate-300'
                    }`}
                  >
                    {row.tier}
                  </div>

                  {/* GOLD TRACK */}
                  <div className="relative flex h-[112px] w-full flex-col items-center justify-between rounded-2xl border-2 border-[#101E42] bg-gradient-to-b from-[#FDE047] via-[#F59E0B] to-[#C2410C] p-1.5 text-center">
                    {!state.goldPassUnlocked && (
                      <Lock className="absolute right-1 top-1 h-3 w-3 text-[#3D1C02]" />
                    )}
                    <span className="text-[8.5px] font-black text-[#3D1C02]">{t('pass_vip')}</span>
                    {renderRewardPreview(row.gold)}
                    {goldClaimed ? (
                      <span className="inline-flex w-full items-center justify-center gap-0.5 rounded-lg bg-emerald-700 py-0.5 text-[8px] font-black text-white">
                        <Check className="h-2.5 w-2.5" /> {t('pass_claimed')}
                      </span>
                    ) : canClaimGold ? (
                      <button
                        type="button"
                        onClick={() => claimPassReward(row.tier, 'gold')}
                        className="bob-btn bob-btn-green w-full py-0.5 text-[8px] uppercase"
                      >
                        {t('pass_claim')}
                      </button>
                    ) : (
                      <span className="w-full rounded-lg bg-black/25 py-0.5 text-[8px] font-black text-white">
                        {t('pass_locked')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
