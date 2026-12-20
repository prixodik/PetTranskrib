// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';

import type { SummarizeResult } from '../../../shared/schema';
import ResultScreen from '../ResultScreen.vue';

const TEXT = 'Аня: Загрузку файлов доделает Борис до четверга. Ещё кто-то должен ускорить отчёт.';
const at = (s: string) => ({ start: TEXT.indexOf(s), end: TEXT.indexOf(s) + s.length });

const RESULT: SummarizeResult = {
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
  document.body.innerHTML = '';
});

function mountResult(result = RESULT) {
  return mount(ResultScreen, { attachTo: document.body, props: { result, sent: { text: TEXT } } });
}

describe('ResultScreen', () => {
  it('показывает резюме, задачи, исполнителя и срок с датой', () => {
    const w = mountResult();
    expect(w.text()).toContain('Команда распределила работу.');
    expect(w.text()).toContain('Борис');
    expect(w.text()).toContain('до четверга · чт, 24 декабря');
    expect(w.text()).toContain('2 задачи');
  });

  it('у задачи без исполнителя и срока нет пустых полей', () => {
    const w = mountResult();
    const second = w.findAll('.tasks__item')[1]!;
    expect(second.find('.tasks__meta').exists()).toBe(false);
    expect(second.text()).toContain('Источник не найден');
  });

  it('текст цитат на экране результата не выводится', () => {
    const w = mountResult();
    expect(w.text()).not.toContain('доделает Борис');
  });

  it('сообщение, если задач не было', () => {
    const w = mountResult({ summary: RESULT.summary, tasks: [] });
    expect(w.text()).toContain('В разговоре задачи не обсуждались.');
    expect(w.text()).toContain('задач нет');
  });

  it('«Где это сказано» открывает окно с тремя подсветками и легендой', async () => {
    const w = mountResult();
    await w
      .findAll('button')
      .find((b) => b.text() === 'Где это сказано')!
      .trigger('click');
    await nextTick();
    const marks = [...document.querySelectorAll('mark')].map((m) => [m.className, m.textContent]);
    expect(marks).toEqual([
      ['source__mark source__mark--quote source__mark--hit', 'Загрузку файлов доделает '],
      ['source__mark source__mark--assignee', 'Борис'],
      ['source__mark source__mark--quote', ' '],
      ['source__mark source__mark--due', 'до четверга'],
    ]);
    expect(document.querySelector('.source__legend')?.textContent).toContain('Кому поручено');
    expect(document.body.textContent).toContain('Задача: Доделать загрузку файлов');
  });

  it('ненайденный источник: пояснение и полный текст без подсветки', async () => {
    const w = mountResult();
    await w
      .findAll('button')
      .find((b) => b.text() === 'Источник не найден')!
      .trigger('click');
    await nextTick();
    expect(document.querySelectorAll('mark')).toHaveLength(0);
    expect(document.body.textContent).toContain('не удалось найти в тексте дословно');
    expect(document.querySelector('.source__text')?.textContent).toBe(TEXT);
  });

  it('«Полный текст» без подсветок и без легенды', async () => {
    const w = mountResult();
    await w
      .findAll('button')
      .find((b) => b.text() === 'Полный текст')!
      .trigger('click');
    await nextTick();
    expect(document.querySelectorAll('mark')).toHaveLength(0);
    expect(document.querySelector('.source__legend')).toBeNull();
    expect(document.querySelector('.source__miss')).toBeNull();
  });

  it('карточки «Скоро» неактивны', () => {
    const w = mountResult();
    const soon = w.findAll('.export__card--soon');
    expect(soon).toHaveLength(2);
    soon.forEach((c) => {
      expect(c.element.tagName).toBe('DIV');
      expect(c.attributes('aria-disabled')).toBe('true');
    });
  });

  it('«Изменить текст» и «Новый разговор» испускают события', async () => {
    const w = mountResult();
    await w
      .findAll('button')
      .find((b) => b.text() === 'Изменить текст')!
      .trigger('click');
    await w
      .findAll('button')
      .find((b) => b.text() === 'Новый разговор')!
      .trigger('click');
    expect(w.emitted('edit')).toHaveLength(1);
    expect(w.emitted('reset')).toHaveLength(1);
  });
});
