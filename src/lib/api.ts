import { ERROR_MESSAGES, rateLimitedMessage } from '../../shared/messages';
import { ApiError, SummarizeResult, type ErrorCode, type SummarizeRequest } from '../../shared/schema';

/**
 * Клиентский таймаут чуть больше серверного (maxDuration 60 с).
 * В разработке на запрос отвечает подагент через agent-bridge (до 150 с), поэтому ждём дольше.
 */
export const CLIENT_TIMEOUT_MS = import.meta.env.DEV ? 180_000 : 65_000;

export type ClientErrorCode = ErrorCode | 'network' | 'client_timeout';

export class SummarizeError extends Error {
  constructor(
    readonly code: ClientErrorCode,
    message: string,
    readonly retryAfterSec: number | null = null,
  ) {
    super(message);
  }
}

const CLIENT_MESSAGES = {
  network: 'Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.',
  client_timeout: 'Сервер не ответил вовремя. Попробуйте ещё раз через несколько секунд.',
} as const;

export function messageFor(code: ClientErrorCode, retryAfterSec: number | null): string {
  if (code === 'rate_limited' && retryAfterSec) return rateLimitedMessage(retryAfterSec);
  if (code === 'network' || code === 'client_timeout') return CLIENT_MESSAGES[code];
  return ERROR_MESSAGES[code];
}

export async function postSummarize(
  body: SummarizeRequest,
  { fetchImpl = fetch, timeoutMs = CLIENT_TIMEOUT_MS }: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<SummarizeResult> {
  let response: Response;
  try {
    response = await fetchImpl('/api/summarize', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const code = err instanceof DOMException && err.name === 'TimeoutError' ? 'client_timeout' : 'network';
    throw new SummarizeError(code, messageFor(code, null));
  }

  const payload: unknown = await response.json().catch(() => null);
  if (response.ok) {
    const parsed = SummarizeResult.safeParse(payload);
    if (parsed.success) return parsed.data;
    throw new SummarizeError('llm_bad_response', messageFor('llm_bad_response', null));
  }

  const apiError = ApiError.safeParse(payload);
  if (!apiError.success) throw new SummarizeError('internal_error', messageFor('internal_error', null));
  const { code, message, retryAfterSec } = apiError.data.error;
  const retry = retryAfterSec ?? (Number(response.headers.get('retry-after')) || null);
  // Сервер уже отдаёт понятный текст; для rate limit подставляем точное время.
  throw new SummarizeError(code, code === 'rate_limited' ? messageFor(code, retry) : message, retry);
}
