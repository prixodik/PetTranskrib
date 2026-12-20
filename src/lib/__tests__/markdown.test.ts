import { describe, expect, it } from 'vitest';

import type { SummarizeResult } from '../../../shared/schema';
import { exportFileName, NO_TASKS_TEXT, toMarkdown } from '../markdown';

const span = { start: 0, end: 5 };

describe('toMarkdown', () => {
  it('резюме и задачи с исполнителем, сроком и датой; без ссылок на источник', () => {
    const result: SummarizeResult = {
      headline: 'Заголовок',
      summary: [{ text: 'Релиз в пятницу.', source: span }],
      tasks: [
        {
          title: 'Подготовить макет',
          assignee: 'Аня',
          due: null,
          dueDate: null,
          source: span,
          assigneeSpan: span,
          dueSpan: null,
        },
        {
          title: 'Доделать загрузку',
          assignee: 'Борис',
          due: 'до четверга',
          dueDate: '2026-12-24',
          source: span,
          assigneeSpan: span,
          dueSpan: span,
        },
        {
          title: 'Обновить README',
          assignee: null,
          due: null,
          dueDate: null,
          source: { notFound: true },
          assigneeSpan: null,
          dueSpan: null,
        },
      ],
    };
    expect(toMarkdown(result)).toBe(
      [
        '# Заголовок',
        '',
        '## Резюме',
        '',
        '- Релиз в пятницу.',
        '',
        '## Задачи',
        '',
        '### Аня',
        '',
        '- Подготовить макет',
        '',
        '### Борис',
        '',
        '- Доделать загрузку (срок: до четверга · чт, 24 декабря)',
        '',
        '### Без исполнителя',
        '',
        '- Обновить README',
        '',
      ].join('\n'),
    );
  });

  it('сообщает, что задач не было', () => {
    expect(
      toMarkdown({
        headline: 'Заголовок',
        summary: [{ text: 'Обсудили квартал.', source: null }],
        tasks: [],
      }),
    ).toContain(NO_TASKS_TEXT);
  });
});

it('пустой заголовок заменяется на «Итоги разговора»', () => {
  expect(toMarkdown({ headline: '', summary: [], tasks: [] })).toMatch(/^# Итоги разговора\n/);
});

describe('exportFileName', () => {
  it('имя по местной дате', () => {
    expect(exportFileName(new Date(2026, 11, 5, 23, 30))).toBe('protocolist-2026-12-05.md');
  });
});
