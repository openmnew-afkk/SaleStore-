export interface TimeRemaining {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

export function getTimeRemaining(endsAtIso: string): TimeRemaining {
  const targetMs = new Date(endsAtIso).getTime();
  const diff = targetMs - Date.now();

  if (!Number.isFinite(diff) || diff <= 0) {
    return {
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      expired: true,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    totalMs: diff,
    days,
    hours,
    minutes,
    seconds,
    expired: false,
  };
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatShortEndBadge(endsAtIso: string, status: string): string {
  if (status === 'ended') return 'Завершён';
  const remaining = getTimeRemaining(endsAtIso);
  if (remaining.expired) return 'Итоги скоро';
  if (remaining.days >= 1) {
    const date = new Date(endsAtIso);
    return `До ${date.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
    })}`;
  }
  if (remaining.hours >= 1) {
    return `Осталось ${remaining.hours}ч`;
  }
  return `Осталось ${Math.max(1, remaining.minutes)}м`;
}

export function formatDateTimeRu(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toLocalDateTimeInputValue(date: Date): string {
  const tzOffsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}
