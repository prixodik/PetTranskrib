import type { TextSpan } from './schema.js';

export type HighlightKind = 'quote' | 'assignee' | 'due';

export interface Highlight {
  kind: HighlightKind;
  span: TextSpan;
}

export interface Segment {
  text: string;
  kind: HighlightKind | null;
  start: number;
}

/** Приоритет при пересечении: исполнитель и срок видны поверх цитаты. */
const PRIORITY: Record<HighlightKind, number> = { quote: 1, assignee: 2, due: 3 };

/**
 * Разбивает текст на непересекающиеся сегменты для вывода с подсветками.
 * Текст выводится интерполяцией, поэтому HTML из расшифровки никогда не исполняется.
 */
export function buildSegments(text: string, highlights: Highlight[]): Segment[] {
  const valid = highlights.filter(
    (h) => h.span.start >= 0 && h.span.end <= text.length && h.span.start < h.span.end,
  );
  if (valid.length === 0) return text ? [{ text, kind: null, start: 0 }] : [];

  // Точки разреза: края всех подсветок.
  const cuts = new Set<number>([0, text.length]);
  for (const h of valid) {
    cuts.add(h.span.start);
    cuts.add(h.span.end);
  }
  const points = [...cuts].sort((a, b) => a - b);

  const segments: Segment[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i] as number;
    const end = points[i + 1] as number;
    let kind: HighlightKind | null = null;
    for (const h of valid) {
      if (h.span.start <= start && h.span.end >= end && (!kind || PRIORITY[h.kind] > PRIORITY[kind])) {
        kind = h.kind;
      }
    }
    const prev = segments[segments.length - 1];
    if (prev && prev.kind === kind) prev.text += text.slice(start, end);
    else segments.push({ text: text.slice(start, end), kind, start });
  }
  return segments;
}
