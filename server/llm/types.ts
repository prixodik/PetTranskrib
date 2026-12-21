import type { ModelOutput } from '../../shared/schema.js';

export interface SummarizeInput {
  text: string;
  /** ГГГГ-ММ-ДД или null. Модели передаётся только как контекст, даты считает код. */
  conversationDate: string | null;
}

/** Граница «наш сервер ↔ языковая модель». Обработчик знает только этот интерфейс. */
export interface LlmProvider {
  readonly name: string;
  /** Свой предел ожидания (agent-bridge ждёт подагента дольше, чем API). */
  readonly timeoutMs?: number;
  summarize(input: SummarizeInput, signal?: AbortSignal): Promise<ModelOutput>;
}

export type LlmErrorCode =
  'timeout' | 'llm_unavailable' | 'llm_bad_response' | 'llm_truncated' | 'llm_refused' | 'config_error';

/** Типизированная ошибка провайдера. `detail` пишется только в лог сервера, клиенту не уходит. */
export class LlmError extends Error {
  override name = 'LlmError';
  constructor(
    readonly code: LlmErrorCode,
    readonly detail: string,
    options?: { cause?: unknown },
  ) {
    super(`${code}: ${detail}`, options);
  }
}
