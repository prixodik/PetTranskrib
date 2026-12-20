<script setup lang="ts">
import { computed, ref } from 'vue';

import type { SummarizeRequest, SummarizeResult, Task } from '../../shared/schema';
import { isTextSpan } from '../../shared/schema';
import { dueLabel, NO_TASKS_TEXT } from '../lib/markdown';
import { plural } from '../lib/plural';
import AppButton from './AppButton.vue';
import ExportSection from './ExportSection.vue';
import SourceDialog, { type SourceTarget } from './SourceDialog.vue';

const props = defineProps<{ result: SummarizeResult; sent: SummarizeRequest }>();
const emit = defineEmits<{ edit: []; reset: []; notify: [message: string, bad?: boolean] }>();

const sourceOpen = ref(false);
const target = ref<SourceTarget | null>(null);

const meta = computed(() => {
  const tasks = props.result.tasks.length;
  const tasksLabel = tasks ? plural(tasks, 'задача', 'задачи', 'задач') : 'задач нет';
  return `${tasksLabel} · расшифровка ${plural(props.sent.text.length, 'символ', 'символа', 'символов')}`;
});

function openSource(next: SourceTarget) {
  target.value = next;
  sourceOpen.value = true;
}

function openTask(task: Task) {
  openSource({
    label: `Задача: ${task.title}`,
    quote: task.source,
    assignee: task.assigneeSpan,
    due: task.dueSpan,
  });
}

const PALETTE = 4;
function avatarHue(name: string): number {
  return (name.codePointAt(0) ?? 0) % PALETTE;
}
</script>

<template>
  <section class="result" aria-labelledby="result-title">
    <header class="result__header">
      <div>
        <h1 id="result-title" class="result__title" tabindex="-1">Итоги разговора</h1>
        <p class="result__meta">{{ meta }}</p>
      </div>
      <div class="result__actions">
        <AppButton variant="ghost" @click="openSource({ label: null, quote: null })">Полный текст</AppButton>
        <AppButton @click="emit('edit')">Изменить текст</AppButton>
        <AppButton @click="emit('reset')">Новый разговор</AppButton>
      </div>
    </header>

    <section class="result__section result__section--summary" aria-labelledby="summary-title">
      <h2 id="summary-title" class="result__section-title">Резюме</h2>
      <ul class="summary">
        <li v-for="(point, i) in result.summary" :key="i" class="summary__item">
          {{ point.text }}
          <button
            v-if="point.source"
            type="button"
            :class="['source-link', { 'source-link--miss': !isTextSpan(point.source) }]"
            :aria-label="
              isTextSpan(point.source) ? 'Где это сказано' : 'Источник не найден, открыть полный текст'
            "
            @click="openSource({ label: `Резюме: ${point.text}`, quote: point.source })"
          >
            {{ isTextSpan(point.source) ? 'источник' : 'источник не найден' }}
          </button>
        </li>
      </ul>
    </section>

    <section class="result__section result__section--tasks" aria-labelledby="tasks-title">
      <h2 id="tasks-title" class="result__section-title">Задачи</h2>
      <p v-if="result.tasks.length === 0" class="result__empty">{{ NO_TASKS_TEXT }}</p>
      <ol v-else class="tasks">
        <li v-for="(task, i) in result.tasks" :key="i" class="tasks__item" :style="{ '--i': i }">
          <span class="tasks__number" aria-hidden="true">{{ i + 1 }}</span>
          <div class="tasks__main">
            <p class="tasks__title">{{ task.title }}</p>
            <div v-if="task.assignee || task.due" class="tasks__meta">
              <span v-if="task.assignee" class="tasks__assignee">
                <span
                  :class="['tasks__avatar', `tasks__avatar--hue-${avatarHue(task.assignee)}`]"
                  aria-hidden="true"
                >
                  {{ task.assignee.charAt(0) }}
                </span>
                <span class="tasks__sr">Ответственный: </span>{{ task.assignee }}
              </span>
              <span v-if="task.due" class="tasks__due">
                <span class="tasks__sr">Срок: </span>{{ dueLabel(task.due, task.dueDate) }}
              </span>
            </div>
          </div>
          <button
            v-if="task.source"
            type="button"
            :class="['source-link', 'source-link--button', { 'source-link--miss': !isTextSpan(task.source) }]"
            @click="openTask(task)"
          >
            {{ isTextSpan(task.source) ? 'Где это сказано' : 'Источник не найден' }}
          </button>
        </li>
      </ol>
    </section>

    <ExportSection class="result__section" :result="result" @notify="(m, bad) => emit('notify', m, bad)" />

    <SourceDialog v-model:open="sourceOpen" :text="sent.text" :target="target" />
  </section>
