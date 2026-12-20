<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost';
    type?: 'button' | 'submit';
    disabled?: boolean;
  }>(),
  { variant: 'secondary', type: 'button', disabled: false },
);
</script>

<template>
  <button :type="type" :class="['button', `button--${variant}`]" :disabled="disabled">
    <slot />
  </button>
</template>

<style lang="scss">
.button {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 0 var(--space-4);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);

  &:active:not(:disabled) {
    transform: translateY(1px);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }

  &--primary {
    min-height: 48px;
    padding: 0 var(--space-5);
    background: var(--color-primary);
    color: var(--color-on-primary);
    font-size: var(--text-md);
    font-weight: 600;

    &:hover:not(:disabled) {
      background: var(--color-accent-hover);
    }
  }

  &--secondary {
    border-color: var(--color-border);
    background: var(--color-surface);

    &:hover:not(:disabled) {
      border-color: var(--color-border-strong);
    }
  }

  &--ghost {
    background: transparent;
    color: var(--color-text-secondary);

    &:hover:not(:disabled) {
      background: var(--color-surface-muted);
      color: var(--color-text);
    }
  }
}
</style>
