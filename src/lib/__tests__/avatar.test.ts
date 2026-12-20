import { describe, expect, it } from 'vitest';

import { AVATAR_TONES, avatarTone } from '../avatar';

describe('avatarTone', () => {
  it('одно имя — всегда один тон, регистр и пробелы не важны', () => {
    expect(avatarTone('Борис')).toBe(avatarTone(' борис '));
    expect(avatarTone('Анна  Петрова')).toBe(avatarTone('анна петрова'));
  });

  it('тон в пределах палитры, имена из примера расходятся', () => {
    const names = ['Аня', 'Борис', 'Кирилл', 'Лена'];
    const tones = names.map(avatarTone);
    tones.forEach((t) => expect(t).toBeGreaterThanOrEqual(0));
    tones.forEach((t) => expect(t).toBeLessThan(AVATAR_TONES));
    expect(new Set(tones).size).toBeGreaterThan(1);
  });
});
