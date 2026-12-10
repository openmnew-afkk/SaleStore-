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

export function parseLocalDateTimeToIso(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const localMatch =
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (localMatch) {
    const year = Number(localMatch[1]);
    const month = Number(localMatch[2]) - 1;
    const day = Number(localMatch[3]);
    const hour = Number(localMatch[4]);
    const minute = Number(localMatch[5]);
    const second = localMatch[6] ? Number(localMatch[6]) : 0;
    const d = new Date(year, month, day, hour, minute, second, 0);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}
