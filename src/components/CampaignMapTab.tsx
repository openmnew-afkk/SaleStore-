import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShieldAlert, Star, Zap } from 'lucide-react';
import { SpriteButton } from './SpriteButton';
import { useBobGame } from '../context/BobGameContext';
import { getStageDef, STAGES_25 } from '../data/bobData';
import type { TabId } from '../types/bobGame';

interface CampaignMapTabProps {
  onNavigate: (tab: TabId) => void;
}

const MAP_HEIGHT = 1880;

export const CampaignMapTab: React.FC<CampaignMapTabProps> = ({ onNavigate }) => {
  const { state, stats, selectStage, t } = useBobGame();
  const [focusedStage, setFocusedStage] = useState(state.currentStage);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const totalStars = useMemo(
    () => Object.values(state.stageStars).reduce((a, b) => a + b, 0),
    [state.stageStars]
  );

  const stageDef = getStageDef(focusedStage);
  const unlocked = focusedStage <= state.maxUnlockedStage;
  const lowPower = stats.power < stageDef.powerReq;

  // Auto-scroll straight to currentStage on mount so players start at Stage 1 (not Stage 25!)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const cur = getStageDef(state.currentStage);
    const nodeY = (cur.mapY / 100) * MAP_HEIGHT;
    const targetTop = Math.max(0, nodeY - el.clientHeight * 0.56);
    el.scrollTo({ top: targetTop, behavior: 'auto' });
  }, [state.currentStage]);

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
      ref={scrollRef}
      style={{
        paddingBottom: 'calc(var(--app-safe-bottom) + 170px)',
      }}
      className="relative h-[100dvh] w-full overflow-y-auto bg-[#0D7CE0] no-scrollbar"
    >
      {/* Floating Gold Title Banner cleanly below TopHudBar — zero horizontal seam above map */}
      <div
        style={{ top: 'calc(var(--app-safe-top) + 68px)' }}
        className="pointer-events-none fixed inset-x-0 z-20 mx-auto flex max-w-[360px] flex-col items-center gap-0.5 px-3"
      >
        <div className="relative flex h-[44px] w-full items-center justify-center px-7">
          <img src="/assets/bob/ult/chrome/banner_gold.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow" />
          <span className="bob-font relative z-10 text-xs font-black uppercase text-[#3D1C02]">
            {t('map_title', { cur: state.currentStage })}
          </span>
        </div>
        <div className="bob-pill inline-flex items-center gap-1 bg-gradient-to-b from-[#FDE047] to-[#D97706] px-3 py-0.5 text-[10px] font-black text-[#3D1C02]">
          <Star className="h-3.5 w-3.5 fill-white text-[#101E42]" />
          {t('map_stars', { cur: totalStars, max: 75 })}
        </div>
      </div>

      {/* Full-bleed Tall Winding Map (1880px so zero nodes overlap!) */}
      <div
        style={{ height: `${MAP_HEIGHT}px` }}
        className="relative mx-auto w-full max-w-[468px]"
      >
        <img src="/assets/bob/bg/campaign_map.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />

        {/* Wooden Landmark Signs */}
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
          <path d={pathD} fill="none" stroke="#101E42" strokeWidth="2.2" strokeDasharray="1.8 2.2" strokeLinecap="round" />
          <path d={pathD} fill="none" stroke="#FFE654" strokeWidth="1.15" strokeDasharray="1.8 2.2" strokeLinecap="round" />
        </svg>

        {STAGES_25.map((s) => {
          const isDone = Boolean(state.stageStars[s.id]);
          const isActive = s.id === state.currentStage;
          const isFocused = s.id === focusedStage;
          const isOpen = s.id <= state.maxUnlockedStage;
          const isChestMilestone = s.id === 8 || s.id === 16 || s.id === 22;

          let nodeImg = '/assets/bob/ult/nodes/node_locked.png';
          if (s.isBoss) nodeImg = '/assets/bob/ult/nodes/node_boss.png';
          else if (isDone) nodeImg = '/assets/bob/ult/nodes/node_cleared.png';
          else if (isActive) nodeImg = '/assets/bob/ult/nodes/node_current.png';
          else if (isChestMilestone && isOpen) nodeImg = '/assets/bob/ult/nodes/node_chest.png';
          else if (isOpen) nodeImg = '/assets/bob/ult/nodes/node_open.png';

          const sizeCls = s.id === 25 ? 'h-[72px] w-[72px]' : s.isBoss ? 'h-[60px] w-[60px]' : isActive ? 'h-[56px] w-[56px]' : 'h-[48px] w-[48px]';

          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setFocusedStage(s.id)}
              style={{ left: `${s.mapX}%`, top: `${s.mapY}%` }}
              className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-transform active:scale-90 ${
                isFocused || isActive || s.isBoss ? 'z-20' : 'z-10'
              }`}
            >
              {isActive && (
                <img
                  src="/assets/bob/ult/heroes/bob_idle.png"
                  alt=""
                  className="bob-idle pointer-events-none absolute -left-11 -top-4 h-12 w-12 object-contain drop-shadow-[0_3px_4px_rgba(16,30,66,0.75)]"
                />
              )}

              <div className={`relative flex items-center justify-center rounded-full ${sizeCls} ${isFocused ? 'ring-4 ring-[#FDE047]' : ''}`}>
                <img
                  src={nodeImg}
                  alt={`Stage ${s.id}`}
                  className={`h-full w-full object-contain drop-shadow-[0_4px_6px_rgba(10,20,48,0.65)] ${
                    isActive ? 'animate-pulse' : ''
                  }`}
                />
                {!s.isBoss && !isDone && !isActive && isOpen && !isChestMilestone && (
                  <span className="bob-font bob-outline-sm absolute text-sm font-black text-white">{s.id}</span>
                )}
              </div>

              <span className={`mt-0.5 whitespace-nowrap rounded-full border-2 border-[#101E42] px-2 py-[1px] text-[7.5px] font-black ${
                s.isBoss ? 'bg-gradient-to-b from-[#EF4444] to-[#991B1B] text-amber-100' : 'bg-[#0E3675] text-white'
              }`}>
                {s.isBoss ? t('map_boss_tag', { n: s.id }) : t('map_stage_tag', { n: s.id })}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Fight Action Bar safely above BottomNavBar */}
      <div
        style={{ bottom: 'calc(var(--app-safe-bottom) + 88px)' }}
        className="fixed inset-x-0 z-30 mx-auto flex max-w-[460px] items-center justify-between gap-2 px-2.5"
      >
        <div
          className={`bob-panel flex w-[104px] flex-col items-center py-1 text-center leading-tight ${
            lowPower ? 'bg-gradient-to-b from-[#DC2626] to-[#7F1D1D]' : 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8]'
          }`}
        >
          <span className="flex items-center gap-0.5 text-[7.5px] font-black uppercase text-white">
            {lowPower && <ShieldAlert className="h-3 w-3 text-amber-300" />}
            {lowPower ? t('map_power_low') : t('map_power_req')}
          </span>
          <span className="bob-font bob-outline-sm text-sm font-black text-white">
            {stageDef.powerReq.toLocaleString()}
          </span>
        </div>

        <SpriteButton
          variant="wide_gold"
          disabled={!unlocked}
          onClick={() => {
            selectStage(focusedStage);
            onNavigate('slot');
          }}
          className="h-[56px] flex-1"
        >
          <span className="flex items-center gap-1 text-lg font-black uppercase">
            <Zap className="h-4 w-4 fill-current" />
            {unlocked ? t('map_fight') : t('map_locked')}
            <Zap className="h-4 w-4 fill-current" />
          </span>
          <span className="text-[9px] font-extrabold opacity-90">
            {stageDef.id} · {stageDef.isBoss && stageDef.bossNameKey ? t(stageDef.bossNameKey) : t('stage_prefix', { n: stageDef.id })}
          </span>
        </SpriteButton>

        <div className="bob-panel flex w-[104px] items-center justify-center gap-1 bg-gradient-to-b from-[#2563EB] to-[#1E3A8A] px-1.5 py-1 text-left leading-tight">
          <img src="/assets/bob/ult/currency/cur_coins.png" alt="" className="h-7 w-7 shrink-0 object-contain drop-shadow" />
          <div className="min-w-0">
            <span className="block text-[7.5px] font-black uppercase text-amber-200">{t('map_loot')}</span>
            <span className="bob-font bob-outline-sm block truncate text-[10px] font-black text-white">
              {stageDef.isBoss ? t('map_loot_x2') : `+${stageDef.rewardCoins.toLocaleString()}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
