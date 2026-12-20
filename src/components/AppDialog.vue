<script setup lang="ts">
import { PhX } from '@phosphor-icons/vue';
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui';
import type { Component } from 'vue';

import AppEyebrow from './AppEyebrow.vue';

/** Общая оболочка окон: Reka UI отвечает за фокус, Esc, подложку и aria; вид задают BEM-классы. */
withDefaults(
  defineProps<{
    title: string;
    description?: string;
    size?: 'sm' | 'lg';
    closeLabel?: string;
    /** Иконка в жёлтой плашке над заголовком (окно ошибки). */
    icon?: Component;
    /** Надпись-«бровь» над заголовком (окно источника). */
    eyebrow?: string;
    eyebrowIcon?: Component;
  }>(),
  {
    description: undefined,
    size: 'sm',
    closeLabel: 'Закрыть',
    icon: undefined,
    eyebrow: undefined,
    eyebrowIcon: undefined,
  },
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
              <span v-if="icon" class="dialog__badge" aria-hidden="true">
                <component :is="icon" weight="duotone" :size="28" />
              </span>
              <AppEyebrow v-if="eyebrow" :icon="eyebrowIcon">{{ eyebrow }}</AppEyebrow>
              <DialogTitle class="dialog__title">{{ title }}</DialogTitle>
              <DialogDescription v-if="description" class="dialog__description">{{
                description
              }}</DialogDescription>
            </div>
            <button type="button" class="dialog__close" :aria-label="closeLabel" @click="open = false">
              <PhX class="dialog__close-icon" weight="duotone" aria-hidden="true" />
            </button>
          </header>
          <div class="dialog__body">
            <slot />
          </div>
          <footer v-if="$slots.actions" class="dialog__actions">
            <slot name="actions" />
          </footer>
          <footer v-if="$slots.footer" class="dialog__footer">
            <slot name="footer" />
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
  padding: clamp(24px, 4vw, 40px);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-dialog);
  transform: translate(-50%, -50%);

  &--sm {
    max-width: 500px;
  }

  &--lg {
    max-width: 800px;
    height: min(82dvh, 680px);
    padding: 0;
    overflow: hidden;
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

  &--lg &__header {
    padding: 28px 36px 18px;
  }

  &__badge {
    display: grid;
    width: 56px;
    height: 56px;
    margin-bottom: 22px;
    border-radius: 18px;
    background: var(--color-mark-quote);
    place-items: center;
  }

  &__title {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-h2);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }

  &--lg &__title {
    margin-top: 14px;
    font-size: 24px;
  }

  &__description {
    margin: var(--space-3) 0 0;
    color: var(--color-text-secondary);
    font-size: var(--text-md);
    line-height: 1.6;
  }

  &__close {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border: 1.5px solid var(--color-border-dashed);
    border-radius: var(--radius-pill);
    background: var(--color-surface);
    cursor: pointer;

    &:hover {
      border-color: var(--color-ink);
    }
  }

  &__close-icon {
    width: 18px;
    height: 18px;
  }

  &__body {
    flex: 1;
    min-height: 0;
    margin-top: var(--space-4);
  }

  &--lg &__body {
    margin: 0 36px;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    margin-top: 28px;
  }

  &__footer {
    padding: var(--space-4) 36px 22px;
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
