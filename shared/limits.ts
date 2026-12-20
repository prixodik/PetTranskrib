/** Значения по умолчанию; на сервере переопределяются переменными окружения (server/config.ts). */
export const DEFAULT_MAX_INPUT_CHARS = 30_000;
export const DEFAULT_RATE_LIMIT_MAX = 5;
export const DEFAULT_RATE_LIMIT_WINDOW_SEC = 60;
export const DEFAULT_LLM_DAILY_REQUEST_LIMIT = 50;
/** Потолок длины ответа модели в токенах. */
export const LLM_MAX_OUTPUT_TOKENS = 2000;

/** Разрешённые модели. Opus запрещён решением владельца проекта. */
export const ALLOWED_MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5'] as const;
export type AllowedModel = (typeof ALLOWED_MODELS)[number];
export const DEFAULT_MODEL: AllowedModel = 'claude-haiku-5-5';
