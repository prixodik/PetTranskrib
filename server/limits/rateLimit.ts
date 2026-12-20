import type { CounterStore } from './counterStore.js';

export type LimitDecision = { allowed: true } | { allowed: false; retryAfterSec: number };

/** Скользящее окно: не больше `max` запросов с одного IP за `windowSec` секунд. */
export function checkRateLimit(
  store: CounterStore,
  ip: string,
  max: number,
  windowSec: number,
  nowMs: number,
): LimitDecision {
  const key = `rl:${ip}`;
  const windowMs = windowSec * 1000;
  // Событие ровно `windowSec` секунд назад уже вне окна.
  const recent = store.recent(key, nowMs - windowMs + 1);
  if (recent.length >= max) {
    const oldest = Math.min(...recent);
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000)) };
  }
  store.add(key, nowMs);
  return { allowed: true };
}

/** Суточный бюджет обращений к LLM на всё приложение (сутки по UTC). */
export function checkDailyBudget(store: CounterStore, limit: number, nowMs: number): LimitDecision {
  const day = new Date(nowMs).toISOString().slice(0, 10);
  const key = `budget:${day}`;
  const dayStart = Date.parse(`${day}T00:00:00Z`);
  const used = store.recent(key, dayStart).length;
  if (used >= limit) {
    const nextDay = dayStart + 86_400_000;
    return { allowed: false, retryAfterSec: Math.ceil((nextDay - nowMs) / 1000) };
  }
  store.add(key, nowMs);
  return { allowed: true };
}

/** IP клиента. На Vercel первый адрес в x-forwarded-for выставляет платформа. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  const first = forwarded?.split(',')[0]?.trim();
  return first || headers.get('x-real-ip') || 'unknown';
}
