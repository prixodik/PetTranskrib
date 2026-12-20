import { describe, expect, it } from 'vitest';

import type { Task } from '../../../shared/schema';
import { countSpeakers, groupByAssignee, NO_ASSIGNEE, weekBoard } from '../groups';

const t = (title: string, assignee: string | null, dueDate: string | null = null): Task => ({
  title,
  assignee,
  due: dueDate ? 'до …' : null,
  dueDate,
  source: null,
  assigneeSpan: null,
  dueSpan: null,
});

describe('groupByAssignee', () => {
  it('порядок первого появления, разное написание в одну группу, «Без исполнителя» в конце', () => {
    const groups = groupByAssignee([
      t('a', null),
      t('b', 'Кирилл'),
      t('c', 'Борис'),
      t('d', ' кирилл '),
      t('e', '  '),
    ]);
    expect(groups.map((g) => [g.label, g.tasks.map((x) => x.title)])).toEqual([
      ['Кирилл', ['b', 'd']],
      ['Борис', ['c']],
      [NO_ASSIGNEE, ['a', 'e']],
    ]);
    expect(groups.at(-1)?.assignee).toBeNull();
  });

  it('пустой список', () => {
    expect(groupByAssignee([])).toEqual([]);
  });
});

describe('weekBoard', () => {
  it('неделя самой ранней даты (пн–пт), остальное в пояснении', () => {
    const board = weekBoard([
      t('ср', 'Борис', '2026-12-23'),
      t('вт', 'Лена', '2026-12-22'),
      t('сб', 'Аня', '2026-12-26'),
      t('след', 'Аня', '2026-12-29'),
      t('без', null),
    ])!;
    expect(board.days.map((d) => `${d.weekday} ${d.day}`)).toEqual([
      'Пн 21',
      'Вт 22',
      'Ср 23',
      'Чт 24',
      'Пт 25',
    ]);
    expect(board.days[1]?.tasks.map((x) => x.title)).toEqual(['вт']);
    expect(board.days[2]?.tasks.map((x) => x.title)).toEqual(['ср']);
    expect(board.outside.map((x) => x.title)).toEqual(['сб', 'след']);
    expect(board.undated.map((x) => x.title)).toEqual(['без']);
  });

  it('самая ранняя дата в воскресенье: неделя с предыдущего понедельника', () => {
    const board = weekBoard([t('вс', null, '2026-12-27')])!;
    expect(board.days[0]?.iso).toBe('2026-12-21');
    expect(board.outside).toHaveLength(1);
  });

  it('без дат секции нет', () => {
    expect(weekBoard([t('x', 'Аня')])).toBeNull();
  });
});

describe('countSpeakers', () => {
  it('уникальные имена в начале реплик', () => {
    expect(countSpeakers('Аня: привет\nБорис: да\nаня: ещё\nКирилл Петров: я\nЛена: ок\nАня: всё')).toBe(4);
  });

  it('нет имён или одна реплика: не показываем', () => {
    expect(countSpeakers('Договорились выпустить первую версию в пятницу.')).toBeNull();
    expect(countSpeakers('Аня: одна реплика')).toBeNull();
  });

  it('не принимает обычные фразы с двоеточием за имя', () => {
    expect(countSpeakers('итого: два пункта\nвнимание: важно')).toBeNull();
  });
});
