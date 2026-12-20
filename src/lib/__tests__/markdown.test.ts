import { describe, expect, it } from 'vitest';

import type { SummarizeResult } from '../../../shared/schema';
import { exportFileName, NO_TASKS_TEXT, toMarkdown } from '../markdown';

const span = { start: 0, end: 5 };

describe('toMarkdown', () => {
  it('резюме и задачи с исполнителем, сроком и датой; без ссылок на источник', () => {
    const result: SummarizeResult = {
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
        '# Итоги разговора',
        '',
        '## Резюме',
        '',
        '- Релиз в пятницу.',
        '',
        '## Задачи',
        '',
        '1. Подготовить макет (ответственный: Аня)',
        '2. Доделать загрузку (ответственный: Борис; срок: до четверга · чт, 24 декабря)',
        '3. Обновить README',
        '',
      ].join('\n'),
    );
  });

  it('сообщает, что задач не было', () => {
    expect(toMarkdown({ summary: [{ text: 'Обсудили квартал.', source: null }], tasks: [] })).toContain(
      NO_TASKS_TEXT,
    );
  });
});

describe('exportFileName', () => {
  it('имя по местной дате', () => {
    expect(exportFileName(new Date(2026, 11, 5, 23, 30))).toBe('protocolist-2026-12-05.md');
  });
});
