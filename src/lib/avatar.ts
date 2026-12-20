/** Число тонов аватара: 0 — чернила, 1 — мандарин, 2–4 — цвета подсветок, 5 — бирюза. */
export const AVATAR_TONES = 6;

/**
 * Постоянный «случайный» тон для имени: хеш нормализованного имени (FNV-1a),
 * поэтому одно и то же имя всегда получает один цвет, а разные имена расходятся по палитре.
 */
export function avatarTone(name: string): number {
  const key = name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru-RU');
  let hash = 0x811c9dc5;
  for (const ch of key) {
    hash ^= ch.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % AVATAR_TONES;
}
