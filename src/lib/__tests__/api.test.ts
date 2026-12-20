import { describe, expect, it } from 'vitest';

import { postSummarize, SummarizeError } from '../api';

const ok = { headline: 'Заголовок', summary: [{ text: 'Резюме', source: null }], tasks: [] };

function fakeFetch(status: number, body: unknown, headers: Record<string, string> = {}): typeof fetch {
  return async () => new Response(JSON.stringify(body), { status, headers });
}

async function catchError(p: Promise<unknown>): Promise<SummarizeError> {
  try {
    await p;
  } catch (e) {
    return e as SummarizeError;
  }
  throw new Error('ожидалась ошибка');
}

describe('postSummarize', () => {
  it('возвращает разобранный результат', async () => {
    await expect(postSummarize({ text: 'x' }, { fetchImpl: fakeFetch(200, ok) })).resolves.toEqual(ok);
  });

  it('ответ 200 с чужой формой считается плохим ответом', async () => {
    const e = await catchError(postSummarize({ text: 'x' }, { fetchImpl: fakeFetch(200, { foo: 1 }) }));
    expect(e.code).toBe('llm_bad_response');
  });

  it('rate limit: код, точное время из Retry-After', async () => {
    const f = fakeFetch(429, { error: { code: 'rate_limited', message: 'm' } }, { 'retry-after': '12' });
    const e = await catchError(postSummarize({ text: 'x' }, { fetchImpl: f }));
    expect(e.code).toBe('rate_limited');
    expect(e.retryAfterSec).toBe(12);
    expect(e.message).toContain('12 с');
  });

  it('серверная ошибка передаёт понятный текст сервера', async () => {
    const f = fakeFetch(503, { error: { code: 'llm_unavailable', message: 'Сервис недоступен' } });
    const e = await catchError(postSummarize({ text: 'x' }, { fetchImpl: f }));
    expect(e).toMatchObject({ code: 'llm_unavailable', message: 'Сервис недоступен' });
  });

  it('ответ не в формате ошибки API (например, HTML прокси)', async () => {
    const f: typeof fetch = async () => new Response('<html>', { status: 502 });
    expect((await catchError(postSummarize({ text: 'x' }, { fetchImpl: f }))).code).toBe('internal_error');
  });

  it('сеть недоступна', async () => {
    const f: typeof fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    expect((await catchError(postSummarize({ text: 'x' }, { fetchImpl: f }))).code).toBe('network');
  });

  it('клиентский таймаут', async () => {
    const f: typeof fetch = (_u, init) =>
      new Promise((_r, reject) => init?.signal?.addEventListener('abort', () => reject(init.signal?.reason)));
    expect((await catchError(postSummarize({ text: 'x' }, { fetchImpl: f, timeoutMs: 10 }))).code).toBe(
      'client_timeout',
    );
  });
});
