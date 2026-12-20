import { describe, expect, it } from 'vitest';
import { locateQuote, normalize } from '../quotes.js';
import { isTextSpan } from '../../shared/schema.js';

const slice = (text: string, ref: ReturnType<typeof locateQuote>) =>
  ref && isTextSpan(ref) ? text.slice(ref.start, ref.end) : ref;

describe('normalize', () => {
  it('сводит регистр, пробелы, кавычки, тире и ё', () => {
    const n = normalize('  Ёлка —  «Тест»\n\nконец ');
    expect(n.text).toBe('елка - "тест" конец');
    expect(n.map).toHaveLength(n.text.length);
  });
});

describe('locateQuote', () => {
  const text =
    'Аня: Договорились выпустить первую версию в пятницу.\nБорис: Я проверю «форму заявки» — до среды.';

  it('находит точное совпадение', () => {
    expect(slice(text, locateQuote(text, 'выпустить первую версию в пятницу'))).toBe(
      'выпустить первую версию в пятницу',
    );
  });

  it('находит совпадение после нормализации и возвращает позиции исходного текста', () => {
    const ref = locateQuote(text, 'я проверю "форму заявки" - до среды');
    expect(slice(text, ref)).toBe('Я проверю «форму заявки» — до среды');
  });

  it('отбрасывает кавычки и точки по краям цитаты', () => {
    expect(slice(text, locateQuote(text, '«Договорились выпустить первую версию в пятницу.»'))).toBe(
      'Договорились выпустить первую версию в пятницу',
    );
  });

  it('находит фрагмент через перенос строки', () => {
    const t = 'первая строка\n   вторая строка';
    expect(slice(t, locateQuote(t, 'строка вторая'))).toBe('строка\n   вторая');
  });

  it('склеивает части цитаты с многоточием', () => {
    expect(slice(text, locateQuote(text, 'Договорились … в пятницу'))).toBe(
      'Договорились выпустить первую версию в пятницу',
    );
  });

  it('сообщает, что цитата не найдена', () => {
    expect(locateQuote(text, 'Кирилл сделает отчёт')).toEqual({ notFound: true });
    expect(locateQuote(text, 'Договорились … в понедельник')).toEqual({ notFound: true });
  });

  it('возвращает null, если цитаты нет', () => {
    expect(locateQuote(text, null)).toBeNull();
    expect(locateQuote(text, '  ... ')).toBeNull();
  });

  it('при повторах выбирает вхождение рядом с якорем', () => {
    const t = 'Кирилл открыл встречу. Потом много текста. Кирилл, подготовь отчёт до среды.';
    const anchor = locateQuote(t, 'подготовь отчёт до среды');
    if (!anchor || !isTextSpan(anchor)) throw new Error('anchor');
    const ref = locateQuote(t, 'Кирилл', { near: anchor });
    expect(ref && isTextSpan(ref) && ref.start).toBe(t.lastIndexOf('Кирилл'));
    // без якоря берётся первое
    const first = locateQuote(t, 'Кирилл');
    expect(first && isTextSpan(first) && first.start).toBe(0);
  });
});
