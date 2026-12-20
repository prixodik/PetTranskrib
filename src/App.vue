<script setup lang="ts">
import { ToastDescription, ToastProvider, ToastRoot, ToastViewport } from 'reka-ui';
import { nextTick, ref, watch } from 'vue';

import sample from './assets/sample-meeting.txt?raw';
import AppHeader from './components/AppHeader.vue';
import ErrorDialog from './components/ErrorDialog.vue';
import IntroScreen from './components/IntroScreen.vue';
import LoadingScreen from './components/LoadingScreen.vue';
import ResultScreen from './components/ResultScreen.vue';
import TranscriptForm from './components/TranscriptForm.vue';
import { useSummarizer } from './composables/useSummarizer';

/** Дата для примера: относительные сроки из расшифровки превращаются в календарные даты. */
const EXAMPLE_DATE = '2026-12-21';

const s = useSummarizer();
const { screen, text, conversationDate, result, sent, error, retryWaitSec } = s;

const toast = ref<{ message: string; bad: boolean; key: number } | null>(null);
function notify(message: string, bad = false) {
  toast.value = { message, bad, key: Date.now() };
}

const form = ref<InstanceType<typeof TranscriptForm> | null>(null);

/** Форма появляется после ухода первого экрана (mode="out-in"), поэтому фокус ставится в onAfterEnter. */
function onStart() {
  s.start();
}

function onAfterEnter() {
  if (screen.value === 'form') form.value?.focus();
}

function onRetry() {
  s.retry();
}

watch(screen, async (next) => {
  if (next !== 'result') return;
  await nextTick();
  document.querySelector<HTMLElement>('#result-title')?.focus();
});
</script>

<template>
  <ToastProvider :duration="2600" swipe-direction="down">
    <div class="app">
      <AppHeader class="app__header" @home="s.goIntro" />
      <main class="app__main">
        <Transition name="screen" mode="out-in" @after-enter="onAfterEnter">
          <IntroScreen v-if="screen === 'intro'" key="intro" @start="onStart" />
          <TranscriptForm
            v-else-if="screen === 'form'"
            ref="form"
            key="form"
            v-model:text="text"
            v-model:date="conversationDate"
            :length="s.length.value"
            :max-chars="s.maxChars"
            :over-limit="s.overLimit.value"
            :empty-hint="s.emptyHint.value"
            :input-issue="s.inputIssue.value"
            :busy="s.busy.value"
            :retry-wait-sec="retryWaitSec"
            :example="sample"
            :example-date="EXAMPLE_DATE"
            @submit="s.submit"
          />
          <LoadingScreen v-else-if="screen === 'loading'" key="loading" :text="sent?.text ?? text" />
          <ResultScreen
            v-else-if="result && sent"
            key="result"
            :result="result"
            :sent="sent"
            @edit="s.editText"
            @reset="s.newConversation"
            @notify="notify"
          />
        </Transition>
      </main>
    </div>

    <ErrorDialog :error="error" :retry-wait-sec="retryWaitSec" @retry="onRetry" @close="s.dismissError" />

    <ToastRoot
      v-if="toast"
      :key="toast.key"
      :class="['toast', { 'toast--bad': toast.bad }]"
      :type="toast.bad ? 'foreground' : 'background'"
      @update:open="(o: boolean) => !o && (toast = null)"
    >
      <ToastDescription class="toast__text">{{ toast.message }}</ToastDescription>
    </ToastRoot>
    <ToastViewport class="toast-viewport" label="Уведомления ({hotkey})" />
  </ToastProvider>
</template>

<style lang="scss">
.app {
  min-height: 100dvh;
  padding: 0 var(--space-4) var(--space-8);

  &__main {
    padding-top: var(--space-6);
  }
}

.screen-enter-active {
  transition:
    opacity 0.7s var(--ease-out),
    transform 0.7s var(--ease-out),
    filter 0.7s var(--ease-out);
}

.screen-leave-active {
  transition:
    opacity 0.42s ease-in,
    transform 0.42s ease-in,
    filter 0.42s ease-in;
}

.screen-enter-from {
  opacity: 0;
  transform: translateY(18px);
  filter: blur(4px);
}

.screen-leave-to {
  opacity: 0;
  transform: translateY(-22px) scale(0.98);
  filter: blur(6px);
}

@media (prefers-reduced-motion: reduce) {
  .screen-enter-active,
  .screen-leave-active {
    transition: none;
  }

  .screen-enter-from,
  .screen-leave-to {
    transform: none;
    filter: none;
  }
}

.toast-viewport {
  position: fixed;
  z-index: 60;
  bottom: var(--space-5);
  left: 50%;
  margin: 0;
  padding: 0;
  list-style: none;
  transform: translateX(-50%);
}

.toast {
  padding: var(--space-3) var(--space-5);
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  box-shadow: var(--shadow-lift);
  color: var(--color-on-primary);
  font-size: var(--text-sm);
  animation: toast-in var(--duration-slow) var(--ease-pop);

  &--bad {
    background: var(--color-danger-text);
  }

  &__text {
    margin: 0;
  }

  &[data-state='closed'] {
    animation: toast-out var(--duration-fast) ease-in forwards;
  }
}

@keyframes toast-in {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.96);
  }
}

@keyframes toast-out {
  to {
    opacity: 0;
    transform: translateY(8px);
  }
}
</style>
