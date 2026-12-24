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

  // DEFEAT MODAL (strict percentage safe zones inside modal_frame.png)
  if (eventModal.type === 'defeat') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/88 px-4 backdrop-blur-sm">
        <div className="relative aspect-[760/854] w-full max-w-[348px]">
          <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />

          <div className="absolute inset-x-[18%] top-[4.5%] flex h-[11.5%] items-center justify-center">
            <h2 className="bob-font text-base font-black uppercase text-[#991B1B]">
              {t('event_defeat_title')}
            </h2>
          </div>

          <div className="absolute inset-x-[14%] bottom-[9.5%] top-[20%] flex flex-col items-center justify-between py-2 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#101E42] bg-[#FEE2E2] shadow">
              <ShieldAlert className="h-8 w-8 text-[#B91C1C]" />
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold text-rose-100">{t('event_defeat_sub', { n: eventModal.stageId })}</p>
              <div className="rounded-xl border-2 border-[#101E42] bg-[#450A0A]/85 px-2.5 py-1.5 text-[10px] font-black leading-snug text-amber-200">
                {t('event_defeat_tip', {
                  cur: stats.power.toLocaleString(),
                  req: eventModal.powerReq.toLocaleString(),
                })}
              </div>
            </div>
            <div className="grid w-full max-w-[92%] grid-cols-1 gap-1.5">
              <SpriteButton
                variant="green"
                onClick={() => {
                  closeEventModal();
                  onNavigate('gear');
                }}
                className="h-11 w-full text-[11px] uppercase"
              >
                {t('event_defeat_upgrade')}
              </SpriteButton>
              <SpriteButton variant="wide_gold" onClick={retryStage} className="h-10 w-full text-[11px] uppercase">
                {t('event_defeat_retry')}
              </SpriteButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // JACKPOT / BIG WIN MODAL
  if (eventModal.type === 'jackpot') {
    const itemDef = eventModal.item ? getEquipmentDef(eventModal.item.itemId) : undefined;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/85 px-4 backdrop-blur-sm">
        {renderConfetti()}
        <div className="relative aspect-[760/854] w-full max-w-[356px]">
          <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
          <div className="bob-rays opacity-45" />

          <div className="absolute inset-x-[18%] top-[4.5%] flex h-[11.5%] items-center justify-center">
            <h2 className="bob-font truncate text-xs font-black uppercase text-[#3D1C02]">
              {t('event_jackpot_title')}
            </h2>
          </div>

          <div className="absolute inset-x-[14%] bottom-[9.5%] top-[20%] flex flex-col items-center justify-between py-2 text-center">
            <div className="flex items-end justify-center gap-1">
              <img src="/assets/bob/ult/heroes/bob_victory.png" alt="" className="h-20 w-20 object-contain" />
              <img src="/assets/bob/ult/chests/chest_legendary_open.png" alt="" className="bob-idle h-20 w-20 object-contain" />
            </div>
            <div className="flex w-[92%] justify-center gap-3 rounded-xl border-2 border-[#101E42] bg-[#1E1B4B]/85 py-1.5 text-xs font-black">
              <span className="flex items-center gap-1 text-amber-300">
                <img src="/assets/bob/ult/currency/cur_coins.png" alt="" className="h-4 w-4" />
                {eventModal.coins.toLocaleString()}
              </span>
              <span className="flex items-center gap-1 text-cyan-300">
                <img src="/assets/bob/ult/currency/cur_gem.png" alt="" className="h-4 w-4" />
                {eventModal.gems}
              </span>
            </div>
            {itemDef && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#101E42] bg-amber-300 px-2.5 py-0.5 text-[9.5px] font-black text-[#3D1C02]">
                <img src={itemDef.icon} alt="" className="h-5 w-5 object-contain" />
                {t(itemDef.nameKey)}
              </div>
            )}
            <div className="grid w-full max-w-[92%] grid-cols-1 gap-1.5">
              <SpriteButton variant="wide_gold" onClick={() => claimEventModal(false)} className="h-11 w-full text-xs uppercase">
                {t('event_claim')}
              </SpriteButton>
              <SpriteButton variant="blue" onClick={() => claimEventModal(true)} className="h-9 w-full text-[10px] uppercase">
                {t('event_claim_x2', { n: 20 })}
              </SpriteButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // MEGA RAID MODAL
  if (eventModal.type === 'raid') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/85 px-4 backdrop-blur-sm">
        {renderConfetti()}
        <div className="relative aspect-[760/854] w-full max-w-[356px]">
          <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
          <div className="bob-rays opacity-45" />

          <div className="absolute inset-x-[18%] top-[4.5%] flex h-[11.5%] items-center justify-center">
            <h2 className="bob-font truncate text-xs font-black uppercase text-[#3D1C02]">
              {t('event_raid_title')}
            </h2>
          </div>

          <div className="absolute inset-x-[14%] bottom-[9.5%] top-[20%] flex flex-col items-center justify-between py-2 text-center">
            <p className="text-[10.5px] font-extrabold text-amber-100">{t('event_raid_sub')}</p>
            <div className="flex items-end justify-center gap-0.5">
              <img src="/assets/bob/ult/heroes/bob_victory.png" alt="" className="h-20 w-20 object-contain" />
              <img src="/assets/bob/extras/raid_safe.png" alt="" className="bob-idle h-16 w-16 object-contain" />
              <img src="/assets/bob/ult/heroes/patrick_victory.png" alt="" className="h-20 w-20 object-contain" />
            </div>
            <div className="flex w-[92%] justify-center gap-4 rounded-xl border-2 border-[#101E42] bg-[#1E1B4B]/85 py-1.5 text-xs font-black">
              <span className="text-amber-300">{t('coins_short', { n: eventModal.coins.toLocaleString() })}</span>
              <span className="text-cyan-300">{t('gems_short', { n: eventModal.gems })}</span>
            </div>
            <SpriteButton variant="wide_gold" onClick={() => claimEventModal(false)} className="h-11 w-[92%] text-xs uppercase">
              {t('event_claim')}
            </SpriteButton>
          </div>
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
        <div className="relative aspect-[760/854] w-full max-w-[356px]">
          <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />

          <div className="absolute inset-x-[18%] top-[4.5%] flex h-[11.5%] items-center justify-center">
            <h2 className="bob-font truncate text-xs font-black uppercase text-[#3D1C02]">
              {eventModal.isBoss ? t('event_stage_boss_title') : t('event_stage_title', { n: eventModal.stageId })}
            </h2>
          </div>

          <div className="absolute inset-x-[14%] bottom-[9.5%] top-[20%] flex flex-col items-center justify-between py-2 text-center">
            <div className="flex items-end gap-1">
              {[1, 2, 3].map((n) => (
                <Star key={n} className={`fill-[#FDE047] text-[#101E42] ${n === 2 ? 'h-9 w-9' : 'h-7 w-7'}`} />
              ))}
            </div>
            <img src="/assets/bob/ult/heroes/bob_victory.png" alt="" className="bob-idle h-20 w-20 object-contain" />
            <div className="grid w-[92%] grid-cols-3 gap-1 rounded-xl border-2 border-[#101E42] bg-[#0B2A5B]/85 p-1.5 text-[9.5px] font-black">
              <span className="text-amber-300">{t('coins_short', { n: eventModal.coins.toLocaleString() })}</span>
              <span className="text-cyan-300">{t('gems_short', { n: eventModal.gems })}</span>
              <span className="text-lime-300">{t('xp_short', { n: eventModal.xp })}</span>
            </div>
            {dropDef && (
              <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#101E42] bg-amber-300 px-2.5 py-0.5 text-[9.5px] font-black text-[#3D1C02]">
                <img src={dropDef.icon} alt="" className="h-5 w-5 object-contain" />
                <span>{t(dropDef.nameKey)}</span>
              </div>
            )}
            <SpriteButton variant="wide_gold" onClick={() => claimEventModal(false)} className="h-11 w-[92%] text-xs uppercase">
              {t('event_stage_next')}
            </SpriteButton>
          </div>
        </div>
      </div>
    );
  }

  // DAILY LUCKY WHEEL MODAL — oversized seamless wheel_disc + exact 0/45/90... wedge centers!
  const handleWheelSpin = () => {
    if (wheelBusy) return;
    soundFx.unlock();
    const res = spinDailyWheel(!wheelFreeReady);
    if (!res) return;
    setWheelBusy(true);
    setWheelResultText(null);
    soundFx.play('spin_tick');
    setWheelDeg((prev) => {
      const base = Math.ceil(prev / 360) * 360;
      const centerAngle = res.segIndex * 45 + 22.5;
      return base + 360 * 5 + ((360 - centerAngle) % 360);
    });
    window.setTimeout(() => {
      setWheelBusy(false);
      setWheelResultText(t('wheel_won', { label: res.label }));
      soundFx.play('jackpot');
    }, 2600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061533]/85 px-4 backdrop-blur-sm">
      <div className="relative aspect-[760/854] w-full max-w-[366px]">
        <img src="/assets/bob/ult/chrome/modal_frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" />

        <button
          type="button"
          onClick={closeEventModal}
          className="absolute right-0.5 top-2 z-30 h-9 w-9 active:scale-90"
        >
          <img src="/assets/bob/ui/icon_close.png" alt="Close" className="h-full w-full object-contain drop-shadow" />
        </button>

        {/* Title centered inside top gold ribbon (y: 4.5%..16%) */}
        <div className="absolute inset-x-[18%] top-[4.5%] flex h-[11.5%] items-center justify-center">
          <h2 className="bob-font text-sm font-black uppercase text-[#3D1C02]">
            {t('wheel_title')}
          </h2>
        </div>

        {/* Body strictly inside inner blue window (x: 14%..86%, y: 20%..90%) */}
        <div className="absolute inset-x-[14%] bottom-[9.5%] top-[20%] flex flex-col items-center justify-between py-1 text-center">
          <p className="text-[9.5px] font-extrabold text-cyan-100">
            {wheelFreeReady ? t('wheel_sub') : t('shop_wheel_wait', { time: wheelCountdown || '' })}
          </p>

          {/* Oversized seamless wheel disc (tucked behind wheel_frame.png rim!) */}
          <div className="relative aspect-[922/952] w-[204px]">
            <div
              style={{
                left: '10.74%',
                top: '13.45%',
                width: '78.52%',
                height: '76.05%',
                transform: `rotate(${wheelDeg}deg)`,
                transition: wheelBusy ? 'transform 2.6s cubic-bezier(0.12, 0.88, 0.2, 1)' : 'none',
              }}
              className="absolute origin-center"
            >
              <img src="/assets/bob/ult/chrome/wheel_disc.png" alt="" className="h-full w-full object-contain" />
              {LUCKY_WHEEL_SEGMENTS.map((seg, idx) => {
                // Procedural wheel wedges start at -90deg (12 o'clock) clockwise -> centers are idx*45 + 22.5
                const angle = idx * 45 + 22.5;
                const rad = (angle - 90) * (Math.PI / 180);
                const px = 50 + 31 * Math.cos(rad);
                const py = 50 + 31 * Math.sin(rad);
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
              className="pointer-events-none relative z-20 h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
            />
          </div>

          {wheelResultText && (
            <div className="bob-pill bg-emerald-500 px-3 py-0.5 text-[9.5px] font-black text-white">
              {wheelResultText}
            </div>
          )}

          <SpriteButton
            variant="wide_gold"
            disabled={wheelBusy}
            onClick={handleWheelSpin}
            className="h-11 w-[88%] text-[11px] uppercase"
          >
            {wheelFreeReady ? t('wheel_spin_free') : t('wheel_spin_gems', { n: 40 })}
          </SpriteButton>
        </div>
      </div>
    </div>
  );
};
