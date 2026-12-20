// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App from '../App.vue';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

const RESULT = {
  headline: 'Заголовок',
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

async function mountApp() {
  const w = mount(App, { attachTo: document.body });
  await w
    .findAll('button')
    .find((b) => b.text() === 'Попробовать')!
    .trigger('click');
  await flushPromises();
  return w;
}

describe('App: сценарий экранов', () => {
  it('первый экран: «Попробовать» открывает форму, логотип возвращает на первый экран', async () => {
    const w = mount(App, { attachTo: document.body });
    expect(w.find('.intro').exists()).toBe(true);
    expect(w.find('textarea').exists()).toBe(false);
    await w
      .findAll('button')
      .find((b) => b.text() === 'Попробовать')!
      .trigger('click');
    await flushPromises();
    expect(w.find('textarea').exists()).toBe(true);
    await w.find('.header__logo').trigger('click');
    await flushPromises();
    expect(w.find('.intro').exists()).toBe(true);
  });

  it('пустое поле: подсказка, запрос не уходит', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const w = await mountApp();
    await w.find('form').trigger('submit');
    expect(w.text()).toContain('поле пустое');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('«ываа»: подсказка у поля, запрос не уходит, текст остаётся', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const w = await mountApp();
    await w.find('textarea').setValue('ываа');
    await w.find('form').trigger('submit');
    await flushPromises();
    expect(w.text()).toContain('Слишком мало текста: нужно больше 5 слов.');
    expect(fetchMock).not.toHaveBeenCalled();
    expect((w.find('textarea').element as HTMLTextAreaElement).value).toBe('ываа');
  });

  it('form → loading → result → «Изменить текст» сохраняет текст', async () => {
    let resolve!: (r: Response) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>((r) => (resolve = r))),
    );
    const w = await mountApp();
    await w.find('textarea').setValue('Аня подготовит макет, Борис проверит форму.');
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
    expect((w.find('textarea').element as HTMLTextAreaElement).value).toBe(
      'Аня подготовит макет, Борис проверит форму.',
    );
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
    const w = await mountApp();
    await w.find('textarea').setValue('Аня подготовит макет, Борис проверит форму.');
    await w.find('form').trigger('submit');
    await flushPromises();
    await new Promise((r) => setTimeout(r, 0));
    await flushPromises();
    expect(document.body.textContent).toContain('Сервис недоступен');
    expect(document.body.textContent).toContain('Ваш текст сохранён');
    expect([...document.querySelectorAll('button')].some((b) => b.textContent?.trim() === 'Повторить')).toBe(
      true,
    );
    expect((w.find('textarea').element as HTMLTextAreaElement).value).toBe(
      'Аня подготовит макет, Борис проверит форму.',
    );
  });
});
