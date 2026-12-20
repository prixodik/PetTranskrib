// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

import type { SummarizeResult } from '../../../shared/schema';
import ResultScreen from '../ResultScreen.vue';

const TEXT = 'Аня: Загрузку файлов доделает Борис до четверга.\nБорис: Ещё кто-то должен ускорить отчёт.';
const at = (s: string) => ({ start: TEXT.indexOf(s), end: TEXT.indexOf(s) + s.length });

const RESULT: SummarizeResult = {
  headline: 'Заголовок',
  summary: [{ text: 'Команда распределила работу.', source: at('Загрузку файлов') }],
  tasks: [
    {
      title: 'Доделать загрузку файлов',
      assignee: 'Борис',
      due: 'до четверга',
      dueDate: '2026-12-24',
      source: at('Загрузку файлов доделает Борис до четверга'),
      assigneeSpan: at('Борис'),
      dueSpan: at('до четверга'),
    },
    {
      title: 'Ускорить отчёт',
      assignee: null,
      due: null,
      dueDate: null,
      source: { notFound: true },
      assigneeSpan: null,
      dueSpan: null,
    },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

function mountResult(result = RESULT, conversationDate: string | null = '2026-12-21') {
  return mount(ResultScreen, {
    attachTo: document.body,
    props: { result, sent: { text: TEXT, conversationDate } },
  });
}

const button = (w: ReturnType<typeof mountResult>, label: string) =>
  w.findAll('button').find((b) => b.text() === label)!;

describe('ResultScreen', () => {
  it('строка о разговоре, заголовок, резюме, срок с датой', () => {
    const w = mountResult();
    expect(w.find('.eyebrow').text()).toBe('Разговор от 21 декабря 2026 · 2 участника');
    expect(w.find('h1').text()).toBe('Заголовок');
    expect(w.text()).toContain('Команда распределила работу.');
    expect(w.text()).toContain('до четверга · чт, 24 декабря');
  });

  it('пустой заголовок → «Итоги разговора»; без даты нет её части', () => {
    const w = mountResult({ ...RESULT, headline: ' ' }, null);
    expect(w.find('h1').text()).toBe('Итоги разговора');
    expect(w.find('.eyebrow').text()).toBe('2 участника');
  });

  it('группы по исполнителям, «Без исполнителя» последняя', () => {
    const w = mountResult();
    const names = w.findAll('.group__name').map((n) => n.text());
    expect(names).toEqual(['Борис', 'Без исполнителя']);
    const last = w.findAll('.group').at(-1)!;
    expect(last.text()).toContain('Срок не назван');
    expect(last.text()).toContain('Цитата не найдена');
  });

  it('«Копировать список» копирует только задачи группы', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const w = mountResult();
    await w.findAll('.group__copy')[0]!.trigger('click');
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledWith(
      '### Борис\n\n- Доделать загрузку файлов (срок: до четверга · чт, 24 декабря)\n',
    );
    expect(w.emitted('notify')?.[0]).toEqual(['Скопировано']);
  });

  it('отметка «сделано» не меняет экспорт', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const w = mountResult();
    await w.find('.group__checkbox').setValue(true);
    expect(w.find('.group__task').classes()).toContain('group__task--done');
    await button(w, 'Копировать всё').trigger('click');
    await Promise.resolve();
    expect(writeText.mock.calls[0]![0]).not.toMatch(/сделано|\[x\]/i);
  });

  it('сроки на неделю: задача в своём дне, без даты — в пояснении', () => {
    const w = mountResult();
    const days = w.findAll('.week__day');
    expect(days).toHaveLength(5);
    expect(days[3]!.text()).toContain('Чт 24');
    expect(days[3]!.text()).toContain('Доделать загрузку файлов');
    expect(w.find('.week__note').text()).toBe('В неделю не вошли: 1 задача без календарной даты.');
  });

  it('без рассчитанных дат секции «Сроки на неделю» нет', () => {
    const tasks = RESULT.tasks.map((t) => ({ ...t, dueDate: null }));
    const w = mountResult({ ...RESULT, tasks });
    expect(w.find('.week').exists()).toBe(false);
  });

  it('текст цитат на экране результата не выводится', () => {
    const w = mountResult();
    expect(w.text()).not.toContain('доделает Борис');
  });

  it('сообщение, если задач не было', () => {
    const w = mountResult({ ...RESULT, tasks: [] });
    expect(w.text()).toContain('В разговоре задачи не обсуждались.');
    expect(w.find('.group').exists()).toBe(false);
  });

  it('«Открыть в тексте» у задачи: три подсветки, легенда, заголовок окна — задача', async () => {
    const w = mountResult();
    await w.findAll('.group__source')[0]!.trigger('click');
    await nextTick();
    const marks = [...document.querySelectorAll('mark')].map((m) => [m.className, m.textContent]);
    expect(marks).toEqual([
      ['source__mark source__mark--quote source__mark--hit', 'Загрузку файлов доделает '],
      ['source__mark source__mark--assignee', 'Борис'],
      ['source__mark source__mark--quote', ' '],
      ['source__mark source__mark--due', 'до четверга'],
    ]);
    expect(document.querySelector('.source__legend')?.textContent).toContain('Кому');
    expect(document.querySelector('.dialog__title')?.textContent).toBe('Доделать загрузку файлов');
  });

  it('ненайденный источник: пояснение и полный текст без подсветки', async () => {
    const w = mountResult();
    await button(w, 'Цитата не найдена').trigger('click');
    await nextTick();
    expect(document.querySelectorAll('mark')).toHaveLength(0);
    expect(document.body.textContent).toContain('не удалось найти в тексте дословно');
    expect(document.querySelector('.source__text')?.textContent).toBe(TEXT);
  });

  it('«Полный текст» без подсветок и без легенды', async () => {
    const w = mountResult();
    await button(w, 'Полный текст').trigger('click');
    await nextTick();
    expect(document.querySelectorAll('mark')).toHaveLength(0);
    expect(document.querySelector('.source__legend')).toBeNull();
    expect(document.querySelector('.source__miss')).toBeNull();
  });

  it('пометки «скоро» неактивны и не кнопки', () => {
    const w = mountResult();
    const soon = w.findAll('.export__pill');
    expect(soon.map((p) => p.text())).toEqual(['Jira · скоро', 'Notion · скоро', 'Telegram · скоро']);
    soon.forEach((c) => {
      expect(c.element.tagName).toBe('LI');
      expect(c.attributes('aria-disabled')).toBe('true');
    });
  });

  it('пустой результат: «Резюмировать нечего», секции «Забрать результат» нет', () => {
    const w = mountResult({ ...RESULT, summary: [], tasks: [] });
    expect(w.text()).toContain('Резюмировать нечего');
    expect(w.find('.summary').exists()).toBe(false);
    expect(w.find('.export').exists()).toBe(false);
  });

  it('«Изменить текст» и «Новый разговор» испускают события', async () => {
    const w = mountResult();
    await button(w, 'Изменить текст').trigger('click');
    await button(w, 'Новый разговор').trigger('click');
    expect(w.emitted('edit')).toHaveLength(1);
    expect(w.emitted('reset')).toHaveLength(1);
  });
});
