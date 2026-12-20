import type { DueResolution } from './schema.js';

/**
 * Календарная дата срока по классификации модели и дате разговора.
 * Работает с календарными датами без времени (UTC-полночь), поэтому часовой пояс не влияет.
 * Возвращает `null`, если дату нельзя определить однозначно.
 */
export function resolveDueDate(
  resolution: DueResolution,
  conversationDate: string | null | undefined,
): string | null {
  if (!conversationDate) return null;
  const base = parseIso(conversationDate);
  if (!base) return null;

  switch (resolution.kind) {
    case 'none':
      return null;
    case 'weekday': {
      const { weekday, week } = resolution;
      if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) return null;
      const baseDow = isoWeekday(base);
      if (week === 'this_or_next') {
        // Ближайший такой день строго после даты разговора.
        const diff = (weekday - baseDow + 7) % 7 || 7;
        return toIso(addDays(base, diff));
      }
      // На следующей календарной неделе (неделя начинается с понедельника).
      const nextMonday = addDays(base, 8 - baseDow);
      return toIso(addDays(nextMonday, weekday - 1));
    }
    case 'offset': {
      const { amount, unit } = resolution;
      if (!Number.isInteger(amount) || amount < 0 || amount > 366) return null;
      if (unit === 'day') return toIso(addDays(base, amount));
      if (unit === 'week') return toIso(addDays(base, amount * 7));
      return addMonths(base, amount);
    }
    case 'date': {
      const { day, month } = resolution;
      let year = resolution.year ?? base.getUTCFullYear();
      let date = makeDate(year, month, day);
      if (!date) return null;
      if (resolution.year == null && date < base) {
        year += 1;
        date = makeDate(year, month, day);
        if (!date) return null;
      }
      return toIso(date);
    }
    case 'end_of': {
      if (resolution.unit === 'week') return toIso(addDays(base, 7 - isoWeekday(base)));
      const last = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0));
      return toIso(last);
    }
  }
}

const FORMATTER = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** «чт, 24 декабря» */
export function formatDueDate(iso: string): string {
  const d = parseIso(iso);
  return d ? FORMATTER.format(d) : iso;
}

export function parseIso(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return makeDate(Number(m[1]), Number(m[2]), Number(m[3]));
}

function makeDate(year: number, month: number, day: number): Date | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return d;
}

function isoWeekday(d: Date): number {
  return d.getUTCDay() === 0 ? 7 : d.getUTCDay();
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86_400_000);
}

function addMonths(d: Date, months: number): string {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return toIso(new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), lastDay))));
}

export function toIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
