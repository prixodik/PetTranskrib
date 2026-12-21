import { checkTranscript } from '../shared/transcriptCheck.js';
import { ERROR_MESSAGES, rateLimitedMessage, tooLongMessage } from '../shared/messages.js';
import { resolveDueDate } from '../shared/dueDate.js';
import {
  isTextSpan,
  SummarizeRequest,
  type ApiError,
  type ErrorCode,
  type ModelOutput,
  type SpanRef,
  type SummarizeResult,
  type TextSpan,
} from '../shared/schema.js';
import type { ServerConfig } from './config.js';
import type { CounterStore } from './limits/counterStore.js';
import { checkDailyBudget, checkRateLimit, clientIp } from './limits/rateLimit.js';
import { LlmError, type LlmProvider } from './llm/types.js';
import { locateQuote, normalize, type Normalized } from './quotes.js';

export interface HandlerDeps {
  config: ServerConfig;
  provider: LlmProvider;
  store: CounterStore;
  now?: () => number;
  /** Лог сервера. Текст разговора в лог не пишется. */
  log?: (event: string, data: Record<string, unknown>) => void;
  /** Сколько ждать провайдера, мс (Vercel maxDuration = 60 с). */
  providerTimeoutMs?: number;
}

const STATUS: Record<ErrorCode, number> = {
  invalid_input: 400,
  empty_text: 400,
  too_long: 413,
  too_short: 422,
  not_conversation: 422,
  method_not_allowed: 405,
  rate_limited: 429,
  budget_exhausted: 503,
  llm_bad_response: 502,
  llm_truncated: 502,
  llm_refused: 422,
  llm_unavailable: 503,
  timeout: 504,
  config_error: 500,
  internal_error: 500,
};

export function errorResponse(
  code: ErrorCode,
  message = ERROR_MESSAGES[code],
  retryAfterSec?: number,
): Response {
  const body: ApiError = { error: { code, message, ...(retryAfterSec ? { retryAfterSec } : {}) } };
  const headers: Record<string, string> = { 'cache-control': 'no-store' };
  if (retryAfterSec) headers['retry-after'] = String(retryAfterSec);
  if (code === 'method_not_allowed') headers.allow = 'POST';
  return Response.json(body, { status: STATUS[code], headers });
}

export function createSummarizeHandler(deps: HandlerDeps) {
  const now = deps.now ?? Date.now;
  const log = deps.log ?? ((event, data) => console.error(`[summarize] ${event}`, data));
  const { config } = deps;

  return async function handle(request: Request): Promise<Response> {
    if (request.method !== 'POST') return errorResponse('method_not_allowed');

    // 1. Тело запроса: ограничиваем размер до разбора JSON.
    const maxBodyBytes = config.maxInputChars * 4 + 4096;
    const declared = Number(request.headers.get('content-length') ?? 0);
    if (declared > maxBodyBytes) return errorResponse('too_long', tooLongMessage(config.maxInputChars));
    let raw: string;
    try {
      raw = await request.text();
    } catch {
      return errorResponse('invalid_input');
    }
    if (raw.length > maxBodyBytes) return errorResponse('too_long', tooLongMessage(config.maxInputChars));

    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return errorResponse('invalid_input');
    }
    const parsed = SummarizeRequest.safeParse(json);
    if (!parsed.success) return errorResponse('invalid_input');
    const { text } = parsed.data;
    const conversationDate = parsed.data.conversationDate ?? null;

    // 2. Содержимое.
    if (text.trim().length === 0) return errorResponse('empty_text');
    if (text.length > config.maxInputChars)
      return errorResponse('too_long', tooLongMessage(config.maxInputChars));
    // Мусорный ввод отсекается до лимитов и бюджета: LLM не вызывается (решение 18).
    const issue = checkTranscript(text);
    if (issue) return errorResponse(issue);

    // 3. Лимиты. Бюджет списывается только для запросов, которые дойдут до LLM.
    const t = now();
    const rate = checkRateLimit(
      deps.store,
      clientIp(request.headers),
      config.rateLimitMax,
      config.rateLimitWindowSec,
      t,
    );
    if (!rate.allowed)
      return errorResponse('rate_limited', rateLimitedMessage(rate.retryAfterSec), rate.retryAfterSec);
    const budget = checkDailyBudget(deps.store, config.dailyRequestLimit, t);
    if (!budget.allowed) {
      log('budget_exhausted', { limit: config.dailyRequestLimit });
      return errorResponse('budget_exhausted', undefined, budget.retryAfterSec);
    }

    // 4. Модель.
    let output: ModelOutput;
    const started = now();
    const signal = AbortSignal.timeout(deps.providerTimeoutMs ?? deps.provider.timeoutMs ?? 55_000);
    try {
      output = await deps.provider.summarize({ text, conversationDate }, signal);
    } catch (error) {
      // Провайдер мог отклонить промис самой причиной отмены, а не LlmError: это тоже таймаут.
      if (!(error instanceof LlmError) && signal.aborted) {
        log('llm_error', { provider: deps.provider.name, code: 'timeout' });
        return errorResponse('timeout');
      }
      if (error instanceof LlmError) {
        log('llm_error', { provider: deps.provider.name, code: error.code, detail: error.detail });
        return errorResponse(error.code);
      }
      log('internal_error', { provider: deps.provider.name, error: String(error) });
      return errorResponse('internal_error');
    }
    log('ok', {
      provider: deps.provider.name,
      ms: now() - started,
      tasks: output.tasks.length,
      chars: text.length,
    });

    return Response.json(toResult(text, conversationDate, output), {
      headers: { 'cache-control': 'no-store' },
    });
  };
}

/**
 * Фрагмент исполнителя или срока. Модель иногда цитирует целую фразу («Борис, проверишь форму…»),
 * а подсветить нужно только имя или формулировку срока: если она есть внутри цитаты, сужаем до неё.
 */
function locateRole(
  text: string,
  quote: string | null,
  value: string,
  near: TextSpan | undefined,
  norm: Normalized,
): SpanRef {
  const wide = locateQuote(text, quote ?? value, { near }, norm);
  if (!isTextSpan(wide)) return quote ? locateRole(text, null, value, near, norm) : wide;
  const narrow = locateQuote(text, value, { near: wide }, norm);
  return isTextSpan(narrow) && narrow.start >= wide.start && narrow.end <= wide.end ? narrow : wide;
}

/** Привязывает цитаты модели к позициям в тексте и считает календарные даты. */
export function toResult(
  text: string,
  conversationDate: string | null,
  output: ModelOutput,
): SummarizeResult {
  const norm = normalize(text);
  return {
    headline: output.headline
      .trim()
      .replace(/[.。]+$/, '')
      .slice(0, 80),
    summary: output.summary
      .filter((p) => p.text.trim())
      .slice(0, 5)
      .map((p) => ({ text: p.text.trim(), source: locateQuote(text, p.sourceQuote, {}, norm) })),
    tasks: output.tasks
      .filter((task) => task.title.trim())
      .map((task) => {
        const source = locateQuote(text, task.sourceQuote, {}, norm);
        const near = source && isTextSpan(source) ? source : undefined;
        const assignee = task.assignee?.trim() || null;
        const due = task.due?.trim() || null;
        return {
          title: task.title.trim(),
          assignee,
          due,
          dueDate: due ? resolveDueDate(task.dueResolution, conversationDate) : null,
          source,
          assigneeSpan: assignee ? locateRole(text, task.assigneeQuote, assignee, near, norm) : null,
          dueSpan: due ? locateRole(text, task.dueQuote, due, near, norm) : null,
        };
      }),
  };
}
