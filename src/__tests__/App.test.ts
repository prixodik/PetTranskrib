// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App from '../App.vue';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

const RESULT = {
  summary: [{ text: 'Команда договорилась выпустить первую версию в пятницу.', source: null }],
  tasks: [
    {
      title: 'Подготовить макет',
      assignee: 'Аня',
      due: null,
      dueDate: null,
      source: null,
      assigneeSpan: null,
      dueSpan: null,
    },
  ],
};

describe('App: сценарий экранов', () => {
  it('пустое поле: подсказка, запрос не уходит', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const w = mount(App, { attachTo: document.body });
    await w.find('form').trigger('submit');
    expect(w.text()).toContain('поле пустое');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('form → loading → result → «Изменить текст» сохраняет текст', async () => {
    let resolve!: (r: Response) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>((r) => (resolve = r))),
    );
    const w = mount(App, { attachTo: document.body });
    await w.find('textarea').setValue('Аня подготовит макет.');
    await w.find('form').trigger('submit');
    await flushPromises();
    expect(w.find('.loading').exists()).toBe(true);
    resolve(new Response(JSON.stringify(RESULT), { status: 200 }));
    await flushPromises();
    await new Promise((r) => setTimeout(r, 0));
    await flushPromises();
    expect(w.find('.result').exists()).toBe(true);
    expect(w.text()).toContain('Подготовить макет');
    await w
      .findAll('button')
      .find((b) => b.text() === 'Изменить текст')!
      .trigger('click');
    await flushPromises();
    expect((w.find('textarea').element as HTMLTextAreaElement).value).toBe('Аня подготовит макет.');
  });

  it('ошибка сервера: окно с «Повторить», текст сохранён', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: { code: 'llm_unavailable', message: 'Сервис недоступен' } }), {
            status: 503,
          }),
      ),
    );
    const w = mount(App, { attachTo: document.body });
    await w.find('textarea').setValue('текст');
    await w.find('form').trigger('submit');
    await flushPromises();
    await new Promise((r) => setTimeout(r, 0));
    await flushPromises();
    expect(document.body.textContent).toContain('Сервис недоступен');
    expect(document.body.textContent).toContain('Ваш текст сохранён');
    expect([...document.querySelectorAll('button')].some((b) => b.textContent?.trim() === 'Повторить')).toBe(
      true,
    );
    expect((w.find('textarea').element as HTMLTextAreaElement).value).toBe('текст');
  });
});
