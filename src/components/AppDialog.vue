<script setup lang="ts">
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui';

/** Общая оболочка окон: Reka UI отвечает за фокус, Esc, подложку и aria; вид задают BEM-классы. */
withDefaults(
  defineProps<{
    title: string;
    description?: string;
    size?: 'sm' | 'lg';
    closeLabel?: string;
  }>(),
  { description: undefined, size: 'sm', closeLabel: 'Закрыть' },
);
const open = defineModel<boolean>('open', { required: true });
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <Transition name="dialog-fade">
        <DialogOverlay class="dialog__backdrop" />
      </Transition>
      <Transition name="dialog-pop">
        <DialogContent
          :class="['dialog', `dialog--${size}`]"
          v-bind="description ? {} : { 'aria-describedby': undefined }"
        >
          <header class="dialog__header">
            <div class="dialog__heading">
              <DialogTitle class="dialog__title">{{ title }}</DialogTitle>
              <DialogDescription v-if="description" class="dialog__description">{{
                description
              }}</DialogDescription>
            </div>
            <button type="button" class="dialog__close" :aria-label="closeLabel" @click="open = false">
              <svg class="dialog__close-icon" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </header>
          <div class="dialog__body">
            <slot />
          </div>
          <footer v-if="$slots.actions" class="dialog__actions">
            <slot name="actions" />
          </footer>
        </DialogContent>
      </Transition>
    </DialogPortal>
  </DialogRoot>
</template>

<style lang="scss">
.dialog {
  position: fixed;
  z-index: 50;
  top: 50%;
  left: 50%;
  display: flex;
  flex-direction: column;
  width: calc(100vw - 2 * var(--space-4));
  max-height: calc(100dvh - 2 * var(--space-4));
  padding: var(--space-5);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-dialog);
  transform: translate(-50%, -50%);

  &--sm {
    max-width: 480px;
  }

  &--lg {
    max-width: 720px;
    height: 82dvh;
  }

  &__backdrop {
    position: fixed;
    z-index: 40;
    inset: 0;
    background: var(--color-backdrop);
    backdrop-filter: blur(6px);
  }

  &__header {
    display: flex;
    gap: var(--space-4);
    align-items: flex-start;
    justify-content: space-between;
  }

  &__title {
    margin: 0;
    font-size: var(--text-xl);
    font-weight: 600;
    line-height: 1.3;
  }

  &__description {
    margin: var(--space-2) 0 0;
    color: var(--color-text-secondary);
  }

  &__close {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: var(--radius-pill);
    background: var(--color-surface-muted);
    cursor: pointer;

    &:hover {
      background: var(--color-border-soft);
    }
  }

  &__close-icon {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentcolor;
    stroke-linecap: round;
    stroke-width: 1.8;
  }

  &__body {
    flex: 1;
    min-height: 0;
    margin-top: var(--space-4);
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    justify-content: flex-end;
    margin-top: var(--space-5);
  }
}

.dialog-fade-enter-active,
.dialog-fade-leave-active {
  transition: opacity var(--duration-base) var(--ease-out);
}

.dialog-fade-enter-from,
.dialog-fade-leave-to {
  opacity: 0;
}

.dialog-pop-enter-active {
  transition:
    opacity var(--duration-base) var(--ease-out),
    transform var(--duration-slow) var(--ease-pop);
}

.dialog-pop-leave-active {
  transition:
    opacity var(--duration-fast) ease-in,
    transform var(--duration-fast) ease-in;
}

.dialog-pop-enter-from,
.dialog-pop-leave-to {
  opacity: 0;
  transform: translate(-50%, -46%) scale(0.97);
}
</style>
