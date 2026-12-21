import { describe, expect, it, vi } from 'vitest';
import { readConfig } from '../config.js';
import { MemoryCounterStore } from '../limits/counterStore.js';
import { createFakeProvider, FAKE_MARKERS } from '../llm/fake.js';
import { LlmError, type LlmProvider } from '../llm/types.js';
import { createSummarizeHandler, toResult } from '../summarize.js';
import { isTextSpan, SummarizeResult, type ModelOutput, type SpanRef } from '../../shared/schema.js';

const TASK_TEXT =
  'Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.';

function setup(overrides: Record<string, string> = {}, provider: LlmProvider = createFakeProvider()) {
  const config = readConfig({ LLM_PROVIDER: 'fake', ...overrides });
  const spy = vi.spyOn(provider, 'summarize');
  const handle = createSummarizeHandler({ config, provider, store: new MemoryCounterStore(), log: () => {} });
  return { handle, spy };
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request('http://localhost/api/summarize', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': '1.2.3.4', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

/** Текст, который проходит проверку «похоже на разговор». */
const VALID = 'Аня подготовит макет, Борис проверит форму.';

describe('POST /api/summarize', () => {
  it('пример из задания: у задач Ани и Бориса нет срока', async () => {
    const { handle } = setup();
    const res = await handle(post({ text: TASK_TEXT }));
    expect(res.status).toBe(200);
    const data = SummarizeResult.parse(await res.json());
    expect(data.headline).toBe('Первая версия в пятницу');
    expect(data.summary[0]?.text).toMatch(/пятницу/);
    expect(data.tasks.map((t) => [t.assignee, t.title, t.due])).toEqual([
      ['Аня', 'Подготовить макет', null],
      ['Борис', 'Проверить форму', null],
    ]);
    const [anya] = data.tasks;
    expect(anya && isTextSpan(anya.source) && TASK_TEXT.slice(anya.source.start, anya.source.end)).toBe(
      'Аня подготовит макет',
    );
    expect(anya?.dueSpan).toBeNull();
  });

  it('405 для GET', async () => {
    const { handle } = setup();
    const res = await handle(new Request('http://localhost/api/summarize'));
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('POST');
  });

  it('400 для не-JSON и неверной структуры, LLM не вызывается', async () => {
    const { handle, spy } = setup();
    expect((await handle(post('{oops'))).status).toBe(400);
    expect((await handle(post({ txt: 'x' }))).status).toBe(400);
    const res = await handle(post({ text: 'x', conversationDate: '21.12.2026' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('invalid_input');
    expect(spy).not.toHaveBeenCalled();
  });

  it('400 для пустого и пробельного текста', async () => {
    const { handle, spy } = setup();
    const res = await handle(post({ text: '  \n\t ' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('empty_text');
    expect(spy).not.toHaveBeenCalled();
  });

  it('413 для слишком длинного текста', async () => {
    const { handle, spy } = setup({ MAX_INPUT_CHARS: '10' });
    const res = await handle(post({ text: 'x'.repeat(11) }));
    expect(res.status).toBe(413);
    expect((await res.json()).error.message).toMatch(/максимум 10 символов/);
    expect(spy).not.toHaveBeenCalled();
  });

  it('429 с Retry-After при превышении частоты', async () => {
    const { handle, spy } = setup({ RATE_LIMIT_MAX: '2' });
    await handle(post({ text: TASK_TEXT }));
    await handle(post({ text: TASK_TEXT }));
    const res = await handle(post({ text: TASK_TEXT }));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(spy).toHaveBeenCalledTimes(2);
    // другой IP не ограничен
    expect((await handle(post({ text: TASK_TEXT }, { 'x-forwarded-for': '5.6.7.8' }))).status).toBe(200);
  });

  it('503 budget_exhausted при исчерпании суточного бюджета', async () => {
    const { handle, spy } = setup({ LLM_DAILY_REQUEST_LIMIT: '1' });
    expect((await handle(post({ text: TASK_TEXT }))).status).toBe(200);
    const res = await handle(post({ text: TASK_TEXT }, { 'x-forwarded-for': '9.9.9.9' }));
    expect(res.status).toBe(503);
    expect((await res.json()).error.code).toBe('budget_exhausted');
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it.each([
    [FAKE_MARKERS.badResponse, 502, 'llm_bad_response'],
    [FAKE_MARKERS.unavailable, 503, 'llm_unavailable'],
    [FAKE_MARKERS.timeout, 504, 'timeout'],
  ])('ошибка провайдера %s даёт %i без технических деталей', async (marker, status, code) => {
    const { handle } = setup();
    const res = await handle(post({ text: `${VALID} ${marker}` }));
    expect(res.status).toBe(status);
    const body = await res.json();
    expect(body.error.code).toBe(code);
    expect(body.error.message).not.toMatch(/fake|anthropic|stack/i);
  });

  it('оборванный ответ модели даёт 502 llm_truncated с понятным сообщением', async () => {
    const provider: LlmProvider = {
      name: 'spy',
      summarize: vi.fn().mockRejectedValue(new LlmError('llm_truncated', 'output truncated at max_tokens')),
    };
    const { handle } = setup({}, provider);
    const res = await handle(post({ text: TASK_TEXT }));
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.error.code).toBe('llm_truncated');
    expect(body.error.message).toContain('Разговор слишком большой');
    expect(body.error.message).not.toMatch(/max_tokens|anthropic/i);
  });

  it.each([
    ['ываа', 'too_short'],
    ['ываа ываа ываа ываа ываа ываа ываа', 'not_conversation'],
  ])('«%s» отклоняется с 422 %s без вызова LLM и без списания бюджета', async (text, code) => {
    const provider: LlmProvider = { name: 'spy', summarize: vi.fn() };
    const { handle } = setup({}, provider);
    const res = await handle(post({ text }));
    expect(res.status).toBe(422);
    expect((await res.json()).error.code).toBe(code);
    expect(provider.summarize).not.toHaveBeenCalled();
  });

  it('500 internal_error при неожиданной ошибке', async () => {
    const provider: LlmProvider = { name: 'broken', summarize: () => Promise.reject(new TypeError('boom')) };
    const { handle } = setup({}, provider);
    const res = await handle(post({ text: VALID }));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toMatch(/boom/);
  });
});

describe('toResult', () => {
  const text =
    'Аня: Кирилл, подготовь, пожалуйста, отчёт до среды.\nКирилл: Хорошо.\nАня: И ещё кто-нибудь посмотрит логи.';
  const output: ModelOutput = {
    headline: 'Заголовок',
    summary: [{ text: ' Обсудили отчёт. ', sourceQuote: 'подготовь, пожалуйста, отчёт' }],
    tasks: [
      {
        title: 'Подготовить отчёт',
        assignee: 'Кирилл',
        assigneeQuote: 'Кирилл',
        due: 'до среды',
        dueQuote: 'до среды',
        dueResolution: { kind: 'weekday', weekday: 3, week: 'this_or_next' },
        sourceQuote: 'Кирилл, подготовь, пожалуйста, отчёт до среды',
      },
      {
        title: 'Посмотреть логи',
        assignee: null,
        assigneeQuote: null,
        due: null,
        dueQuote: null,
        dueResolution: { kind: 'none' },
        sourceQuote: 'кто-то глянет логи',
      },
    ],
  };

  it('считает позиции трёх фрагментов и календарную дату', () => {
    const r = toResult(text, '2026-12-21', output);
    const [report, logs] = r.tasks;
    const at = (ref: unknown) =>
      ref && isTextSpan(ref as never)
        ? text.slice((ref as { start: number }).start, (ref as { end: number }).end)
        : ref;
    expect(r.summary[0]?.text).toBe('Обсудили отчёт.');
    expect(at(report?.assigneeSpan)).toBe('Кирилл');
    expect((report?.assigneeSpan as { start: number }).start).toBe(5); // Кирилл в поручении, не в реплике «Кирилл: Хорошо»
    expect(at(report?.dueSpan)).toBe('до среды');
    expect(report?.dueDate).toBe('2026-12-23');
    expect(logs?.source).toEqual({ notFound: true });
    expect(logs?.assigneeSpan).toBeNull();
    expect(logs?.dueDate).toBeNull();
  });

  it('без даты разговора не считает дату', () => {
    expect(toResult(text, null, output).tasks[0]?.dueDate).toBeNull();
  });
  it('предел ожидания берётся у провайдера, если он задан (agent-bridge)', async () => {
    const slow: LlmProvider = {
      name: 'slow',
      timeoutMs: 20,
      summarize: (_input, signal) =>
        new Promise((_resolve, reject) => signal?.addEventListener('abort', () => reject(signal.reason))),
    };
    const { handle } = setup({}, slow);
    const res = await handle(post({ text: TASK_TEXT }));
    expect(res.status).toBe(504);
  });
  it('исполнитель и срок сужаются до имени и формулировки, если модель процитировала целую фразу', () => {
    const text = 'Аня: Борис, проверишь форму на мобильных и поправишь вёрстку до среды? Борис: Да.';
    const res = toResult(text, '2026-12-21', {
      headline: 'Заголовок',
      summary: [],
      tasks: [
        {
          title: 'Проверить форму',
          assignee: 'Борис',
          assigneeQuote: 'Борис, проверишь форму на мобильных',
          due: 'до среды',
          dueQuote: 'поправишь вёрстку до среды',
          dueResolution: { kind: 'weekday', weekday: 3, week: 'this_or_next' },
          sourceQuote: 'Борис, проверишь форму на мобильных и поправишь вёрстку до среды',
        },
      ],
    });
    const task = res.tasks[0]!;
    const slice = (r: SpanRef) => (r && isTextSpan(r) ? text.slice(r.start, r.end) : r);
    expect(slice(task.assigneeSpan)).toBe('Борис');
    expect(slice(task.dueSpan)).toBe('до среды');
    expect(task.dueDate).toBe('2026-12-23');
  });
  it('заголовок: без точки в конце и не длиннее 80 символов', () => {
    const base = { summary: [], tasks: [] };
    expect(toResult('x', null, { ...base, headline: '  Релиз в пятницу. ' }).headline).toBe(
      'Релиз в пятницу',
    );
    expect(toResult('x', null, { ...base, headline: 'а'.repeat(120) }).headline).toHaveLength(80);
  });
});
