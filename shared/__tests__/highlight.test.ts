import { describe, expect, it } from 'vitest';
import { buildSegments } from '../highlight.js';

describe('buildSegments', () => {
  const text = 'Аня: Кирилл, подготовь отчёт до среды. Спасибо.';
  const q = { start: 5, end: 37 }; // «Кирилл, подготовь отчёт до среды»
  const who = { start: 5, end: 11 }; // «Кирилл»
  const due = { start: 29, end: 37 }; // «до среды»

  it('без подсветок возвращает весь текст', () => {
    expect(buildSegments(text, [])).toEqual([{ text, kind: null, start: 0 }]);
  });

  it('исполнитель и срок поверх цитаты, сегменты не пересекаются и покрывают текст', () => {
    const segs = buildSegments(text, [
      { kind: 'quote', span: q },
      { kind: 'assignee', span: who },
      { kind: 'due', span: due },
    ]);
    expect(segs.map((s) => [s.kind, s.text])).toEqual([
      [null, 'Аня: '],
      ['assignee', 'Кирилл'],
      ['quote', ', подготовь отчёт '],
      ['due', 'до среды'],
      [null, '. Спасибо.'],
    ]);
    expect(segs.map((s) => s.text).join('')).toBe(text);
  });

  it('игнорирует некорректные диапазоны', () => {
    const segs = buildSegments(text, [
      { kind: 'quote', span: { start: 10, end: 5 } },
      { kind: 'due', span: { start: 0, end: 999 } },
    ]);
    expect(segs).toEqual([{ text, kind: null, start: 0 }]);
  });

  it('подсветки вне цитаты', () => {
    const t = 'Кирилл: ок. Аня: сделай отчёт. Кирилл: до среды.';
    const segs = buildSegments(t, [
      { kind: 'assignee', span: { start: 0, end: 6 } },
      { kind: 'quote', span: { start: 17, end: 29 } },
      { kind: 'due', span: { start: 39, end: 47 } },
    ]);
    expect(segs.filter((s) => s.kind).map((s) => s.text)).toEqual(['Кирилл', 'сделай отчёт', 'до среды']);
  });
});