</template>

<style lang="scss">
.result {
  width: 100%;
  max-width: var(--width-page);
  margin: 0 auto;

  &__header {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4);
    align-items: flex-end;
    justify-content: space-between;
    margin-bottom: var(--space-6);
  }

  &__title {
    margin: 0;
    font-size: var(--text-title);
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.1;

    &:focus {
      outline: none;
    }
  }

  &__meta {
    margin: var(--space-2) 0 0;
    color: var(--color-text-muted);
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  &__section {
    margin-top: var(--space-4);
    padding: var(--space-6) var(--space-5);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--shadow-card);
    animation: result-rise 0.7s var(--ease-out) both;

    &--summary {
      animation-delay: calc(var(--stagger) * 1);
    }

    &--tasks {
      animation-delay: calc(var(--stagger) * 2);
    }

    &:last-of-type {
      animation-delay: calc(var(--stagger) * 3);
    }
  }

  &__section-title {
    margin: 0 0 var(--space-4);
    color: var(--color-accent);
    font-size: 15px;
    font-weight: 600;
  }

  &__empty {
    margin: 0;
    color: var(--color-text-secondary);
    font-size: var(--text-lg);
  }
}

.summary {
  display: grid;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;

  &__item {
    font-size: var(--text-xl);
    line-height: 1.45;
  }
}

.source-link {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  margin-left: var(--space-1);
  padding: 0 var(--space-2);
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--color-accent-soft);
  color: var(--color-accent-hover);
  font-size: var(--text-xs);
  font-weight: 500;
  vertical-align: middle;
  cursor: pointer;

  &--button {
    min-height: 44px;
    margin-left: 0;
    padding: 0 var(--space-3);
  }

  &--miss {
    background: var(--color-chip-miss-bg);
    color: var(--color-chip-miss-text);
  }
}

.tasks {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;

  &__item {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-4);
    align-items: center;
    padding: var(--space-4);
    border: 1px solid var(--color-border-soft);
    border-radius: var(--radius-md);
    animation: result-rise 0.6s var(--ease-out) both;
    animation-delay: calc(260ms + var(--i) * 70ms);
  }

  &__number {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--color-surface-muted);
    color: var(--color-text-secondary);
    font-size: var(--text-xs);
    font-weight: 600;
  }

  &__main {
    flex: 1 1 260px;
    min-width: 0;
  }

  &__title {
    margin: 0;
    font-size: var(--text-lg);
    font-weight: 600;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    align-items: center;
    margin-top: var(--space-2);
    color: var(--color-text-secondary);
    font-size: var(--text-sm);
  }

  &__assignee {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
  }

  &__avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    font-size: 12px;
    font-weight: 600;

    &--hue-0 {
      background: #eeedfd;
      color: #352fa0;
    }

    &--hue-1 {
      background: #fff0e6;
      color: #94400f;
    }

    &--hue-2 {
      background: #e3f4ec;
      color: #1d6b4b;
    }

    &--hue-3 {
      background: #e6f0ff;
      color: #1f4f96;
    }
  }

  &__due {
    padding: 2px var(--space-2);
    border-radius: var(--radius-sm);
    background: var(--color-chip-due-bg);
    color: var(--color-chip-due-text);
    font-weight: 500;
  }

  &__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

@keyframes result-rise {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
}
</style>
