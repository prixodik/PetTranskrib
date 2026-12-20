/**
 * Хранилище счётчиков. Сейчас в памяти экземпляра функции (решение владельца проекта):
 * у каждого экземпляра Vercel Functions свой счётчик, и он сбрасывается при перезапуске.
 * Ограничение описано в README. Интерфейс позволяет заменить хранилище на общее (например, Redis).
 */
export interface CounterStore {
  /** Метки времени (мс) событий по ключу, не старше `sinceMs`. */
  recent(key: string, sinceMs: number): number[];
  add(key: string, atMs: number): void;
}

export class MemoryCounterStore implements CounterStore {
  private readonly events = new Map<string, number[]>();
  private readonly maxKeys: number;

  constructor(maxKeys = 10_000) {
    this.maxKeys = maxKeys;
  }

  recent(key: string, sinceMs: number): number[] {
    const list = this.events.get(key);
    if (!list) return [];
    const fresh = list.filter((t) => t >= sinceMs);
    if (fresh.length) this.events.set(key, fresh);
    else this.events.delete(key);
    return fresh;
  }

  add(key: string, atMs: number): void {
    if (!this.events.has(key) && this.events.size >= this.maxKeys) {
      // Защита памяти: выбрасываем самый старый ключ.
      const oldest = this.events.keys().next().value;
      if (oldest !== undefined) this.events.delete(oldest);
    }
    const list = this.events.get(key) ?? [];
    list.push(atMs);
    this.events.set(key, list);
  }
}
