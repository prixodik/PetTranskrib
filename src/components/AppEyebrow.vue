<script setup lang="ts">
import type { Component } from 'vue';

defineProps<{ icon?: Component }>();
</script>

<template>
  <span class="eyebrow">
    <component :is="icon" v-if="icon" class="eyebrow__icon" weight="duotone" aria-hidden="true" />
    <slot />
  </span>
</template>

<style lang="scss">
.eyebrow {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  min-height: 30px;
  padding: 0 12px 0 10px;
  border: 1px solid rgb(22 32 43 / 12%);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  font-weight: 500;

  &__icon {
    flex: none;
    width: 16px;
    height: 16px;
    color: var(--color-mandarin);
  }
}
</style>
