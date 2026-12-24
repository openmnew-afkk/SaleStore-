import React, { useState } from 'react';
import { ShieldAlert, Star } from 'lucide-react';
import { SpriteButton } from './SpriteButton';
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

  // DEFEAT MODAL (inside real studio modal_frame.png)
  if (eventModal.type === 'defeat') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/88 px-4 backdrop-blur-sm">
        <div className="relative flex aspect-[760/854] w-full max-w-[348px] flex-col items-center justify-between px-8 pb-8 pt-6 text-center">
          <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
          <h2 className="bob-font relative z-10 text-base font-black uppercase text-[#991B1B]">
            {t('event_defeat_title')}
          </h2>
          <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#101E42] bg-[#FEE2E2] shadow">
            <ShieldAlert className="h-9 w-9 text-[#B91C1C]" />
          </div>
          <div className="relative z-10 space-y-1.5">
            <p className="text-xs font-extrabold text-rose-100">{t('event_defeat_sub', { n: eventModal.stageId })}</p>
            <div className="rounded-xl border-2 border-[#101E42] bg-[#450A0A]/80 px-3 py-1.5 text-[10.5px] font-black text-amber-200">
              {t('event_defeat_tip', {
                cur: stats.power.toLocaleString(),
                req: eventModal.powerReq.toLocaleString(),
              })}
            </div>
          </div>
          <div className="relative z-10 grid w-full grid-cols-1 gap-2">
            <SpriteButton
              variant="green"
              onClick={() => {
                closeEventModal();
                onNavigate('gear');
              }}
              className="h-12 w-full text-xs uppercase"
            >
              {t('event_defeat_upgrade')}
            </SpriteButton>
            <SpriteButton variant="wide_gold" onClick={retryStage} className="h-11 w-full text-xs uppercase">
              {t('event_defeat_retry')}
            </SpriteButton>
          </div>
        </div>
      </div>
    );
  }

  // JACKPOT / BIG WIN MODAL (modal_frame + chest_legendary_open + bob_victory + vfx_coins)
  if (eventModal.type === 'jackpot') {
    const itemDef = eventModal.item ? getEquipmentDef(eventModal.item.itemId) : undefined;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/85 px-4 backdrop-blur-sm">
        {renderConfetti()}
        <div className="relative flex aspect-[760/854] w-full max-w-[356px] flex-col items-center justify-between px-8 pb-8 pt-6 text-center">
          <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
          <div className="bob-rays opacity-55" />
          <h2 className="bob-font relative z-10 text-sm font-black uppercase text-[#3D1C02]">
            {t('event_jackpot_title')}
          </h2>
          <div className="relative z-10 flex items-end justify-center gap-1">
            <img src="/assets/bob/ult/heroes/bob_victory.png" alt="" className="h-24 w-24 object-contain" />
            <img src="/assets/bob/ult/chests/chest_legendary_open.png" alt="" className="bob-idle h-24 w-24 object-contain" />
          </div>
          <div className="relative z-10 flex w-full justify-center gap-3 rounded-xl border-2 border-[#101E42] bg-[#1E1B4B]/85 py-1.5 text-sm font-black">
            <span className="flex items-center gap-1 text-amber-300">
              <img src="/assets/bob/ult/currency/cur_coins.png" alt="" className="h-5 w-5" />
              {eventModal.coins.toLocaleString()}
            </span>
            <span className="flex items-center gap-1 text-cyan-300">
              <img src="/assets/bob/ult/currency/cur_gem.png" alt="" className="h-5 w-5" />
              {eventModal.gems}
            </span>
          </div>
          {itemDef && (
            <div className="relative z-10 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#101E42] bg-amber-300 px-3 py-1 text-[10px] font-black text-[#3D1C02]">
              <img src={itemDef.icon} alt="" className="h-6 w-6 object-contain" />
              {t(itemDef.nameKey)}
            </div>
          )}
          <div className="relative z-10 grid w-full grid-cols-1 gap-1.5">
            <SpriteButton variant="wide_gold" onClick={() => claimEventModal(false)} className="h-12 w-full text-sm uppercase">
              {t('event_claim')}
            </SpriteButton>
            <SpriteButton variant="blue" onClick={() => claimEventModal(true)} className="h-10 w-full text-[11px] uppercase">
              {t('event_claim_x2', { n: 20 })}
            </SpriteButton>
          </div>
        </div>
      </div>
    );
  }

  // MEGA RAID MODAL (modal_frame + bob_victory + raid_safe + patrick_victory)
  if (eventModal.type === 'raid') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/85 px-4 backdrop-blur-sm">
        {renderConfetti()}
        <div className="relative flex aspect-[760/854] w-full max-w-[356px] flex-col items-center justify-between px-8 pb-8 pt-6 text-center">
          <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
          <div className="bob-rays opacity-50" />
          <h2 className="bob-font relative z-10 text-xs font-black uppercase text-[#3D1C02]">
            {t('event_raid_title')}
          </h2>
          <p className="relative z-10 text-[10.5px] font-extrabold text-amber-100">{t('event_raid_sub')}</p>
          <div className="relative z-10 flex items-end justify-center gap-0.5">
            <img src="/assets/bob/ult/heroes/bob_victory.png" alt="" className="h-24 w-24 object-contain" />
            <img src="/assets/bob/extras/raid_safe.png" alt="" className="bob-idle h-20 w-20 object-contain" />
            <img src="/assets/bob/ult/heroes/patrick_victory.png" alt="" className="h-24 w-24 object-contain" />
          </div>
          <div className="relative z-10 flex w-full justify-center gap-4 rounded-xl border-2 border-[#101E42] bg-[#1E1B4B]/85 py-1.5 text-sm font-black">
            <span className="text-amber-300">{t('coins_short', { n: eventModal.coins.toLocaleString() })}</span>
            <span className="text-cyan-300">{t('gems_short', { n: eventModal.gems })}</span>
          </div>
          <SpriteButton variant="wide_gold" onClick={() => claimEventModal(false)} className="z-10 h-12 w-full text-sm uppercase">
            {t('event_claim')}
          </SpriteButton>
        </div>
      </div>
    );
  }

  // STAGE CLEAR MODAL
  if (eventModal.type === 'stage_clear') {
    const dropDef = eventModal.item ? getEquipmentDef(eventModal.item.itemId) : undefined;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/85 px-4 backdrop-blur-sm">
        {renderConfetti()}
        <div className="relative flex aspect-[760/854] w-full max-w-[356px] flex-col items-center justify-between px-8 pb-8 pt-6 text-center">
          <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
          <h2 className="bob-font relative z-10 text-xs font-black uppercase text-[#3D1C02]">
            {eventModal.isBoss ? t('event_stage_boss_title') : t('event_stage_title', { n: eventModal.stageId })}
          </h2>
          <div className="relative z-10 flex items-end gap-1">
            {[1, 2, 3].map((n) => (
              <Star key={n} className={`fill-[#FDE047] text-[#101E42] ${n === 2 ? 'h-10 w-10' : 'h-8 w-8'}`} />
            ))}
          </div>
          <img src="/assets/bob/ult/heroes/bob_victory.png" alt="" className="bob-idle relative z-10 h-24 w-24 object-contain" />
          <div className="relative z-10 grid w-full grid-cols-3 gap-1 rounded-xl border-2 border-[#101E42] bg-[#0B2A5B]/85 p-1.5 text-[10px] font-black">
            <span className="text-amber-300">{t('coins_short', { n: eventModal.coins.toLocaleString() })}</span>
            <span className="text-cyan-300">{t('gems_short', { n: eventModal.gems })}</span>
            <span className="text-lime-300">{t('xp_short', { n: eventModal.xp })}</span>
          </div>
          {dropDef && (
            <div className="relative z-10 flex items-center gap-1.5 rounded-xl border-2 border-[#101E42] bg-amber-300 px-2.5 py-0.5 text-[10px] font-black text-[#3D1C02]">
              <img src={dropDef.icon} alt="" className="h-6 w-6 object-contain" />
              <span>{t(dropDef.nameKey)}</span>
            </div>
          )}
          <SpriteButton variant="wide_gold" onClick={() => claimEventModal(false)} className="z-10 h-12 w-full text-xs uppercase">
            {t('event_stage_next')}
          </SpriteButton>
        </div>
      </div>
    );
  }

  // DAILY LUCKY WHEEL MODAL (REAL studio wheel_disc.png + wheel_frame.png inside modal_frame.png!)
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
      <div className="relative flex aspect-[760/854] w-full max-w-[366px] flex-col items-center justify-between px-7 pb-7 pt-5 text-center">
        <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
        <button
          type="button"
          onClick={closeEventModal}
          className="absolute right-0.5 top-2 z-30 h-10 w-10 active:scale-90"
        >
          <img src="/assets/bob/ui/icon_close.png" alt="Close" className="h-full w-full object-contain drop-shadow" />
        </button>

        <h2 className="bob-font relative z-10 text-sm font-black uppercase text-[#3D1C02]">
          {t('wheel_title')}
        </h2>
        <p className="relative z-10 text-[9.5px] font-extrabold text-cyan-100">
          {wheelFreeReady ? t('wheel_sub') : t('shop_wheel_wait', { time: wheelCountdown || '' })}
        </p>

        {/* Real 2D PNG Glossy Wheel Split (#38): rotating disc + static golden bezel & red pointer */}
        <div className="relative z-10 aspect-[922/952] w-[228px]">
          <div
            style={{
              left: '13.12%',
              top: '15.76%',
              width: '73.75%',
              height: '71.43%',
              transform: `rotate(${wheelDeg}deg)`,
              transition: wheelBusy ? 'transform 2.6s cubic-bezier(0.12, 0.88, 0.2, 1)' : 'none',
            }}
            className="absolute origin-center"
          >
            <img src="/assets/bob/ult/chrome/wheel_disc.png" alt="" className="h-full w-full object-contain" />
            {LUCKY_WHEEL_SEGMENTS.map((seg, idx) => {
              const angle = idx * 45 + 22.5;
              const rad = (angle - 90) * (Math.PI / 180);
              const px = 50 + 34 * Math.cos(rad);
              const py = 50 + 34 * Math.sin(rad);
              return (
                <span
                  key={idx}
                  style={{ left: `${px}%`, top: `${py}%`, transform: `translate(-50%, -50%) rotate(${angle}deg)` }}
                  className="bob-font bob-outline-sm pointer-events-none absolute text-[8.5px] font-black text-white"
                >
                  {seg.gems ? `${seg.gems}💎` : seg.coins ? `${seg.coins / 1000}K` : seg.energy ? `+${seg.energy}⚡` : '🎁'}
                </span>
              );
            })}
          </div>
          <img
            src="/assets/bob/ult/chrome/wheel_frame.png"
            alt=""
            className="pointer-events-none relative z-20 h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
          />
        </div>

        {wheelResultText && (
          <div className="bob-pill relative z-10 bg-emerald-500 px-3 py-0.5 text-[10px] font-black text-white">
            {wheelResultText}
          </div>
        )}

        <SpriteButton
          variant="wide_gold"
          disabled={wheelBusy}
          onClick={handleWheelSpin}
          className="z-10 h-12 w-full text-xs uppercase"
        >
          {wheelFreeReady ? t('wheel_spin_free') : t('wheel_spin_gems', { n: 40 })}
        </SpriteButton>
      </div>
    </div>
  );
};
