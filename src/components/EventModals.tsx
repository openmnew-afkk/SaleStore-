import React, { useState } from 'react';
import { ShieldAlert, Star } from 'lucide-react';
import { useBobGame } from '../context/BobGameContext';
import { getEquipmentDef, LUCKY_WHEEL_SEGMENTS } from '../data/bobData';
import { soundFx } from '../game/soundFx';
import type { TabId } from '../types/bobGame';

interface EventModalsProps {
  onNavigate: (tab: TabId) => void;
}

const CONFETTI_COLORS = ['#FFD633', '#FF4FA3', '#16C8F2', '#4ADE80', '#A855F7', '#FB923C'];

export const EventModals: React.FC<EventModalsProps> = ({ onNavigate }) => {
  const {
    stats,
    eventModal,
    wheelFreeReady,
    wheelCountdown,
    t,
    claimEventModal,
    closeEventModal,
    retryStage,
    spinDailyWheel,
  } = useBobGame();

  const [wheelDeg, setWheelDeg] = useState(0);
  const [wheelBusy, setWheelBusy] = useState(false);
  const [wheelResultText, setWheelResultText] = useState<string | null>(null);

  if (eventModal.type === 'none') return null;

  const renderConfetti = () => (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 20 }).map((_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 19) % 100}%`,
            top: '-10px',
            backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            animationDelay: `${(i % 6) * 0.14}s`,
          }}
          className="bob-confetti absolute h-3.5 w-2 rounded-sm border border-[#101E42]"
        />
      ))}
    </div>
  );

  if (eventModal.type === 'defeat') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/88 px-4 backdrop-blur-sm">
        <div className="bob-panel relative flex w-full max-w-[348px] flex-col items-center gap-3 overflow-hidden bg-gradient-to-b from-[#EF4444] via-[#B91C1C] to-[#450A0A] p-5 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#101E42] bg-[#FEE2E2] shadow-[0_4px_0_#101E42]">
            <ShieldAlert className="h-9 w-9 text-[#B91C1C]" />
          </div>
          <h2 className="bob-font bob-outline-text text-2xl font-black uppercase text-[#FFE654]">
            {t('event_defeat_title')}
          </h2>
          <p className="text-xs font-extrabold text-rose-100">
            {t('event_defeat_sub', { n: eventModal.stageId })}
          </p>
          <div className="bob-panel w-full bg-[#450A0A]/80 px-3 py-2 text-[11px] font-black text-amber-200">
            {t('event_defeat_tip', {
              cur: stats.power.toLocaleString(),
              req: eventModal.powerReq.toLocaleString(),
            })}
          </div>
          <div className="grid w-full grid-cols-1 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                closeEventModal();
                onNavigate('gear');
              }}
              className="bob-btn bob-btn-green bob-chamfer h-12 text-sm uppercase"
            >
              {t('event_defeat_upgrade')}
            </button>
            <button
              type="button"
              onClick={retryStage}
              className="bob-btn bob-btn-yellow bob-chamfer h-11 text-sm uppercase"
            >
              {t('event_defeat_retry')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (eventModal.type === 'jackpot') {
    const itemDef = eventModal.item ? getEquipmentDef(eventModal.item.itemId) : undefined;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/85 px-4 backdrop-blur-sm">
        {renderConfetti()}
        <div className="bob-panel relative flex w-full max-w-[356px] flex-col items-center gap-3 overflow-hidden bg-gradient-to-b from-[#FF54A8] via-[#B41969] to-[#4C1D95] p-5 text-center">
          <div className="bob-rays" />
          <img src="/assets/bob/ui/medal_star.png" alt="" className="relative z-10 -mb-2 h-11 w-11 object-contain drop-shadow" />
          <h2 className="bob-font bob-outline-text relative z-10 text-2xl font-black uppercase text-[#FFE654]">
            {t('event_jackpot_title')}
          </h2>
          <p className="relative z-10 text-xs font-extrabold text-pink-100">{t('event_jackpot_sub')}</p>
          <img
            src="/assets/bob/extras/chest_legendary.png"
            alt=""
            className="bob-idle relative z-10 h-28 w-28 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)]"
          />
          <div className="bob-panel relative z-10 flex w-full justify-center gap-4 bg-[#1E1B4B]/80 py-2 text-sm font-black text-white">
            <span className="text-amber-300">{t('coins_short', { n: eventModal.coins.toLocaleString() })}</span>
            <span className="text-cyan-300">{t('gems_short', { n: eventModal.gems })}</span>
          </div>
          {itemDef && (
            <div className="relative z-10 inline-flex items-center gap-2 rounded-2xl border-2 border-[#101E42] bg-amber-300 px-3 py-1 text-xs font-black text-[#3D1C02]">
              <img src={itemDef.icon} alt="" className="h-7 w-7 object-contain" />
              {t(itemDef.nameKey)}
            </div>
          )}
          <div className="relative z-10 grid w-full grid-cols-1 gap-2">
            <button type="button" onClick={() => claimEventModal(false)} className="bob-btn bob-btn-yellow bob-chamfer h-12 text-base uppercase">
              {t('event_claim')}
            </button>
            <button type="button" onClick={() => claimEventModal(true)} className="bob-btn bob-btn-blue bob-chamfer h-10 text-xs uppercase">
              {t('event_claim_x2', { n: 20 })}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (eventModal.type === 'raid') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/85 px-4 backdrop-blur-sm">
        {renderConfetti()}
        <div className="bob-panel relative flex w-full max-w-[356px] flex-col items-center gap-3 overflow-hidden bg-gradient-to-b from-[#FB923C] via-[#EA580C] to-[#7C2D12] p-5 text-center">
          <div className="bob-rays" />
          <h2 className="bob-font bob-outline-text relative z-10 text-2xl font-black uppercase text-[#FFF066]">
            {t('event_raid_title')}
          </h2>
          <p className="relative z-10 text-xs font-extrabold text-amber-100">{t('event_raid_sub')}</p>
          <div className="relative z-10 flex items-end justify-center gap-1">
            <img src="/assets/bob/bob_base.png" alt="" className="h-24 w-24 object-contain" />
            <img src="/assets/bob/extras/raid_safe.png" alt="" className="bob-idle h-24 w-24 object-contain" />
            <img src="/assets/bob/gear/companion_patrick.png" alt="" className="h-20 w-20 object-contain" />
          </div>
          <div className="bob-panel relative z-10 flex w-full justify-center gap-4 bg-[#431407]/80 py-2 text-sm font-black text-white">
            <span className="text-amber-300">{t('coins_short', { n: eventModal.coins.toLocaleString() })}</span>
            <span className="text-cyan-300">{t('gems_short', { n: eventModal.gems })}</span>
          </div>
          <button type="button" onClick={() => claimEventModal(false)} className="bob-btn bob-btn-yellow bob-chamfer relative z-10 h-12 w-full text-base uppercase">
            {t('event_claim')}
          </button>
        </div>
      </div>
    );
  }

  if (eventModal.type === 'stage_clear') {
    const dropDef = eventModal.item ? getEquipmentDef(eventModal.item.itemId) : undefined;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/85 px-4 backdrop-blur-sm">
        {renderConfetti()}
        <div className="bob-panel relative flex w-full max-w-[350px] flex-col items-center gap-3 overflow-hidden bg-gradient-to-b from-[#38BDF8] via-[#0284C7] to-[#1E3A8A] p-5 text-center">
          <div className="relative z-10 flex items-end gap-1.5">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`fill-[#FDE047] text-[#101E42] drop-shadow ${n === 2 ? 'h-12 w-12' : 'h-9 w-9'}`}
              />
            ))}
          </div>
          <h2 className="bob-font bob-outline-text relative z-10 text-xl font-black uppercase text-[#FFE654]">
            {eventModal.isBoss
              ? t('event_stage_boss_title')
              : t('event_stage_title', { n: eventModal.stageId })}
          </h2>
          <div className="bob-panel relative z-10 grid w-full grid-cols-3 gap-1 bg-[#0B2A5B]/80 p-2 text-xs font-black">
            <span className="text-amber-300">{t('coins_short', { n: eventModal.coins.toLocaleString() })}</span>
            <span className="text-cyan-300">{t('gems_short', { n: eventModal.gems })}</span>
            <span className="text-lime-300">{t('xp_short', { n: eventModal.xp })}</span>
          </div>
          {dropDef && (
            <div className="relative z-10 flex items-center gap-2 rounded-2xl border-2 border-[#101E42] bg-amber-300 px-3 py-1 text-xs font-black text-[#3D1C02]">
              <img src={dropDef.icon} alt="" className="h-8 w-8 object-contain" />
              <span>{t('event_stage_drop')} {t(dropDef.nameKey)}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => claimEventModal(false)}
            className="bob-btn bob-btn-yellow bob-chamfer relative z-10 h-12 w-full text-sm uppercase"
          >
            {t('event_stage_next')}
          </button>
        </div>
      </div>
    );
  }

  // LUCKY WHEEL MODAL (8-segment pure SVG cartoon wheel)
  const handleWheelSpin = () => {
    if (wheelBusy) return;
    soundFx.unlock();
    const res = spinDailyWheel(!wheelFreeReady);
    if (!res) return;
    setWheelBusy(true);
    setWheelResultText(null);
    soundFx.play('spin_tick');
    const segAngle = 360 / LUCKY_WHEEL_SEGMENTS.length;
    setWheelDeg((prev) => prev + 360 * 5 + (360 - res.segIndex * segAngle - segAngle / 2));
    window.setTimeout(() => {
      setWheelBusy(false);
      setWheelResultText(t('wheel_won', { label: res.label }));
      soundFx.play('jackpot');
    }, 2600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/85 px-4 backdrop-blur-sm">
      <div className="bob-panel relative flex w-full max-w-[356px] flex-col items-center gap-3 bg-gradient-to-b from-[#A855F7] via-[#7E22CE] to-[#3B0764] p-4 text-center">
        <button
          type="button"
          onClick={closeEventModal}
          className="absolute -right-2.5 -top-2.5 h-10 w-10 active:scale-90"
        >
          <img src="/assets/bob/ui/icon_close.png" alt="Close" className="h-full w-full object-contain drop-shadow" />
        </button>

        <h2 className="bob-font bob-outline-text text-xl font-black uppercase text-[#FFE654]">
          {t('wheel_title')}
        </h2>
        <p className="text-[11px] font-bold text-purple-100">
          {wheelFreeReady ? t('wheel_sub') : t('shop_wheel_wait', { time: wheelCountdown || '' })}
        </p>

        {/* Pointer */}
        <div className="pointer-events-none relative z-20 -mb-3">
          <svg viewBox="0 0 32 28" className="h-7 w-7 drop-shadow">
            <polygon points="16,26 2,3 30,3" fill="#FFE654" stroke="#101E42" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </div>

        <div
          style={{
            transform: `rotate(${wheelDeg}deg)`,
            transition: wheelBusy ? 'transform 2.6s cubic-bezier(0.12, 0.88, 0.2, 1)' : 'none',
          }}
          className="relative h-[226px] w-[226px] rounded-full border-4 border-[#101E42] shadow-[0_6px_0_#101E42]"
        >
          <svg viewBox="0 0 200 200" className="h-full w-full">
            {LUCKY_WHEEL_SEGMENTS.map((seg, idx) => {
              const a0 = (idx * 45 - 90) * (Math.PI / 180);
              const a1 = ((idx + 1) * 45 - 90) * (Math.PI / 180);
              const x0 = 100 + 98 * Math.cos(a0);
              const y0 = 100 + 98 * Math.sin(a0);
              const x1 = 100 + 98 * Math.cos(a1);
              const y1 = 100 + 98 * Math.sin(a1);
              const mid = ((idx + 0.5) * 45 - 90) * (Math.PI / 180);
              const tx = 100 + 62 * Math.cos(mid);
              const ty = 100 + 62 * Math.sin(mid);
              return (
                <g key={idx}>
                  <path
                    d={`M100,100 L${x0},${y0} A98,98 0 0,1 ${x1},${y1} Z`}
                    fill={seg.color}
                    stroke="#101E42"
                    strokeWidth="2.5"
                  />
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#101E42"
                    fontSize="8.5"
                    fontWeight="900"
                    transform={`rotate(${idx * 45 + 22.5}, ${tx}, ${ty})`}
                  >
                    {seg.gems ? `${seg.gems}💎` : seg.coins ? `${seg.coins / 1000}K` : seg.energy ? `+${seg.energy}⚡` : '🎁'}
                  </text>
                </g>
              );
            })}
            <circle cx="100" cy="100" r="22" fill="#FFE654" stroke="#101E42" strokeWidth="3.5" />
          </svg>
        </div>

        {wheelResultText && (
          <div className="bob-pill bg-emerald-500 px-4 py-1 text-xs font-black text-white">
            {wheelResultText}
          </div>
        )}

        <button
          type="button"
          disabled={wheelBusy}
          onClick={handleWheelSpin}
          className="bob-btn bob-btn-yellow bob-chamfer h-12 w-full text-sm uppercase disabled:opacity-60"
        >
          {wheelFreeReady ? t('wheel_spin_free') : t('wheel_spin_gems', { n: 40 })}
        </button>
      </div>
    </div>
  );
};
