<script setup lang="ts">
import { computed } from 'vue';

import { avatarTone } from '../lib/avatar';

/** Кружок с первой буквой имени; цвет постоянен для имени (см. avatarTone); без имени — «?» на белом. */
const props = defineProps<{ name: string | null }>();
/** Первая буква по кодовой точке (имя с эмодзи не ломается), без пробелов в начале. */
const initial = computed(() => {
  const first = [...(props.name?.trim() ?? '')][0];
  return first ? first.toLocaleUpperCase('ru-RU') : '?';
});
const tone = computed(() => (props.name ? avatarTone(props.name) : null));
</script>

<template>
  <span :class="['avatar', tone === null ? 'avatar--empty' : `avatar--tone-${tone}`]" aria-hidden="true">{{
    initial
  }}</span>
</template>

<style lang="scss">
.avatar {
  display: grid;
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--color-ink);
  box-shadow:
    0 0 0 3px var(--color-bg),
    0 0 0 4.5px var(--color-mandarin);
  color: var(--color-text-on-ink);
  font-family: var(--font-display);
  font-size: var(--text-md);
  font-weight: 600;
  place-items: center;

  // Тона из палитры проекта; контраст инициала ≥ 5,8:1 (docs/ui.md).
  &--tone-1 {
    background: var(--color-mandarin);
    color: var(--color-ink);
  }

  &--tone-2 {
    background: var(--color-mark-quote);
    color: var(--color-ink);
  }

  &--tone-3 {
    background: var(--color-mark-assignee);
    color: var(--color-ink);
  }

  &--tone-4 {
    background: var(--color-mark-due);
    color: var(--color-ink);
  }

  &--tone-5 {
    background: var(--color-teal);
    color: var(--color-text-on-ink);
  }

  &--empty {
    background: var(--color-surface);
    box-shadow:
      0 0 0 3px var(--color-bg),
      0 0 0 4.5px rgb(22 32 43 / 30%);
    color: var(--color-ink);
  }
}
</style>
