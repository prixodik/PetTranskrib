import { describe, expect, it } from 'vitest';
import { formatDueDate, resolveDueDate } from '../dueDate.js';
import type { DueResolution } from '../schema.js';

// Понедельник 21 декабря 2026
const MON = '2026-12-21';

describe('resolveDueDate', () => {
  const cases: Array<[string, DueResolution, string, string | null]> = [
    ['до четверга (в понедельник)', { kind: 'weekday', weekday: 4, week: 'this_or_next' }, MON, '2026-12-24'],
    [
      'до понедельника (в понедельник) = через неделю',
      { kind: 'weekday', weekday: 1, week: 'this_or_next' },
      MON,
      '2026-12-28',
    ],
    ['в воскресенье', { kind: 'weekday', weekday: 7, week: 'this_or_next' }, MON, '2026-12-27'],
    ['в четверг на следующей неделе', { kind: 'weekday', weekday: 4, week: 'next' }, MON, '2026-12-31'],
    [
      'в понедельник на следующей неделе из воскресенья',
      { kind: 'weekday', weekday: 1, week: 'next' },
      '2026-12-27',
      '2026-12-28',
    ],
    ['завтра', { kind: 'offset', amount: 1, unit: 'day' }, MON, '2026-12-22'],
    ['через неделю', { kind: 'offset', amount: 1, unit: 'week' }, MON, '2026-12-28'],
    ['через две недели, через год', { kind: 'offset', amount: 2, unit: 'week' }, '2026-12-28', '2027-01-11'],
    ['через месяц с 31 января', { kind: 'offset', amount: 1, unit: 'month' }, '2027-01-31', '2027-02-28'],
    ['25 декабря без года', { kind: 'date', day: 25, month: 12, year: null }, MON, '2026-12-25'],
    [
      '10 января без года = следующий год',
      { kind: 'date', day: 10, month: 1, year: null },
      MON,
      '2027-01-10',
    ],
    ['явный год', { kind: 'date', day: 1, month: 3, year: 2027 }, MON, '2027-03-01'],
    ['несуществующая дата', { kind: 'date', day: 31, month: 2, year: null }, MON, null],
    ['до конца недели', { kind: 'end_of', unit: 'week' }, MON, '2026-12-27'],
    ['до конца недели в воскресенье', { kind: 'end_of', unit: 'week' }, '2026-12-27', '2026-12-27'],
    ['до конца месяца', { kind: 'end_of', unit: 'month' }, '2027-02-10', '2027-02-28'],
    ['none', { kind: 'none' }, MON, null],
    ['неверный день недели', { kind: 'weekday', weekday: 9, week: 'this_or_next' }, MON, null],
    ['отрицательное смещение', { kind: 'offset', amount: -1, unit: 'day' }, MON, null],
  ];
  it.each(cases)('%s', (_name, resolution, date, expected) => {
    expect(resolveDueDate(resolution, date)).toBe(expected);
  });

  it('без даты разговора возвращает null', () => {
    expect(resolveDueDate({ kind: 'offset', amount: 1, unit: 'day' }, null)).toBeNull();
    expect(resolveDueDate({ kind: 'offset', amount: 1, unit: 'day' }, 'не дата')).toBeNull();
  });
});

describe('formatDueDate', () => {
  it('форматирует по-русски', () => {
    expect(formatDueDate('2026-12-24')).toBe('чт, 24 декабря');
  });
});
