import React, { useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { CornerDiamond } from './ui/GamePrimitives';

interface Match3TutorialModalProps {
  onClose: () => void;
}

const HOSTS = [
  { name: 'Сола', color: '#F6D28B', img: '/assets/characters/medallion_sola.png' },
  { name: 'Квинт', color: '#FF7A59', img: '/assets/characters/medallion_kvint.png' },
  { name: 'Брон', color: '#A78BFA', img: '/assets/characters/medallion_bron.png' },
];

export const Match3TutorialModal: React.FC<Match3TutorialModalProps> = ({
  onClose,
}) => {
  const [step, setStep] = useState(0);
  const currentHost = HOSTS[step];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#05081A]/80 p-4 backdrop-blur-md">
      <div className="sn-window relative w-full max-w-[380px] space-y-4 px-5 pb-5 pt-8">
        <CornerDiamond className="-left-2 -top-2" color="#38E0F0" />
        <CornerDiamond className="-right-2 -top-2" color="#38E0F0" />
        <CornerDiamond className="-bottom-2 -left-2" color="#E5B95C" />
        <CornerDiamond className="-bottom-2 -right-2" color="#E5B95C" />

        <div className="pointer-events-none absolute -top-5 inset-x-0 flex justify-center">
          <div className="sn-header-plaque py-1 px-5">
            <span className="sn-gold-text text-sm font-black uppercase">
              ИНСТРУКТАЖ
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть подсказку"
          className="sn-circle-btn sn-circle-red absolute -right-2.5 -top-3 h-9 w-9"
        >
          <X className="h-4 w-4 stroke-[3]" />
        </button>

        {/* Character Host Header */}
        <div className="flex items-center gap-3">
          <img
            src={currentHost.img}
            alt={currentHost.name}
            className="h-14 w-14 shrink-0 object-contain drop-shadow"
          />
          <div className="min-w-0">
            <span
              className="text-[10px] font-black uppercase tracking-wider"
              style={{ color: currentHost.color }}
            >
              Совет от {currentHost.name}
            </span>
            <h3 className="text-base font-black leading-tight text-white">
              {step === 0
                ? 'Как играть в «Три в ряд»'
                : step === 1
                ? 'Как создавать бустеры'
                : 'Запуск и Супер-Комбо'}
            </h3>
          </div>
        </div>

        {step === 0 && (
          <div className="space-y-2.5 text-xs leading-relaxed text-cyan-50">
            <div className="sn-card-inset flex items-center justify-around rounded-2xl py-3">
              <img src="/assets/match3/star_gem_red.png" alt="Рубин" className="h-11 w-11 object-contain" />
              <img src="/assets/match3/star_gem_red.png" alt="Рубин" className="h-11 w-11 object-contain" />
              <img src="/assets/match3/star_gem_red.png" alt="Рубин" className="h-11 w-11 object-contain" />
            </div>
            <p className="sn-card-inset rounded-2xl p-3">
              <strong className="text-amber-200">1. Собирайте 3 в ряд:</strong>{' '}
              проведите пальцем или нажмите на два соседних кристалла, чтобы поменять их местами.
            </p>
            <p className="sn-card-inset rounded-2xl p-3">
              <strong className="text-emerald-300">2. Выполняйте цели:</strong>{' '}
              сверху показано, сколько кристаллов, льда и ящиков осталось убрать до конца ходов.
            </p>
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="sn-card-inset flex flex-col items-center rounded-2xl p-2.5 text-center">
              <img src="/assets/match3/star_booster_rocket.png" alt="Ракета" className="h-11 w-11 object-contain" />
              <span className="mt-1 font-black text-sky-300">4 в ряд</span>
              <span className="mt-0.5 text-[10px] text-cyan-100/75">Сносит целую линию</span>
            </div>
            <div className="sn-card-inset flex flex-col items-center rounded-2xl p-2.5 text-center">
              <img src="/assets/match3/star_booster_bomb.png" alt="Бомба" className="h-11 w-11 object-contain" />
              <span className="mt-1 font-black text-violet-300">L или T</span>
              <span className="mt-0.5 text-[10px] text-cyan-100/75">Взрыв на 13 клеток</span>
            </div>
            <div className="sn-card-inset flex flex-col items-center rounded-2xl p-2.5 text-center">
              <img src="/assets/match3/star_booster_plane.png" alt="Дрон" className="h-11 w-11 object-contain" />
              <span className="mt-1 font-black text-teal-300">Квадрат 2×2</span>
              <span className="mt-0.5 text-[10px] text-cyan-100/75">Летит прямо в цель</span>
            </div>
            <div className="sn-card-inset flex flex-col items-center rounded-2xl p-2.5 text-center">
              <img src="/assets/match3/star_booster_rainbow.png" alt="Призма" className="h-11 w-11 object-contain" />
              <span className="mt-1 font-black text-amber-200">5 в ряд</span>
              <span className="mt-0.5 text-[10px] text-cyan-100/75">Стирает целый цвет</span>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-2.5 text-xs leading-relaxed text-cyan-50">
            <div className="sn-card-inset rounded-2xl p-3">
              <strong className="text-amber-200">⚡ 1 тап или свайп:</strong>{' '}
              нажмите на любой бустер на поле — он сработает моментально!
            </div>
            <div className="sn-card-inset rounded-2xl p-3">
              <strong className="text-sky-300">💥 Супер-Комбо:</strong>{' '}
              скрестите два соседних бустера — например, Бомба + Ракета сметут 3 ряда и 3 столбца!
            </div>
            <div className="sn-card-inset rounded-2xl p-3">
              <strong className="text-violet-300">🛠 Инструменты снизу:</strong>{' '}
              Молоток ломает любую клетку без траты хода, Перчатка сближает фишки, Микс перемешивает поле.
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStep(i)}
                aria-label={`Слайд ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  step === i ? 'w-6 bg-amber-300' : 'w-2 bg-white/25'
                }`}
              />
            ))}
          </div>

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="sn-btn-gold inline-flex items-center gap-1.5 px-5 py-2 text-xs uppercase"
            >
              <span>Дальше</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="sn-btn-green inline-flex items-center gap-1.5 px-5 py-2 text-xs uppercase"
            >
              <Check className="h-3.5 w-3.5 stroke-[3]" />
              <span>В игру!</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
