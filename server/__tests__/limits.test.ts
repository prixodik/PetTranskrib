import { describe, expect, it } from 'vitest';
import { MemoryCounterStore } from '../limits/counterStore.js';
import { checkDailyBudget, checkRateLimit, clientIp } from '../limits/rateLimit.js';

describe('rate limit', () => {
  it('пропускает max запросов и блокирует следующий с Retry-After', () => {
    const store = new MemoryCounterStore();
    const t0 = 1_000_000;
    for (let i = 0; i < 5; i++)
      expect(checkRateLimit(store, '1.1.1.1', 5, 60, t0 + i * 1000).allowed).toBe(true);
    const blocked = checkRateLimit(store, '1.1.1.1', 5, 60, t0 + 10_000);
    expect(blocked).toEqual({ allowed: false, retryAfterSec: 50 });
  });
  it('окно скользит и разные IP независимы', () => {
    const store = new MemoryCounterStore();
    const t0 = 0;
    for (let i = 0; i < 5; i++) checkRateLimit(store, 'a', 5, 60, t0);
    expect(checkRateLimit(store, 'b', 5, 60, t0).allowed).toBe(true);
    expect(checkRateLimit(store, 'a', 5, 60, t0 + 59_999).allowed).toBe(false);
    expect(checkRateLimit(store, 'a', 5, 60, t0 + 60_000).allowed).toBe(true);
  });
});

describe('daily budget', () => {
  it('считает обращения за сутки UTC и сбрасывается в полночь', () => {
    const store = new MemoryCounterStore();
    const day = Date.parse('2026-12-21T10:00:00Z');
    expect(checkDailyBudget(store, 2, day).allowed).toBe(true);
    expect(checkDailyBudget(store, 2, day + 1000).allowed).toBe(true);
    const blocked = checkDailyBudget(store, 2, day + 2000);
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) expect(blocked.retryAfterSec).toBe(14 * 3600 - 2);
    expect(checkDailyBudget(store, 2, Date.parse('2026-12-22T00:00:01Z')).allowed).toBe(true);
  });
});

describe('clientIp и хранилище', () => {
  it('берёт первый адрес из x-forwarded-for', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '9.9.9.9, 10.0.0.1' }))).toBe('9.9.9.9');
    expect(clientIp(new Headers({ 'x-real-ip': '8.8.8.8' }))).toBe('8.8.8.8');
    expect(clientIp(new Headers())).toBe('unknown');
  });
  it('ограничивает число ключей', () => {
    const store = new MemoryCounterStore(2);
    store.add('a', 1);
    store.add('b', 1);
    store.add('c', 1);
    expect(store.recent('a', 0)).toEqual([]);
    expect(store.recent('c', 0)).toEqual([1]);
  });
});
