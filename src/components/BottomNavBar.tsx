import React from 'react';
import { soundEngine } from '../game/soundEngine';

interface BottomNavBarProps {
  activeModal: string;
  homeView: 'map' | 'base';
  currentLevel: number;
  launchBusy: boolean;
  questsBadge: number;
  passBadge: number;
  onOpenShop: () => void;
  onOpenMapOrMissions: () => void;
  onPressCenterStar: () => void;
  onOpenLeague: () => void;
  onOpenPass: () => void;
}

const GoldWing: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <svg
    viewBox="0 0 28 60"
    className={`pointer-events-none absolute top-1/2 h-[54px] w-[24px] -translate-y-1/2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.75)] ${
      side === 'left' ? '-left-[17px]' : '-right-[17px] -scale-x-100'
    }`}
  >
    <defs>
      <linearGradient id={`wingGold_${side}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFF2AE" />
        <stop offset="48%" stopColor="#F0B941" />
        <stop offset="100%" stopColor="#9A610C" />
      </linearGradient>
    </defs>
    <path
      d="M27,6 C17,4 8,2 1,2 C4,10 9,15 16,18 C9,17 4,17 1,19 C6,26 12,30 19,31 C11,32 7,34 5,37 C11,42 18,45 27,46 Z"
      fill={`url(#wingGold_${side})`}
      stroke="#5C3806"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M24,11 C17,10 11,9 6,8"
      stroke="#FFF7CC"
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.7"
    />
    <path
      d="M24,25 C17,24 12,23 7,22"
      stroke="#FFF7CC"
      strokeWidth="1"
      strokeLinecap="round"
      opacity="0.55"
    />
  </svg>
);

const CornerGem: React.FC<{ className: string; fill?: string }> = ({
  className,
  fill = '#38E0F0',
}) => (
  <svg
    viewBox="0 0 16 16"
    className={`pointer-events-none absolute z-20 h-3 w-3 drop-shadow-[0_0_5px_rgba(56,224,240,0.85)] ${className}`}
  >
    <polygon
      points="8,1 15,8 8,15 1,8"
      fill={fill}
      stroke="#F5D37B"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeModal,
  homeView,
  currentLevel,
  launchBusy,
  questsBadge,
  passBadge,
  onOpenShop,
  onOpenMapOrMissions,
  onPressCenterStar,
  onOpenLeague,
  onOpenPass,
}) => {
  const isShop = activeModal === 'shop';
  const isMap = activeModal === 'quests' || (activeModal === 'none' && homeView === 'map');
  const isLeague = activeModal === 'league';
  const isPass = activeModal === 'pass';

  return (
    <footer
      style={{ paddingBottom: 'max(10px, var(--app-safe-bottom))' }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[468px] px-5"
    >
      <div className="pointer-events-auto relative">
        {/* Exact Photo 1 Sculpted Golden Side Wings */}
        <GoldWing side="left" />
        <GoldWing side="right" />

        {/* 4 Cyan Diamond Corner Jewels + Bottom Center Amethyst Jewel */}
        <CornerGem className="-left-1.5 -top-1.5" />
        <CornerGem className="-right-1.5 -top-1.5" />
        <CornerGem className="-bottom-1.5 -left-1.5" />
        <CornerGem className="-bottom-1.5 -right-1.5" />
        <CornerGem className="-bottom-2 left-1/2 -translate-x-1/2 h-3.5 w-3.5" fill="#C084FC" />

        {/* Double Gold-Beveled Dock Body */}
        <nav
          className="relative grid grid-cols-5 items-stretch overflow-visible rounded-[16px] border-2 border-[#ECC05E] shadow-[0_0_0_1.5px_#4D3107,0_14px_34px_rgba(2,6,22,0.92),inset_0_1.5px_0_rgba(255,244,196,0.45)]"
          style={{
            background:
              'linear-gradient(180deg, #27235C 0%, #171640 58%, #10112F 100%)',
          }}
        >
          {/* 1. Shop */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              onOpenShop();
            }}
            className={`relative flex h-[56px] flex-col items-center justify-center gap-0.5 rounded-l-[14px] border-r border-[#E5B95C]/30 transition-all active:scale-95 ${
              isShop ? 'bg-gradient-to-b from-amber-400/28 to-amber-600/10' : ''
            }`}
          >
            <img
              src="/assets/ui/nav_shop.png"
              alt="Магазин"
              className="h-7 w-7 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
            <span className="text-[8.5px] font-black uppercase tracking-tight text-amber-100">
              Магазин
            </span>
          </button>

          {/* 2. Map / Missions */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              onOpenMapOrMissions();
            }}
            className={`relative flex h-[56px] flex-col items-center justify-center gap-0.5 border-r border-[#E5B95C]/30 transition-all active:scale-95 ${
              isMap ? 'bg-gradient-to-b from-cyan-400/22 to-blue-600/10' : ''
            }`}
          >
            <img
              src="/assets/ui/nav_map.png"
              alt="Карта"
              className="h-7 w-7 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
            <span className="text-[8.5px] font-black uppercase tracking-tight text-amber-100">
              Миссии
            </span>
            {questsBadge > 0 && (
              <span className="absolute right-1.5 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-white/75 bg-rose-500 px-1 text-[8px] font-black text-white shadow">
                {questsBadge}
              </span>
            )}
          </button>

          {/* 3. Elevated Center Glowing Gold Star Pedestal (HOME / PLAY) */}
          <button
            type="button"
            disabled={launchBusy}
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              onPressCenterStar();
            }}
            className="sn-home-star-tab relative -mt-2 flex h-[64px] flex-col items-center justify-end overflow-visible rounded-t-[14px] border-t-2 border-[#FFE684] pb-1.5 transition-transform active:scale-95 disabled:opacity-70"
          >
            {/* Rotating Golden Starburst Behind Star */}
            <div className="sn-sunbeam-spin star-ray-burst pointer-events-none absolute -top-9 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full opacity-75" />
            <img
              src="/assets/ui/nav_home_star.png"
              alt="Играть"
              className="pointer-events-none absolute -top-7 left-1/2 h-[62px] w-[62px] -translate-x-1/2 object-contain drop-shadow-[0_0_18px_rgba(250,204,21,0.85)]"
            />
            <span className="sn-gold-text relative z-10 text-[9.5px] font-black uppercase leading-none tracking-wide">
              {activeModal !== 'none' ? 'ДОМ' : `УР. ${currentLevel}`}
            </span>
          </button>

          {/* 4. League / Clans & Crew */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              onOpenLeague();
            }}
            className={`relative flex h-[56px] flex-col items-center justify-center gap-0.5 border-l border-[#E5B95C]/30 transition-all active:scale-95 ${
              isLeague ? 'bg-gradient-to-b from-violet-400/26 to-indigo-600/10' : ''
            }`}
          >
            <img
              src="/assets/ui/nav_clans.png"
              alt="Лига"
              className="h-7 w-7 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
            <span className="text-[8.5px] font-black uppercase tracking-tight text-amber-100">
              Лига
            </span>
          </button>

          {/* 5. Star Pass */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              onOpenPass();
            }}
            className={`relative flex h-[56px] flex-col items-center justify-center gap-0.5 rounded-r-[14px] border-l border-[#E5B95C]/30 transition-all active:scale-95 ${
              isPass ? 'bg-gradient-to-b from-amber-400/28 to-orange-600/10' : ''
            }`}
          >
            <img
              src="/assets/ui/nav_pass.png"
              alt="Пропуск"
              className="h-7 w-7 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
            <span className="text-[8.5px] font-black uppercase tracking-tight text-amber-100">
              Пропуск
            </span>
            {passBadge > 0 && (
              <span className="absolute right-1.5 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-white/75 bg-emerald-400 px-1 text-[8px] font-black text-[#052e16] shadow">
                {passBadge}
              </span>
            )}
          </button>
        </nav>
      </div>
    </footer>
  );
};
