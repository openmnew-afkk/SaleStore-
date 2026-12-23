import React, { useMemo, useState } from 'react';
import { Check, Skull, Star, Zap } from 'lucide-react';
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
        paddingBottom: 'calc(var(--app-safe-bottom) + 150px)',
      }}
      className="h-[100dvh] w-full overflow-y-auto bg-[#0D7CE0] no-scrollbar"
    >
      {/* Top Campaign Plaque */}
      <div className="sticky top-1 z-20 mx-auto mb-2 flex max-w-[440px] flex-col items-center gap-1 px-3">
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

      {/* Winding Vertical Map */}
      <div className="relative mx-auto h-[1320px] w-full max-w-[468px]">
        <img src="/assets/bob/bg/campaign_map.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />

        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          <path d={pathD} fill="none" stroke="#101E42" strokeWidth="2.2" strokeDasharray="2 2.5" strokeLinecap="round" />
          <path d={pathD} fill="none" stroke="#FFE654" strokeWidth="1.2" strokeDasharray="2 2.5" strokeLinecap="round" />
        </svg>

        {STAGES_25.map((s) => {
          const isDone = Boolean(state.stageStars[s.id]);
          const isActive = s.id === state.currentStage;
          const isFocused = s.id === focusedStage;
          const isOpen = s.id <= state.maxUnlockedStage;

          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setFocusedStage(s.id)}
              style={{ left: `${s.mapX}%`, top: `${s.mapY}%` }}
              className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-transform active:scale-90 ${
                isFocused || isActive ? 'z-20' : 'z-10'
              }`}
            >
              {isActive && (
                <img
                  src="/assets/bob/bob_base.png"
                  alt=""
                  className="bob-idle pointer-events-none absolute -left-10 -top-4 h-11 w-11 object-contain drop-shadow-[0_3px_4px_rgba(16,30,66,0.7)]"
                />
              )}
              <div
                className={`flex items-center justify-center rounded-full border-[3px] border-[#101E42] font-black shadow-[0_4px_0_#101E42] ${
                  s.isBoss
                    ? 'h-14 w-14 bg-gradient-to-b from-[#FEF08A] via-[#F97316] to-[#DC2626] text-white'
                    : isDone
                    ? 'h-11 w-11 bg-gradient-to-b from-[#86EFAC] to-[#16A34A] text-white'
                    : isActive
                    ? 'h-12 w-12 animate-pulse bg-gradient-to-b from-[#F9A8D4] to-[#EC4899] text-white'
                    : isOpen
                    ? 'h-11 w-11 bg-gradient-to-b from-[#7DD3FC] to-[#0284C7] text-white'
                    : 'h-10 w-10 bg-slate-500 text-slate-200 opacity-85'
                } ${isFocused ? 'ring-4 ring-[#FDE047]' : ''}`}
              >
                {s.isBoss ? (
                  <Skull className="h-7 w-7 text-white drop-shadow" />
                ) : isDone ? (
                  <Check className="h-6 w-6 stroke-[3.5]" />
                ) : (
                  <span className="bob-font bob-outline-sm text-sm">{s.id}</span>
                )}
              </div>
              <span className="mt-1 rounded-full border-2 border-[#101E42] bg-[#0E3675] px-2 py-[1px] text-[8px] font-black text-white">
                {s.isBoss ? t('map_boss_tag', { n: s.id }) : t('map_stage_tag', { n: s.id })}
              </span>
            </button>
          );
        })}
      </div>

      {/* Fixed Bottom Fight Action Strip */}
      <div
        style={{ bottom: 'calc(var(--app-safe-bottom) + 74px)' }}
        className="fixed inset-x-0 z-30 mx-auto flex max-w-[456px] items-center justify-between gap-2 px-2.5"
      >
        <div className="bob-panel flex w-[108px] flex-col items-center bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] py-1.5 text-center leading-tight">
          <span className="text-[8.5px] font-black text-cyan-100">{t('map_power_req')}</span>
          <span className={`bob-font text-sm font-black ${stats.power >= stageDef.powerReq ? 'text-lime-300' : 'text-amber-300'}`}>
            {stageDef.powerReq.toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          disabled={!unlocked}
          onClick={() => {
            selectStage(focusedStage);
            onNavigate('slot');
          }}
          className={`bob-btn flex h-14 flex-1 flex-col items-center justify-center leading-none ${
            unlocked ? 'bob-btn-yellow' : 'bg-slate-500 text-slate-200 opacity-80'
          }`}
        >
          <span className="text-lg font-black uppercase">
            {unlocked ? t('map_fight') : t('map_locked')}
          </span>
          <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9.5px] font-extrabold">
            <Zap className="h-3 w-3" /> {stageDef.id} · {stageDef.isBoss && stageDef.bossNameKey ? t(stageDef.bossNameKey) : t('stage_prefix', { n: stageDef.id })}
          </span>
        </button>

        <div className="bob-panel flex w-[108px] flex-col items-center bg-gradient-to-b from-[#2563EB] to-[#1E3A8A] py-1.5 text-center leading-tight">
          <span className="text-[8.5px] font-black text-amber-200">{t('map_loot')}</span>
          <span className="bob-font text-[11px] font-black text-white">
            {stageDef.isBoss ? t('map_loot_x2') : `+${stageDef.rewardCoins.toLocaleString()}`}
          </span>
        </div>
      </div>
    </div>
  );
};
