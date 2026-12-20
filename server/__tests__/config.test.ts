import { describe, expect, it } from 'vitest';
import { ConfigError, readConfig } from '../config.js';

describe('readConfig', () => {
  it('значения по умолчанию', () => {
    const c = readConfig({});
    expect(c).toMatchObject({
      provider: 'agent-bridge',
      model: 'claude-haiku-5-5',
      maxInputChars: 30000,
      rateLimitMax: 5,
      rateLimitWindowSec: 60,
      dailyRequestLimit: 50,
      isProduction: false,
    });
  });
  it('в продакшене по умолчанию anthropic, а agent-bridge запрещён', () => {
    expect(readConfig({ VERCEL_ENV: 'production' }).provider).toBe('anthropic');
    expect(() => readConfig({ VERCEL_ENV: 'production', LLM_PROVIDER: 'agent-bridge' })).toThrow(ConfigError);
  });
  it('разбирает переопределения', () => {
    const c = readConfig({
      LLM_PROVIDER: 'fake',
      ANTHROPIC_MODEL: 'claude-sonnet-5-5',
      MAX_INPUT_CHARS: '100',
    });
    expect(c).toMatchObject({ provider: 'fake', model: 'claude-sonnet-5-5', maxInputChars: 100 });
  });
  it('запрещает Opus и неизвестные модели', () => {
    expect(() => readConfig({ ANTHROPIC_MODEL: 'claude-opus-5-5' })).toThrow(/Opus/);
    expect(() => readConfig({ ANTHROPIC_MODEL: 'gpt-x' })).toThrow(ConfigError);
  });
  it('отклоняет некорректные числа и провайдеров', () => {
    expect(() => readConfig({ RATE_LIMIT_MAX: '0' })).toThrow(ConfigError);
    expect(() => readConfig({ RATE_LIMIT_MAX: 'abc' })).toThrow(ConfigError);
    expect(() => readConfig({ LLM_PROVIDER: 'openai' })).toThrow(ConfigError);
  });
});
