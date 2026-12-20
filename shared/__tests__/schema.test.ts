import { describe, expect, it } from 'vitest';
import { ApiError, ModelOutput, SummarizeRequest, SummarizeResult } from '../schema.js';

describe('SummarizeRequest', () => {
  it('принимает текст и необязательную дату', () => {
    expect(SummarizeRequest.safeParse({ text: 'a' }).success).toBe(true);
    expect(SummarizeRequest.safeParse({ text: 'a', conversationDate: '2026-12-21' }).success).toBe(true);
    expect(SummarizeRequest.safeParse({ text: 'a', conversationDate: null }).success).toBe(true);
  });
  it('отклоняет неверные типы и формат даты', () => {
    expect(SummarizeRequest.safeParse({}).success).toBe(false);
    expect(SummarizeRequest.safeParse({ text: 42 }).success).toBe(false);
    expect(SummarizeRequest.safeParse({ text: 'a', conversationDate: '21.12.2026' }).success).toBe(false);
  });
});

describe('ModelOutput', () => {
  const task = {
    title: 'Подготовить макет',
    assignee: 'Аня',
    assigneeQuote: 'Аня подготовит макет',
    due: null,
    dueQuote: null,
    dueResolution: { kind: 'none' },
    sourceQuote: 'Аня подготовит макет',
  };
  it('принимает корректный ответ', () => {
    const r = ModelOutput.safeParse({
      headline: 'Итог',
      summary: [{ text: 'x', sourceQuote: 'y' }],
      tasks: [task],
    });
    expect(r.success).toBe(true);
  });
  it('принимает все виды dueResolution', () => {
    const kinds = [
      { kind: 'weekday', weekday: 4, week: 'this_or_next' },
      { kind: 'offset', amount: 1, unit: 'day' },
      { kind: 'date', day: 25, month: 12, year: null },
      { kind: 'end_of', unit: 'month' },
    ];
    for (const dueResolution of kinds) {
      expect(
        ModelOutput.safeParse({ headline: 'Итог', summary: [], tasks: [{ ...task, dueResolution }] }).success,
      ).toBe(true);
    }
  });
  it('отклоняет ответ без обязательных полей', () => {
    expect(ModelOutput.safeParse({ summary: [] }).success).toBe(false);
    expect(ModelOutput.safeParse({ summary: [], tasks: [] }).success).toBe(false); // без заголовка
    const noQuote: Record<string, unknown> = { ...task };
    delete noQuote.sourceQuote;
    expect(ModelOutput.safeParse({ headline: 'x', summary: [], tasks: [noQuote] }).success).toBe(false);
    expect(
      ModelOutput.safeParse({
        headline: 'x',
        summary: [],
        tasks: [{ ...task, dueResolution: { kind: 'someday' } }],
      }).success,
    ).toBe(false);
  });
});

describe('SummarizeResult и ApiError', () => {
  it('принимает позиции, notFound и null', () => {
    const r = SummarizeResult.safeParse({
      headline: 'Итог',
      summary: [{ text: 'x', source: { start: 0, end: 3 } }],
      tasks: [
        {
          title: 't',
          assignee: null,
          due: null,
          dueDate: null,
          source: { notFound: true },
          assigneeSpan: null,
          dueSpan: null,
        },
      ],
    });
    expect(r.success).toBe(true);
  });
  it('проверяет код ошибки', () => {
    expect(ApiError.safeParse({ error: { code: 'too_long', message: 'm' } }).success).toBe(true);
    expect(ApiError.safeParse({ error: { code: 'nope', message: 'm' } }).success).toBe(false);
  });
});
