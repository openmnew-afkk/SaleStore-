import React from 'react';
import { soundEngine } from '../game/soundEngine';

interface BottomNavBarProps {
  activeModal: string;
  homeView: 'map' | 'base';
  questsBadge: number;
  passBadge: number;
  baseBadge: number;
  onOpenShop: () => void;
  onOpenMap: () => void;
  onOpenHome: () => void;
  onOpenClans: () => void;
  onOpenPass: () => void;
}

const GoldWing: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <svg
    viewBox="0 0 28 60"
    className={`pointer-events-none absolute top-1/2 h-[54px] w-[22px] -translate-y-1/2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.75)] ${
      side === 'left' ? '-left-[15px]' : '-right-[15px] -scale-x-100'
    }`}
  >
    <defs>
      <linearGradient id={`wingGold_${side}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFF0B3" />
        <stop offset="48%" stopColor="#E5B95C" />
        <stop offset="100%" stopColor="#9E7022" />
      </linearGradient>
    </defs>
    <path
      d="M27,6 C17,4 8,2 1,2 C4,10 9,15 16,18 C9,17 4,17 1,19 C6,26 12,30 19,31 C11,32 7,34 5,37 C11,42 18,45 27,46 Z"
      fill={`url(#wingGold_${side})`}
      stroke="#5C3806"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

const CornerGem: React.FC<{ className: string; fill?: string }> = ({
  className,
  fill = '#5CE7FF',
}) => (
  <svg
    viewBox="0 0 16 16"
    className={`pointer-events-none absolute z-20 h-3 w-3 drop-shadow-[0_0_6px_rgba(92,231,255,0.85)] ${className}`}
  >
    <polygon
      points="8,1 15,8 8,15 1,8"
      fill={fill}
      stroke="#FFF0B3"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeModal,
  homeView,
  questsBadge,
  passBadge,
  baseBadge,
  onOpenShop,
  onOpenMap,
  onOpenHome,
  onOpenClans,
  onOpenPass,
}) => {
  const isShop = activeModal === 'shop';
  const isMap = activeModal === 'none' && homeView === 'map';
  const isHome = activeModal === 'none' && homeView === 'base';
  const isClans = activeModal === 'league';
  const isPass = activeModal === 'pass';

  return (
    <footer
      style={{ paddingBottom: 'max(10px, var(--app-safe-bottom))' }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[468px] px-4"
    >
      <div className="pointer-events-auto relative">
        <GoldWing side="left" />
        <GoldWing side="right" />

        {/* 4 Aurora Cyan Corner Diamonds + Bottom Center Diamond */}
        <CornerGem className="-left-1.5 -top-1.5" />
        <CornerGem className="-right-1.5 -top-1.5" />
        <CornerGem className="-bottom-1.5 -left-1.5" />
        <CornerGem className="-bottom-1.5 -right-1.5" />
        <CornerGem className="-bottom-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2" fill="#5CE7FF" />

        {/* Champagne-Gold & Sapphire-Glass 5-Tab Bar (RU Pro Spec!) */}
        <nav
          className="relative grid grid-cols-5 items-stretch overflow-visible rounded-[16px] border-2 border-[#E5B95C] shadow-[0_0_0_1.5px_#4D3107,0_14px_34px_rgba(2,6,22,0.92),inset_0_1.5px_0_rgba(255,240,179,0.5)] backdrop-blur-md"
          style={{
            background:
              'linear-gradient(180deg, rgba(24, 38, 76, 0.96) 0%, rgba(10, 14, 34, 0.98) 100%)',
          }}
        >
          {/* 1. МАГАЗИН */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              onOpenShop();
            }}
            className={`relative flex h-[58px] flex-col items-center justify-center gap-0.5 rounded-l-[14px] border-r border-[#E5B95C]/28 transition-all active:scale-95 ${
              isShop ? 'sn-aurora-tab' : ''
            }`}
          >
            <img
              src="/assets/ui/nav_shop.png"
              alt="Магазин"
              className="h-7 w-7 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
            <span className="sn-nav-ru-label">МАГАЗИН</span>
          </button>

          {/* 2. КАРТА */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              onOpenMap();
            }}
            className={`relative flex h-[58px] flex-col items-center justify-center gap-0.5 border-r border-[#E5B95C]/28 transition-all active:scale-95 ${
              isMap ? 'sn-aurora-tab' : ''
            }`}
          >
            <img
              src="/assets/ui/nav_map.png"
              alt="Карта"
              className="h-7 w-7 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
            <span className="sn-nav-ru-label">КАРТА</span>
            {questsBadge > 0 && (
              <span className="absolute right-1.5 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-white/75 bg-[#E03A4F] px-1 text-[8px] font-black text-white shadow">
                {questsBadge}
              </span>
            )}
          </button>

          {/* 3. ДОМОЙ (Protruding Ornate Gold Star Medallion!) */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              onOpenHome();
            }}
            className={`relative -mt-2 flex h-[66px] flex-col items-center justify-end overflow-visible rounded-t-[14px] border-t-2 border-[#FFF0B3] pb-1.5 transition-transform active:scale-95 ${
              isHome ? 'sn-aurora-tab' : 'bg-gradient-to-b from-[#233263]/95 to-[#0E1633]/98'
            }`}
          >
            <div className="sn-sunbeam-spin star-ray-burst pointer-events-none absolute -top-9 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full opacity-75" />
            <img
              src="/assets/ui/nav_home_star.png"
              alt="Домой"
              className="pointer-events-none absolute -top-7 left-1/2 h-[60px] w-[60px] -translate-x-1/2 object-contain drop-shadow-[0_0_16px_rgba(229,185,92,0.85)]"
            />
            {baseBadge > 0 && (
              <span className="absolute right-1.5 top-0 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-white/80 bg-[#4EE085] px-1 text-[8px] font-black text-[#052e16] shadow">
                {baseBadge}
              </span>
            )}
            <span className="sn-gold-text relative z-10 text-[9px] font-black uppercase leading-none tracking-wide">
              ДОМОЙ
            </span>
          </button>

          {/* 4. КЛАНЫ */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              onOpenClans();
            }}
            className={`relative flex h-[58px] flex-col items-center justify-center gap-0.5 border-l border-[#E5B95C]/28 transition-all active:scale-95 ${
              isClans ? 'sn-aurora-tab' : ''
            }`}
          >
            <img
              src="/assets/ui/nav_clans.png"
              alt="Кланы"
              className="h-7 w-7 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
            <span className="sn-nav-ru-label">КЛАНЫ</span>
          </button>

          {/* 5. ПРОПУСК */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              onOpenPass();
            }}
            className={`relative flex h-[58px] flex-col items-center justify-center gap-0.5 rounded-r-[14px] border-l border-[#E5B95C]/28 transition-all active:scale-95 ${
              isPass ? 'sn-aurora-tab' : ''
            }`}
          >
            <img
              src="/assets/ui/nav_pass.png"
              alt="Пропуск"
              className="h-7 w-7 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
            <span className="sn-nav-ru-label">ПРОПУСК</span>
            {passBadge > 0 && (
              <span className="absolute right-1.5 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-white/75 bg-[#4EE085] px-1 text-[8px] font-black text-[#052e16] shadow">
                {passBadge}
              </span>
            )}
          </button>
        </nav>
      </div>
    </footer>
  );
};
