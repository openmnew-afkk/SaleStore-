import React from 'react';

interface FlakeConfig {
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
  gold?: boolean;
}

const SNOWFLAKES: FlakeConfig[] = [
  { left: '6%', size: 4, duration: '11.5s', delay: '-2s', drift: '16px', opacity: 0.65 },
  { left: '15%', size: 3, duration: '9.8s', delay: '-4s', drift: '12px', opacity: 0.72, gold: true },
  { left: '25%', size: 4, duration: '12.5s', delay: '-1s', drift: '-14px', opacity: 0.6 },
  { left: '36%', size: 3, duration: '10.2s', delay: '-5s', drift: '10px', opacity: 0.75 },
  { left: '46%', size: 4, duration: '13s', delay: '-3s', drift: '-12px', opacity: 0.62, gold: true },
  { left: '57%', size: 3, duration: '10.6s', delay: '-7s', drift: '14px', opacity: 0.68 },
  { left: '67%', size: 4, duration: '12s', delay: '-6s', drift: '-16px', opacity: 0.58 },
  { left: '77%', size: 3, duration: '11s', delay: '-4.5s', drift: '14px', opacity: 0.7, gold: true },
  { left: '86%', size: 3, duration: '9.6s', delay: '-1.5s', drift: '12px', opacity: 0.72 },
  { left: '94%', size: 4, duration: '11.8s', delay: '-3.5s', drift: '-12px', opacity: 0.64, gold: true },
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
          className={`snowflake-particle ${
            flake.gold ? 'snowflake-particle--gold' : ''
          }`}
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
