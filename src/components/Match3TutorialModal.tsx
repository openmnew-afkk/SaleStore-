import React, { useState } from 'react';
import { ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { getCharacterById } from '../data/characters';

interface Match3TutorialModalProps {
  onClose: () => void;
}

export const Match3TutorialModal: React.FC<Match3TutorialModalProps> = ({
  onClose,
}) => {
  const [step, setStep] = useState(0);

  const sola = getCharacterById('sola');
  const kvint = getCharacterById('kvint');
  const bron = getCharacterById('bron');
  const hosts = [sola, kvint, bron];
  const currentHost = hosts[step];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="aura-card-gold relative w-full max-w-[380px] space-y-4 rounded-[30px] p-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть подсказку"
          className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-white/80 transition-transform active:scale-90"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Character Host Header */}
        <div className="flex items-center gap-3 pr-7">
          {currentHost.avatar && (
            <img
              src={currentHost.avatar}
              alt={currentHost.name}
              className="h-12 w-12 shrink-0 rounded-2xl object-cover ring-2 ring-[#F6D28B]/50"
            />
          )}
          <div className="min-w-0">
            <span
              className="text-[10px] font-black uppercase tracking-wider"
              style={{ color: currentHost.accentHex }}
            >
              Инструктаж · {currentHost.name}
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

        {/* Slide Content */}
        {step === 0 && (
          <div className="space-y-2.5 text-xs leading-relaxed text-white/90">
            <div className="flex items-center justify-around rounded-2xl border border-white/10 bg-black/35 py-3">
              <img
                src="/assets/match3/star_gem_red.png"
                alt="Рубин"
                className="h-11 w-11 object-contain"
              />
              <img
                src="/assets/match3/star_gem_red.png"
                alt="Рубин"
                className="h-11 w-11 object-contain"
              />
              <img
                src="/assets/match3/star_gem_red.png"
                alt="Рубин"
                className="h-11 w-11 object-contain"
              />
            </div>
            <p className="rounded-2xl border border-white/10 bg-black/25 p-3">
              <strong className="text-[#F6D28B]">1. Собирайте 3 в ряд:</strong>{' '}
              проведите пальцем (свайп) или нажмите на два соседних кристалла,
              чтобы поменять их местами.
            </p>
            <p className="rounded-2xl border border-white/10 bg-black/25 p-3">
              <strong className="text-emerald-300">2. Выполняйте цели:</strong>{' '}
              сверху показано, сколько кристаллов, льда и ящиков осталось убрать
              до конца ходов. Ящики ломаются от взрывов или матчей рядом!
            </p>
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-black/30 p-2.5 text-center">
              <img
                src="/assets/match3/star_booster_rocket.png"
                alt="Плазма-ракета"
                className="h-11 w-11 object-contain"
              />
              <span className="mt-1 font-black text-sky-300">4 в ряд</span>
              <span className="mt-0.5 text-[10px] text-[var(--aura-muted)]">
                Плазма-ракета: сносит линию + импульс по бокам
              </span>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-black/30 p-2.5 text-center">
              <img
                src="/assets/match3/star_booster_bomb.png"
                alt="Грави-бомба"
                className="h-11 w-11 object-contain"
              />
              <span className="mt-1 font-black text-violet-300">L или T</span>
              <span className="mt-0.5 text-[10px] text-[var(--aura-muted)]">
                Грави-бомба: звёздный взрыв на 13 клеток
              </span>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-black/30 p-2.5 text-center">
              <img
                src="/assets/match3/star_booster_plane.png"
                alt="Мини-дрон"
                className="h-11 w-11 object-contain"
              />
              <span className="mt-1 font-black text-teal-300">Квадрат 2×2</span>
              <span className="mt-0.5 text-[10px] text-[var(--aura-muted)]">
                Мини-дрон: летит в нужную цель + бьёт рядом
              </span>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-black/30 p-2.5 text-center">
              <img
                src="/assets/match3/star_booster_rainbow.png"
                alt="Чёрная призма"
                className="h-11 w-11 object-contain"
              />
              <span className="mt-1 font-black text-[#F6D28B]">5 в ряд</span>
              <span className="mt-0.5 text-[10px] text-[var(--aura-muted)]">
                Призма: стирает целый цвет и бьёт ящики рядом
              </span>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-2.5 text-xs leading-relaxed text-white/90">
            <div className="rounded-2xl border border-[#F6D28B]/30 bg-[#F6D28B]/10 p-3">
              <strong className="text-[#F6D28B]">⚡ 1 тап или свайп:</strong>{' '}
              просто нажмите на любой созданный бустер на поле (или свайпните
              его в сторону) — он сработает моментально!
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
              <strong className="text-sky-300">💥 Супер-Комбо:</strong>{' '}
              поменяйте местами два соседних бустера — например,{' '}
              <strong>Бомба + Ракета</strong> сметут 3 ряда и 3 столбца сразу!
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
              <strong className="text-violet-300">🛠 Инструменты снизу:</strong>{' '}
              <strong>Молоток</strong> ломает любую клетку без траты хода,{' '}
              <strong>Перчатка</strong> сближает фишки, а{' '}
              <strong>Микс</strong> перемешивает поле.
            </div>
          </div>
        )}

        {/* Dots + Action Button */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStep(i)}
                aria-label={`Слайд ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  step === i ? 'w-6 bg-[#F6D28B]' : 'w-2 bg-white/25'
                }`}
              />
            ))}
          </div>

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="aura-gold-pill inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-black transition-transform active:scale-95"
            >
              <span>Дальше</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="aura-gold-pill inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-black transition-transform active:scale-95"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Понятно, в игру!</span>
            </button>
          )}
        </div>

        <p className="flex items-center justify-center gap-1 text-[10px] text-[var(--aura-muted)]">
          <Sparkles className="h-3 w-3 text-[#F6D28B]" />
          <span>Эту памятку всегда можно открыть кнопкой «?» сверху</span>
        </p>
      </div>
    </div>
  );
};
