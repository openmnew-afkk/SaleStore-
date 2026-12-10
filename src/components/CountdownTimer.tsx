import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { getTimeRemaining, pad2 } from '../lib/time';

interface CountdownTimerProps {
  endsAt: string;
  status: string;
  variant?: 'compact' | 'full';
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  endsAt,
  status,
  variant = 'full',
}) => {
  const [remaining, setRemaining] = useState(() => getTimeRemaining(endsAt));

  useEffect(() => {
    setRemaining(getTimeRemaining(endsAt));
    if (status !== 'active') return;

    const timer = window.setInterval(() => {
      setRemaining(getTimeRemaining(endsAt));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [endsAt, status]);

  if (variant === 'compact') {
    if (status !== 'active' || remaining.expired) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
          <Clock className="h-3.5 w-3.5" />
          {status === 'ended' ? 'Завершён' : 'Подведение итогов'}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
        <Clock className="h-3.5 w-3.5 text-[#7C4DFF]" />
        {remaining.days > 0 ? `${remaining.days}д ` : ''}
        {pad2(remaining.hours)}:{pad2(remaining.minutes)}:{pad2(remaining.seconds)}
      </span>
    );
  }

  if (status !== 'active' || remaining.expired) {
    return (
      <div className="glass-card flex items-center justify-between px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <Clock className="h-5 w-5 text-[var(--text-secondary)]" />
          <span className="text-sm font-semibold">
            {status === 'ended' ? 'Розыгрыш завершён' : 'Приём заявок окончен'}
          </span>
        </div>
        <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-500">
          Итоги готовы
        </span>
      </div>
    );
  }

  const cells = [
    { label: 'Дней', value: pad2(remaining.days) },
    { label: 'Часов', value: pad2(remaining.hours) },
    { label: 'Минут', value: pad2(remaining.minutes) },
    { label: 'Секунд', value: pad2(remaining.seconds) },
  ];

  return (
    <div className="grid grid-cols-4 gap-2">
      {cells.map((cell) => (
        <div
          key={cell.label}
          className="glass-card flex flex-col items-center justify-center rounded-2xl py-2.5 px-1"
        >
          <span className="text-xl font-extrabold tabular-nums tracking-tight">
            {cell.value}
          </span>
          <span className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
            {cell.label}
          </span>
        </div>
      ))}
    </div>
  );
};
