import React, { useMemo, useState } from 'react';
import { Check, Crown, ShieldAlert, Skull, Star, Zap } from 'lucide-react';
import { useBobGame } from '../context/BobGameContext';
import { getStageDef, STAGES_25 } from '../data/bobData';
import type { TabId } from '../types/bobGame';

interface CampaignMapTabProps {
  onNavigate: (tab: TabId) => void;
}

export const CampaignMapTab: React.FC<CampaignMapTabProps> = ({ onNavigate }) => {
  const { state, stats, selectStage, t } = useBobGame();
  const [focusedStage, setFocusedStage] = useState(state.currentStage);

  const totalStars = useMemo(
    () => Object.values(state.stageStars).reduce((a, b) => a + b, 0),
    [state.stageStars]
  );

  const stageDef = getStageDef(focusedStage);
  const unlocked = focusedStage <= state.maxUnlockedStage;
  const lowPower = stats.power < stageDef.powerReq;

  const pathD = useMemo(() => {
    let d = `M ${STAGES_25[0].mapX} ${STAGES_25[0].mapY}`;
    for (let i = 1; i < STAGES_25.length; i++) {
      const p = STAGES_25[i - 1];
      const c = STAGES_25[i];
      const my = (p.mapY + c.mapY) / 2;
      d += ` C ${p.mapX} ${my}, ${c.mapX} ${my}, ${c.mapX} ${c.mapY}`;
    }
    return d;
  }, []);

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 46px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 148px)',
      }}
      className="h-[100dvh] w-full overflow-y-auto bg-[#0D7CE0] no-scrollbar"
    >
      {/* Top Campaign Plaque (matching input_file_15.png) */}
      <div className="sticky top-1 z-20 mx-auto mb-1 flex max-w-[440px] flex-col items-center gap-1 px-3">
        <div className="bob-pill bg-gradient-to-b from-[#1E40AF] to-[#172554] px-4 py-1 text-center">
          <span className="bob-font bob-outline-sm text-xs font-black uppercase text-white">
            {t('map_title', { cur: state.currentStage })}
          </span>
        </div>
        <div className="bob-pill inline-flex items-center gap-1 bg-gradient-to-b from-[#FDE047] to-[#D97706] px-3 py-0.5 text-[10px] font-black text-[#3D1C02]">
          <Star className="h-3.5 w-3.5 fill-white text-[#101E42]" />
          {t('map_stars', { cur: totalStars, max: 75 })}
        </div>
      </div>

      {/* Full-Bleed Winding Vertical Map */}
      <div className="relative mx-auto h-[1320px] w-full max-w-[468px]">
        <img src="/assets/bob/bg/campaign_map.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />

        {/* Wooden Landmark Signs (matching input_file_15.png) */}
        <div className="pointer-events-none absolute left-3 top-[24%] z-10 -rotate-6 rounded-lg border-2 border-[#451A03] bg-gradient-to-b from-[#F472B6] to-[#BE185D] px-2.5 py-0.5 shadow-[0_3px_0_#451A03]">
          <span className="bob-font bob-outline-sm text-[9px] font-black uppercase text-white">{t('map_sign_jelly')}</span>
        </div>
        <div className="pointer-events-none absolute right-3 top-[46%] z-10 rotate-3 rounded-lg border-2 border-[#451A03] bg-gradient-to-b from-[#B45309] to-[#78350F] px-2.5 py-0.5 shadow-[0_3px_0_#451A03]">
          <span className="bob-font bob-outline-sm text-[9px] font-black uppercase text-amber-100">{t('map_sign_cove')}</span>
        </div>
        <div className="pointer-events-none absolute left-3 top-[69%] z-10 -rotate-3 rounded-lg border-2 border-[#451A03] bg-gradient-to-b from-[#EA580C] to-[#9A3412] px-2.5 py-0.5 shadow-[0_3px_0_#451A03]">
          <span className="bob-font bob-outline-sm text-[9px] font-black uppercase text-white">{t('map_sign_reef')}</span>
        </div>

        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          <path d={pathD} fill="none" stroke="#101E42" strokeWidth="2.4" strokeDasharray="2 2.5" strokeLinecap="round" />
          <path d={pathD} fill="none" stroke="#FFE654" strokeWidth="1.25" strokeDasharray="2 2.5" strokeLinecap="round" />
        </svg>

        {STAGES_25.map((s) => {
          const isDone = Boolean(state.stageStars[s.id]);
          const isActive = s.id === state.currentStage;
          const isFocused = s.id === focusedStage;
          const isOpen = s.id <= state.maxUnlockedStage;
          const isMega = s.id === 25;

          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setFocusedStage(s.id)}
              style={{ left: `${s.mapX}%`, top: `${s.mapY}%` }}
              className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-transform active:scale-90 ${
                isFocused || isActive || isMega ? 'z-20' : 'z-10'
              }`}
            >
              {isActive && (
                <img
                  src="/assets/bob/bob_base.png"
                  alt=""
                  className="bob-idle pointer-events-none absolute -left-11 -top-5 h-12 w-12 object-contain drop-shadow-[0_3px_4px_rgba(16,30,66,0.75)]"
                />
              )}

              {isMega ? (
                <div className="relative flex flex-col items-center">
                  <Crown className="absolute -top-4 h-7 w-7 fill-[#FDE047] text-[#101E42] drop-shadow" />
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#101E42] bg-gradient-to-b from-[#FEF08A] via-[#F97316] to-[#991B1B] shadow-[0_5px_0_#101E42,0_0_22px_rgba(250,204,21,0.85)] ${
                      isFocused ? 'ring-4 ring-[#FDE047]' : ''
                    }`}
                  >
                    <img src="/assets/bob/enemies/captain_jaws.png" alt="Captain Jaws" className="h-14 w-14 rounded-full object-cover" />
                  </div>
                </div>
              ) : (
                <div
                  className={`flex items-center justify-center rounded-full border-[3px] border-[#101E42] font-black shadow-[0_4px_0_#101E42] ${
                    s.isBoss
                      ? 'h-14 w-14 bg-gradient-to-b from-[#FEF08A] via-[#F97316] to-[#DC2626] text-white'
                      : isDone
                      ? 'h-11 w-11 bg-gradient-to-b from-[#86EFAC] to-[#16A34A] text-white'
                      : isActive
                      ? 'h-12 w-12 animate-pulse bg-gradient-to-b from-[#F9A8D4] to-[#EC4899] text-white'
                      : isOpen
                      ? 'h-11 w-11 bg-gradient-to-b from-[#FDE047] to-[#D97706] text-[#3D1C02]'
                      : 'h-10 w-10 bg-slate-500 text-slate-200 opacity-85'
                  } ${isFocused ? 'ring-4 ring-[#FDE047]' : ''}`}
                >
                  {s.isBoss ? (
                    <Skull className="h-7 w-7 text-white drop-shadow" />
                  ) : isDone ? (
                    <Check className="h-6 w-6 stroke-[3.5]" />
                  ) : isOpen ? (
                    <Star className="h-5 w-5 fill-white text-[#101E42]" />
                  ) : (
                    <span className="bob-font bob-outline-sm text-sm">{s.id}</span>
                  )}
                </div>
              )}

              <span className={`mt-1 whitespace-nowrap rounded-full border-2 border-[#101E42] px-2 py-[1px] text-[8px] font-black ${
                s.isBoss ? 'bg-gradient-to-b from-[#EF4444] to-[#991B1B] text-amber-100' : 'bg-[#0E3675] text-white'
              }`}>
                {s.isBoss ? t('map_boss_tag', { n: s.id }) : t('map_stage_tag', { n: s.id })}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Fight Action Bar (matching input_file_15.png) */}
      <div
        style={{ bottom: 'calc(var(--app-safe-bottom) + 68px)' }}
        className="fixed inset-x-0 z-30 mx-auto flex max-w-[460px] items-center justify-between gap-2 px-2.5"
      >
        {/* Left Navy Power Shield Card */}
        <div
          className={`bob-panel flex w-[108px] flex-col items-center py-1 text-center leading-tight ${
            lowPower
              ? 'bg-gradient-to-b from-[#DC2626] to-[#7F1D1D]'
              : 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8]'
          }`}
        >
          <span className="flex items-center gap-0.5 text-[8px] font-black uppercase text-white">
            {lowPower && <ShieldAlert className="h-3 w-3 text-amber-300" />}
            {lowPower ? t('map_power_low') : t('map_power_req')}
          </span>
          <span className="bob-font bob-outline-sm text-sm font-black text-white">
            {stageDef.powerReq.toLocaleString()}
          </span>
        </div>

        {/* Center Huge Yellow FIGHT! Button */}
        <button
          type="button"
          disabled={!unlocked}
          onClick={() => {
            selectStage(focusedStage);
            onNavigate('slot');
          }}
          className={`bob-btn bob-chamfer flex h-[56px] flex-1 flex-col items-center justify-center leading-none ${
            unlocked ? 'bob-btn-yellow' : 'bg-slate-500 text-slate-200 opacity-80'
          }`}
        >
          <span className="flex items-center gap-1 text-lg font-black uppercase">
            <Zap className="h-4 w-4 fill-current" />
            {unlocked ? t('map_fight') : t('map_locked')}
            <Zap className="h-4 w-4 fill-current" />
          </span>
          <span className="mt-0.5 text-[9.5px] font-extrabold opacity-85">
            {stageDef.id} · {stageDef.isBoss && stageDef.bossNameKey ? t(stageDef.bossNameKey) : t('stage_prefix', { n: stageDef.id })}
          </span>
        </button>

        {/* Right Navy Loot Card with coin_pouch.png */}
        <div className="bob-panel flex w-[108px] items-center justify-center gap-1 bg-gradient-to-b from-[#2563EB] to-[#1E3A8A] px-1.5 py-1 text-left leading-tight">
          <img src="/assets/bob/shop/coin_pouch.png" alt="" className="h-8 w-8 shrink-0 object-contain drop-shadow" />
          <div className="min-w-0">
            <span className="block text-[7.5px] font-black uppercase text-amber-200">{t('map_loot')}</span>
            <span className="bob-font bob-outline-sm block truncate text-[10.5px] font-black text-white">
              {stageDef.isBoss ? t('map_loot_x2') : `+${stageDef.rewardCoins.toLocaleString()}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
