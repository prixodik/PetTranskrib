<script setup lang="ts">
import { PhArrowRight } from '@phosphor-icons/vue';
import type { Component } from 'vue';

/**
 * Кнопки холста: primary — чернильная капсула с мандариновым кружком-стрелкой;
 * accent — мандариновая (на тёмной панели); secondary — белая с контуром и жёсткой тенью;
 * ghost — пунктирная; on-ink — контурная на тёмном фоне; source — маленькая «Открыть в тексте».
 */
withDefaults(
  defineProps<{
    variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'on-ink' | 'source';
    type?: 'button' | 'submit';
    disabled?: boolean;
    icon?: Component;
    /** Кружок со стрелкой справа (у primary и accent). */
    go?: boolean;
  }>(),
  { variant: 'secondary', type: 'button', disabled: false, icon: undefined, go: false },
);
</script>

<template>
  <button :type="type" :class="['button', `button--${variant}`, { 'button--go': go }]" :disabled="disabled">
    <component :is="icon" v-if="icon" class="button__icon" weight="duotone" aria-hidden="true" />
    <span class="button__label"><slot /></span>
    <span v-if="go" class="button__go" aria-hidden="true">
      <PhArrowRight weight="duotone" :size="20" />
    </span>
  </button>
</template>

<style lang="scss">
.button {
  display: inline-flex;
  flex: none;
  gap: var(--space-2);
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 0 18px 0 14px;
  border: 1.5px solid transparent;
  border-radius: var(--radius-pill);
  font-size: var(--text-sm);
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition:
    transform var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out);

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  &:active:not(:disabled) {
    transform: translateY(2px);
  }

  &__icon {
    flex: none;
    width: 18px;
    height: 18px;
    color: var(--color-mandarin);
  }

  &__go {
    display: grid;
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--color-mandarin);
    color: var(--color-ink);
    place-items: center;
    transition: transform var(--duration-base) var(--ease-out);
  }

  &:hover:not(:disabled) &__go {
    transform: translateX(3px);
  }

  &--go {
    gap: var(--space-4);
    min-height: 52px;
    padding: 0 8px 0 24px;
    font-size: var(--text-md);
  }

  &--primary {
    background: var(--color-ink);
    box-shadow: var(--shadow-hard-accent);
    color: var(--color-text-on-ink);

    .button__icon {
      color: inherit;
    }

    &:active:not(:disabled) {
      box-shadow: 0 2px 0 var(--color-mandarin);
    }
  }

  &--accent {
    background: var(--color-mandarin);
    box-shadow: 0 0 0 5px rgb(242 118 46 / 28%);
    color: var(--color-ink);
    font-weight: 600;

    .button__icon {
      color: var(--color-ink);
    }

    .button__go {
      background: var(--color-ink);
      color: var(--color-mandarin);
    }
  }

  &--secondary {
    border-color: var(--color-ink);
    background: var(--color-surface);
    box-shadow: var(--shadow-hard);
    color: var(--color-ink);

    &:active:not(:disabled) {
      box-shadow: 0 1px 0 var(--color-ink);
    }
  }

  &--ghost {
    min-height: 36px;
    padding: 0 14px 0 10px;
    border-style: dashed;
    border-color: var(--color-border-dashed);
    background: transparent;
    color: var(--color-ink);
    font-size: var(--text-xs);

    &:hover:not(:disabled) {
      border-color: var(--color-ink);
    }
  }

  &--on-ink {
    border-color: var(--color-border-on-ink);
    background: transparent;
    color: var(--color-text-on-ink);

    &:hover:not(:disabled) {
      border-color: var(--color-text-on-ink);
    }
  }

  &--source {
    min-height: 32px;
    padding: 0 12px 0 10px;
    border-color: var(--color-ink);
    background: var(--color-surface);
    box-shadow: var(--shadow-hard-sm);
    color: var(--color-ink);
    font-size: var(--text-xs);

    .button__icon {
      width: 16px;
      height: 16px;
    }
  }
}
</style>
