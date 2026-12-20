// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

import LoadingScreen from '../LoadingScreen.vue';

afterEach(() => {
  vi.useRealTimers();
});

describe('LoadingScreen', () => {
  it('этапы отмечаются по очереди, полоса растёт, но не доходит до конца', async () => {
    vi.useFakeTimers();
    const w = mount(LoadingScreen, { props: { text: 'Аня: Привет.\nБорис: Привет.' } });
    const active = () => w.find('.loading__step--active').text();
    expect(active()).toContain('Читаю разговор');
    vi.advanceTimersByTime(5000);
    await nextTick();
    expect(active()).toContain('Нахожу, кому что поручили');
    expect(w.findAll('.loading__step--done')).toHaveLength(1);
    vi.advanceTimersByTime(600_000);
    await nextTick();
    expect(active()).toContain('Сверяю цитаты с текстом');
    expect(Number(w.find('[role="progressbar"]').attributes('aria-valuenow'))).toBeLessThanOrEqual(90);
    expect(w.text()).toContain('Обрабатываю разговор');
  });
});
