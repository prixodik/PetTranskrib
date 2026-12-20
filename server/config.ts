import {
  ALLOWED_MODELS,
  DEFAULT_LLM_DAILY_REQUEST_LIMIT,
  DEFAULT_MAX_INPUT_CHARS,
  DEFAULT_MODEL,
  DEFAULT_RATE_LIMIT_MAX,
  DEFAULT_RATE_LIMIT_WINDOW_SEC,
  type AllowedModel,
} from '../shared/limits.js';

export type LlmProviderName = 'anthropic' | 'agent-bridge' | 'fake';

export interface ServerConfig {
  provider: LlmProviderName;
  model: AllowedModel;
  maxInputChars: number;
  rateLimitMax: number;
  rateLimitWindowSec: number;
  dailyRequestLimit: number;
  isProduction: boolean;
}

export class ConfigError extends Error {
  override name = 'ConfigError';
}

type Env = Record<string, string | undefined>;

/** Читает конфигурацию из переменных окружения. Ошибки настройки бросает как ConfigError. */
export function readConfig(env: Env = process.env): ServerConfig {
  const isProduction = env.VERCEL_ENV === 'production';
  // Любое окружение Vercel (production, preview, development) — не локальная машина: файлового моста там нет.
  const onVercel = Boolean(env.VERCEL) || env.VERCEL_ENV !== undefined;
  const provider = parseProvider(env.LLM_PROVIDER, onVercel);
  if (provider === 'agent-bridge' && onVercel) {
    throw new ConfigError('LLM_PROVIDER=agent-bridge запрещён на Vercel');
  }
  // Без ключа запрос не должен доходить до списания суточного бюджета.
  if (provider === 'anthropic' && !env.ANTHROPIC_API_KEY?.trim() && !env.ANTHROPIC_AUTH_TOKEN?.trim()) {
    throw new ConfigError('Для LLM_PROVIDER=anthropic не задан ANTHROPIC_API_KEY');
  }
  return {
    provider,
    model: parseModel(env.ANTHROPIC_MODEL),
    maxInputChars: positiveInt(env.MAX_INPUT_CHARS, DEFAULT_MAX_INPUT_CHARS, 'MAX_INPUT_CHARS'),
    rateLimitMax: positiveInt(env.RATE_LIMIT_MAX, DEFAULT_RATE_LIMIT_MAX, 'RATE_LIMIT_MAX'),
    rateLimitWindowSec: positiveInt(
      env.RATE_LIMIT_WINDOW_SEC,
      DEFAULT_RATE_LIMIT_WINDOW_SEC,
      'RATE_LIMIT_WINDOW_SEC',
    ),
    dailyRequestLimit: positiveInt(
      env.LLM_DAILY_REQUEST_LIMIT,
      DEFAULT_LLM_DAILY_REQUEST_LIMIT,
      'LLM_DAILY_REQUEST_LIMIT',
    ),
    isProduction,
  };
}

function parseProvider(value: string | undefined, onVercel: boolean): LlmProviderName {
  const v = value?.trim();
  if (!v) return onVercel ? 'anthropic' : 'agent-bridge';
  if (v === 'anthropic' || v === 'agent-bridge' || v === 'fake') return v;
  throw new ConfigError(`Неизвестный LLM_PROVIDER: ${v}`);
}

function parseModel(value: string | undefined): AllowedModel {
  const v = value?.trim();
  if (!v) return DEFAULT_MODEL;
  if (/opus/i.test(v)) throw new ConfigError(`Модели Opus запрещены: ${v}`);
  if ((ALLOWED_MODELS as readonly string[]).includes(v)) return v as AllowedModel;
  throw new ConfigError(`Модель не из списка разрешённых (${ALLOWED_MODELS.join(', ')}): ${v}`);
}

function positiveInt(value: string | undefined, fallback: number, name: string): number {
  const v = value?.trim();
  if (!v) return fallback;
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new ConfigError(`${name} должен быть целым положительным числом`);
  return n;
}
