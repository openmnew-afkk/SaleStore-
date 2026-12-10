import React from 'react';

interface FlakeConfig {
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
  blur?: boolean;
}

const SNOWFLAKES: FlakeConfig[] = [
  { left: '4%', size: 4, duration: '11s', delay: '-2s', drift: '18px', opacity: 0.65 },
  { left: '9%', size: 6, duration: '14s', delay: '-7s', drift: '-14px', opacity: 0.5, blur: true },
  { left: '15%', size: 3, duration: '9.5s', delay: '-4s', drift: '12px', opacity: 0.75 },
  { left: '21%', size: 5, duration: '13s', delay: '-9s', drift: '-20px', opacity: 0.55 },
  { left: '27%', size: 4, duration: '10.5s', delay: '-1s', drift: '16px', opacity: 0.7 },
  { left: '33%', size: 7, duration: '15.5s', delay: '-11s', drift: '-18px', opacity: 0.45, blur: true },
  { left: '39%', size: 3, duration: '8.8s', delay: '-5s', drift: '10px', opacity: 0.8 },
  { left: '45%', size: 5, duration: '12.5s', delay: '-3s', drift: '-12px', opacity: 0.6 },
  { left: '51%', size: 4, duration: '10.8s', delay: '-8s', drift: '22px', opacity: 0.7 },
  { left: '57%', size: 6, duration: '14.2s', delay: '-6s', drift: '-16px', opacity: 0.5, blur: true },
  { left: '63%', size: 3, duration: '9.2s', delay: '-2.5s', drift: '14px', opacity: 0.75 },
  { left: '69%', size: 5, duration: '12.8s', delay: '-10s', drift: '-20px', opacity: 0.6 },
  { left: '75%', size: 4, duration: '11.4s', delay: '-4.5s', drift: '15px', opacity: 0.65 },
  { left: '81%', size: 6, duration: '15s', delay: '-8.5s', drift: '-14px', opacity: 0.45, blur: true },
  { left: '87%', size: 3, duration: '9.6s', delay: '-1.5s', drift: '12px', opacity: 0.8 },
  { left: '92%', size: 5, duration: '13.2s', delay: '-6.5s', drift: '-18px', opacity: 0.55 },
  { left: '96%', size: 4, duration: '10.2s', delay: '-3.5s', drift: '14px', opacity: 0.7 },
];

export const Snowfall: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      {SNOWFLAKES.map((flake, idx) => (
        <span
          key={idx}
          className={`snowflake-particle ${flake.blur ? 'blur-[1px]' : ''}`}
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              '--snow-drift': flake.drift,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
