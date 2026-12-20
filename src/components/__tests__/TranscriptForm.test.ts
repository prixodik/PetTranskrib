// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { nextTick, ref } from 'vue';

import TranscriptForm from '../TranscriptForm.vue';

function mountForm(initial = '', extra: Record<string, unknown> = {}) {
  const text = ref(initial);
  const date = ref('');
  const wrapper = mount(TranscriptForm, {
    attachTo: document.body,
    props: {
      text: text.value,
      'onUpdate:text': (v: string) => {
        text.value = v;
        void wrapper.setProps({ text: v });
      },
      date: date.value,
      'onUpdate:date': (v: string) => {
        date.value = v;
        void wrapper.setProps({ date: v });
      },
      length: initial.length,
      maxChars: 100,
      overLimit: false,
      emptyHint: false,
      busy: false,
      retryWaitSec: 0,
      example: 'Пример разговора',
      exampleDate: '2026-12-21',
      ...extra,
    },
  });
  return { wrapper, text, date };
}

afterEach(() => {
  document.body.innerHTML = '';
});

const button = (w: ReturnType<typeof mount>, label: string) =>
  w.findAll('button').find((b) => b.text().includes(label))!;

describe('TranscriptForm', () => {
  it('счётчик и блокировка кнопки при превышении', async () => {
    const { wrapper } = mountForm('x'.repeat(120), { length: 120, overLimit: true });
    expect(wrapper.find('.form__counter').text()).toContain('120 / 100');
    expect(wrapper.find('.form__counter').classes()).toContain('form__counter--over');
    expect(button(wrapper, 'Получить резюме').attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('Сократите его');
  });

  it('отправка формы испускает submit', async () => {
    const { wrapper } = mountForm('текст', { length: 5 });
    await wrapper.find('form').trigger('submit');
    expect(wrapper.emitted('submit')).toHaveLength(1);
  });

  it('подсказка для пустого поля', () => {
    const { wrapper } = mountForm('', { emptyHint: true });
    expect(wrapper.text()).toContain('поле пустое');
    expect(wrapper.find('textarea').attributes('aria-invalid')).toBe('true');
  });

  it('пример в пустое поле вставляется сразу вместе с датой', async () => {
    const { wrapper, text, date } = mountForm('');
    await button(wrapper, 'Вставить пример').trigger('click');
    expect(text.value).toBe('Пример разговора');
    expect(date.value).toBe('2026-12-21');
  });

  it('при непустом поле спрашивает подтверждение', async () => {
    const { wrapper, text } = mountForm('мой текст');
    await button(wrapper, 'Вставить пример').trigger('click');
    await nextTick();
    expect(document.body.textContent).toContain('текущий текст пропадёт');
    expect(text.value).toBe('мой текст');
    const replace = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Заменить примером'),
    )!;
    replace.click();
    await nextTick();
    expect(text.value).toBe('Пример разговора');
  });

  it('«Оставить мой текст» ничего не меняет', async () => {
    const { wrapper, text } = mountForm('мой текст');
    await button(wrapper, 'Вставить пример').trigger('click');
    await nextTick();
    [...document.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Оставить мой текст'))!
      .click();
    await nextTick();
    expect(text.value).toBe('мой текст');
  });

  it('загрузка .vtt через выбор файла убирает таймкоды', async () => {
    const { wrapper, text } = mountForm('');
    const input = wrapper.find('input[type="file"]');
    const file = new File(['WEBVTT\n\n1\n00:00:01.000 --> 00:00:02.000\n<v Аня>Привет'], 'call.vtt');
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
    await input.trigger('change');
    await flushPromises();
    expect(text.value).toBe('Аня: Привет');
    expect(wrapper.text()).toContain('Загружен call.vtt, таймкоды убраны');
  });

  it('неподдерживаемый файл через перетаскивание даёт сообщение', async () => {
    const { wrapper, text } = mountForm('');
    const file = new File(['x'], 'meeting.docx');
    await wrapper.find('.form__field').trigger('drop', { dataTransfer: { files: [file], types: ['Files'] } });
    await flushPromises();
    expect(text.value).toBe('');
    expect(wrapper.text()).toContain('«meeting.docx» не подходит');
  });

  it('файл длиннее лимита загружается с предупреждением', async () => {
    const { wrapper } = mountForm('');
    const file = new File(['x'.repeat(150)], 'long.txt');
    await wrapper.find('.form__field').trigger('drop', { dataTransfer: { files: [file], types: ['Files'] } });
    await flushPromises();
    expect(wrapper.text()).toContain('длиннее 100 символов');
  });

  it('подсветка области при перетаскивании файла', async () => {
    const { wrapper } = mountForm('');
    await wrapper.find('.form__field').trigger('dragover', { dataTransfer: { types: ['Files'] } });
    expect(wrapper.find('.form__field').classes()).toContain('form__field--dragging');
    expect(wrapper.text()).toContain('Отпустите, чтобы загрузить');
  });
});
