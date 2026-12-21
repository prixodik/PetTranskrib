// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';

import ErrorDialog from '../ErrorDialog.vue';

async function mountDialog(code: 'llm_truncated' | 'llm_unavailable' | 'rate_limited', retryWaitSec = 0) {
  const w = mount(ErrorDialog, {
    attachTo: document.body,
    props: { error: { code, message: 'Сообщение' }, retryWaitSec },
  });
  await flushPromises();
  return w;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('ErrorDialog', () => {
  it('оборванный ответ: другой заголовок и нет кнопки «Повторить»', async () => {
    await mountDialog('llm_truncated');
    expect(document.body.textContent).toContain('Разговор слишком большой');
    expect(document.body.textContent).not.toContain('Повторить');
    expect(document.body.textContent).toContain('Вернуться к тексту');
  });

  it('обычная ошибка: «Повторить» доступна без отсчёта', async () => {
    await mountDialog('llm_unavailable');
    expect(document.body.textContent).toContain('Повторить');
    expect(document.body.textContent).not.toContain('Повторить через');
  });

  it('rate limit: показывается отсчёт', async () => {
    await mountDialog('rate_limited', 7);
    expect(document.body.textContent).toContain('Повторить через 7 с');
  });
});
