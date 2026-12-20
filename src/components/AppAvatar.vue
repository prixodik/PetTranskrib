<script setup lang="ts">
/** Кружок с первой буквой имени; без имени — «?» на белом. */
defineProps<{ name: string | null }>();
</script>

<template>
  <span :class="['avatar', { 'avatar--empty': !name }]" aria-hidden="true">{{
    name ? name.charAt(0) : '?'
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

  &--empty {
    background: var(--color-surface);
    box-shadow:
      0 0 0 3px var(--color-bg),
      0 0 0 4.5px rgb(22 32 43 / 30%);
    color: var(--color-ink);
  }
}
</style>
