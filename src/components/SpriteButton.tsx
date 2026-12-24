import React, { useState } from 'react';
import { soundFx } from '../game/soundFx';
import { hapticImpact } from '../lib/telegram';

export type SpriteBtnVariant = 'yellow' | 'green' | 'blue' | 'red' | 'purple' | 'gold' | 'wide_gold';

const BTN_SRC: Record<SpriteBtnVariant, string> = {
  yellow: '/assets/bob/ult/buttons/btn_yellow.png',
  green: '/assets/bob/ult/buttons/btn_green.png',
  blue: '/assets/bob/ult/buttons/btn_blue.png',
  red: '/assets/bob/ult/buttons/btn_red.png',
  purple: '/assets/bob/ult/buttons/btn_purple.png',
  gold: '/assets/bob/ult/buttons/btn_gold.png',
  wide_gold: '/assets/bob/ult/buttons/btn_wide_gold.png',
};

interface SpriteButtonProps {
  variant: SpriteBtnVariant;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
  ariaLabel?: string;
}

export const SpriteButton: React.FC<SpriteButtonProps> = ({
  variant,
  onClick,
  disabled = false,
  className = '',
  children,
  ariaLabel,
}) => {
  const [pressed, setPressed] = useState(false);

  const isDarkText = variant === 'yellow' || variant === 'gold' || variant === 'wide_gold';

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      onPointerDown={() => {
        if (disabled) return;
        setPressed(true);
        hapticImpact('medium', true);
      }}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onClick={() => {
        if (disabled) return;
        soundFx.unlock();
        soundFx.play('click');
        onClick?.();
      }}
      className={`relative inline-flex select-none items-center justify-center transition-all duration-75 disabled:opacity-55 ${
        pressed
          ? 'translate-y-[3px] scale-x-[0.99] scale-y-[0.93] brightness-110 drop-shadow-[0_0_12px_rgba(255,230,90,0.8)]'
          : 'drop-shadow-[0_4px_0_rgba(10,20,48,0.65)]'
      } ${className}`}
    >
      <img
        src={BTN_SRC[variant]}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-fill"
      />
      <span
        className={`bob-font relative z-10 flex w-full flex-col items-center justify-center px-2 leading-none ${
          isDarkText
            ? 'text-[#3D1C02] drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]'
            : 'bob-outline-sm text-white'
        }`}
      >
        {children}
      </span>
    </button>
  );
};
