<script setup lang="ts">
import { PhCalendarBlank } from '@phosphor-icons/vue';
import type { Component } from 'vue';

/** due — розовый срок с календарём; none — «Срок не назван»; quote/assignee — легенда подсветок. */
withDefaults(defineProps<{ kind: 'due' | 'none' | 'quote' | 'assignee'; icon?: Component }>(), {
  icon: undefined,
});
</script>

<template>
  <span :class="['chip', `chip--${kind}`]">
    <component :is="icon ?? PhCalendarBlank" class="chip__icon" weight="duotone" aria-hidden="true" />
    <slot />
  </span>
</template>

<style lang="scss">
.chip {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  min-height: 28px;
  padding: 2px 10px;
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  font-size: var(--text-xs);
  font-weight: 500;

  &__icon {
    flex: none;
    width: 16px;
    height: 16px;
  }

  &--due {
    background: var(--color-mark-due);
  }

  &--assignee {
    background: var(--color-mark-assignee);
  }

  &--quote {
    background: var(--color-mark-quote);
  }

  &--none {
    border: 1.5px dashed var(--color-border-dashed);
    background: var(--color-surface);
    color: var(--color-text-muted);
  }
}
</style>
