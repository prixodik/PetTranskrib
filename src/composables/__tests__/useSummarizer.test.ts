import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';

import type { SummarizeRequest, SummarizeResult } from '../../../shared/schema';
import { SummarizeError } from '../../lib/api';
import { useSummarizer } from '../useSummarizer';

const RESULT: SummarizeResult = {
  headline: 'Заголовок',
  summary: [{ text: 'Резюме', source: null }],
  tasks: [],
};

function setup(request: (b: SummarizeRequest) => Promise<SummarizeResult>, maxChars = 100) {
  const scope = effectScope();
  const s = scope.run(() => useSummarizer({ request, maxChars }))!;
  return { s, scope };
}

const VALID = 'Аня подготовит макет, Борис проверит форму.';

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('useSummarizer', () => {
  it('начинается с первого экрана; «Попробовать» открывает форму, логотип возвращает', () => {
    const { s } = setup(vi.fn());
    expect(s.screen.value).toBe('intro');
    s.start();
    expect(s.screen.value).toBe('form');
    s.setText('текст');
    s.goIntro();
    expect(s.screen.value).toBe('intro');
    expect(s.text.value).toBe('текст');
  });

  beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }));
  afterEach(() => vi.useRealTimers());

  it('пустое поле и пробелы: подсказка, запрос не уходит', () => {
    const request = vi.fn();
    const { s } = setup(request);
    s.setText('   \n ');
    expect(s.submit()).toBe(false);
    expect(s.emptyHint.value).toBe(true);
    expect(request).not.toHaveBeenCalled();
    s.setText('текст');
    expect(s.emptyHint.value).toBe(false);
  });

  it('мусорный ввод: подсказка вместо отправки, сброс при правке', () => {
    const request = vi.fn();
    const { s } = setup(request);
    s.setText('ываа');
    expect(s.submit()).toBe(false);
    expect(s.inputIssue.value).toBe('too_short');
    s.setText('ываа ываа ываа ываа ываа ываа');
    return Promise.resolve().then(() => {
      expect(s.inputIssue.value).toBeNull();
      expect(s.submit()).toBe(false);
      expect(s.inputIssue.value).toBe('not_conversation');
      expect(request).not.toHaveBeenCalled();
    });
  });

  it('превышение лимита блокирует отправку', () => {
    const request = vi.fn();
    const { s } = setup(request, 5);
    s.setText('123456');
    expect(s.overLimit.value).toBe(true);
    expect(s.submit()).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });

  it('form → loading → result, отправленный снимок с датой', async () => {
    let resolve!: (r: SummarizeResult) => void;
    const request = vi.fn(() => new Promise<SummarizeResult>((r) => (resolve = r)));
    const { s } = setup(request);
    s.setText(VALID);
    s.conversationDate.value = '2026-12-21';
    expect(s.submit()).toBe(true);
    expect(s.screen.value).toBe('loading');
    expect(s.submit()).toBe(false); // повторное нажатие во время обработки игнорируется
    resolve(RESULT);
    await flush();
    expect(s.screen.value).toBe('result');
    expect(s.sent.value).toEqual({ text: VALID, conversationDate: '2026-12-21' });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('без даты разговора отправляется null', async () => {
    const request = vi.fn(async () => RESULT);
    const { s } = setup(request);
    s.setText(VALID);
    s.submit();
    expect(request).toHaveBeenCalledWith({ text: VALID, conversationDate: null });
  });

  it('ошибка: возврат к форме, текст сохранён, повтор работает', async () => {
    const request = vi
      .fn<(b: SummarizeRequest) => Promise<SummarizeResult>>()
      .mockRejectedValueOnce(new SummarizeError('llm_unavailable', 'Недоступно'))
      .mockResolvedValueOnce(RESULT);
    const { s } = setup(request);
    s.setText(VALID);
    s.submit();
    await flush();
    expect(s.screen.value).toBe('form');
    expect(s.error.value).toEqual({ code: 'llm_unavailable', message: 'Недоступно' });
    expect(s.text.value).toBe(VALID);
    s.retry();
    await flush();
    expect(s.error.value).toBeNull();
    expect(s.screen.value).toBe('result');
  });

  it('rate limit: повтор недоступен, пока идёт обратный отсчёт', async () => {
    const request = vi.fn().mockRejectedValueOnce(new SummarizeError('rate_limited', 'Подождите', 3));
    const { s } = setup(request);
    s.setText(VALID);
    s.submit();
    await flush();
    expect(s.retryWaitSec.value).toBe(3);
    expect(s.retry()).toBe(false);
    vi.advanceTimersByTime(3000);
    expect(s.retryWaitSec.value).toBe(0);
  });

  it('суточный лимит: отсчёт не запускается, повтор не блокируется', async () => {
    const request = vi
      .fn()
      .mockRejectedValueOnce(new SummarizeError('budget_exhausted', 'Лимит исчерпан', 43210));
    const { s } = setup(request);
    s.setText(VALID);
    s.submit();
    await flush();
    expect(s.error.value?.code).toBe('budget_exhausted');
    expect(s.retryWaitSec.value).toBe(0);
  });

  it('неизвестное исключение превращается в общую ошибку', async () => {
    const { s } = setup(vi.fn().mockRejectedValue(new Error('boom')));
    s.setText(VALID);
    s.submit();
    await flush();
    expect(s.error.value?.code).toBe('internal_error');
  });

  it('«Изменить текст» сохраняет поле, «Новый разговор» очищает всё', async () => {
    const { s } = setup(vi.fn(async () => RESULT));
    s.setText(VALID);
    s.conversationDate.value = '2026-12-21';
    s.submit();
    await flush();
    s.editText();
    expect(s.screen.value).toBe('form');
    expect(s.text.value).toBe(VALID);
    s.newConversation();
    expect([s.text.value, s.conversationDate.value, s.result.value, s.sent.value]).toEqual([
      '',
      '',
      null,
      null,
    ]);
  });
});
