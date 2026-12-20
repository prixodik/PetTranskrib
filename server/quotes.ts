import type { SpanRef, TextSpan } from '../shared/schema.js';

/**
 * Поиск дословной цитаты модели в исходном тексте.
 * Сначала точное совпадение, затем по нормализованному тексту (регистр, пробелы, кавычки, тире, ё/е)
 * с картой позиций обратно в исходный текст. Позиции считает код, а не модель.
 */

export interface Normalized {
  text: string;
  /** map[i] = позиция в исходном тексте символа нормализованной строки с индексом i */
  map: number[];
}

const QUOTES = /[«»„“”‟"'‘’‚‛`]/;
const DASHES = /[‐‑‒–—―−]/;
const SPACE = /\s/;

export function normalize(input: string): Normalized {
  let text = '';
  const map: number[] = [];
  let prevSpace = true; // убирает ведущие пробелы
  for (let i = 0; i < input.length; i++) {
    let ch = input[i] as string;
    if (SPACE.test(ch)) {
      if (prevSpace) continue;
      ch = ' ';
      prevSpace = true;
    } else {
      prevSpace = false;
      if (QUOTES.test(ch)) ch = '"';
      else if (DASHES.test(ch)) ch = '-';
      else if (ch === '…') ch = '.';
      else {
        ch = ch.toLowerCase();
        if (ch === 'ё') ch = 'е';
      }
    }
    text += ch;
    map.push(i);
  }
  if (text.endsWith(' ')) {
    text = text.slice(0, -1);
    map.pop();
  }
  return { text, map };
}

/** Обрезает края цитаты от пробелов, кавычек и знаков препинания, которые модель часто добавляет. */
function trimQuote(q: string): string {
  return q.replace(/^[\s"'«»„“”.,;:!?…-]+|[\s"'«»„“”.,;:!?…-]+$/g, '');
}

/** Разбивает цитату по многоточию: модель иногда сокращает середину фразы. */
function splitByEllipsis(q: string): string[] {
  return q
    .split(/\s*(?:\.\.\.|…)\s*/)
    .map(trimQuote)
    .filter((p) => p.length > 0);
}

/** Все вхождения подстроки. */
function allIndexes(haystack: string, needle: string): number[] {
  const out: number[] = [];
  if (!needle) return out;
  let i = haystack.indexOf(needle);
  while (i !== -1) {
    out.push(i);
    i = haystack.indexOf(needle, i + 1);
  }
  return out;
}

function distance(span: TextSpan, anchor: TextSpan): number {
  if (span.end <= anchor.start) return anchor.start - span.end;
  if (span.start >= anchor.end) return span.start - anchor.end;
  return 0;
}

export interface LocateOptions {
  /** Если вхождений несколько, выбрать ближайшее к этому диапазону. */
  near?: TextSpan;
}

/** Находит все кандидаты для одной части цитаты (без многоточий). */
function candidates(source: string, norm: Normalized, part: string): TextSpan[] {
  const exact = allIndexes(source, part).map((start) => ({ start, end: start + part.length }));
  if (exact.length > 0) return exact;
  const np = normalize(part).text;
  if (!np) return [];
  return allIndexes(norm.text, np).map((ns) => ({
    start: norm.map[ns] as number,
    end: (norm.map[ns + np.length - 1] as number) + 1,
  }));
}

function pick(spans: TextSpan[], near?: TextSpan): TextSpan | undefined {
  if (spans.length === 0) return undefined;
  if (!near) return spans[0];
  return spans.reduce((best, s) => (distance(s, near) < distance(best, near) ? s : best));
}

/**
 * Возвращает позицию цитаты, `{ notFound: true }`, если её нет в тексте,
 * или `null`, если цитаты нет вовсе (например, исполнитель не назван).
 */
export function locateQuote(
  source: string,
  quote: string | null | undefined,
  options: LocateOptions = {},
  norm: Normalized = normalize(source),
): SpanRef {
  if (quote == null) return null;
  const parts = splitByEllipsis(quote);
  if (parts.length === 0) return null;

  // Первая часть ищется у якоря, следующие должны идти после предыдущей.
  const first = pick(candidates(source, norm, parts[0] as string), options.near);
  if (!first) return { notFound: true };
  let end = first.end;
  for (const part of parts.slice(1)) {
    const next = candidates(source, norm, part).find((s) => s.start >= end);
    if (!next) return { notFound: true };
    end = next.end;
  }
  return { start: first.start, end };
}
