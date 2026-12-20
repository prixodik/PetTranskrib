<script setup lang="ts">
import { PhCopy, PhFileText } from '@phosphor-icons/vue';

import type { Task } from '../../shared/schema';
import { isTextSpan } from '../../shared/schema';
import type { TaskGroup } from '../lib/groups';
import { formatDueDate } from '../../shared/dueDate';
import { plural } from '../lib/plural';
import AppAvatar from './AppAvatar.vue';
import AppButton from './AppButton.vue';
import AppChip from './AppChip.vue';

defineProps<{ group: TaskGroup; done: Set<Task> }>();
const emit = defineEmits<{ copy: []; open: [task: Task]; toggle: [task: Task] }>();
</script>

<template>
  <article class="group" :aria-label="group.label">
    <header class="group__header">
      <AppAvatar :name="group.assignee" />
      <div class="group__who">
        <h3 class="group__name">{{ group.label }}</h3>
        <p class="group__count">{{ plural(group.tasks.length, 'задача', 'задачи', 'задач') }}</p>
      </div>
      <AppButton
        variant="ghost"
        class="group__copy"
        :icon="PhCopy"
        :aria-label="`Копировать список: ${group.label}`"
        @click="emit('copy')"
      >
        <span class="group__copy-label">Копировать список</span>
      </AppButton>
    </header>
    <ul class="group__tasks">
      <li
        v-for="(task, i) in group.tasks"
        :key="i"
        :class="['group__task', { 'group__task--done': done.has(task) }]"
      >
        <label class="group__check">
          <input
            class="group__checkbox"
            type="checkbox"
            :checked="done.has(task)"
            @change="emit('toggle', task)"
          />
          <span class="group__title">{{ task.title }}</span>
          <span class="group__sr">{{ done.has(task) ? ', сделано' : '' }}</span>
        </label>
        <AppChip v-if="task.due" kind="due" class="group__due">
          <span class="group__sr">Срок: </span>{{ task.due
          }}<span v-if="task.dueDate" class="group__date"> · {{ formatDueDate(task.dueDate) }}</span>
        </AppChip>
        <AppChip v-else kind="none" class="group__due">Срок не назван</AppChip>
        <AppButton
          v-if="task.source"
          variant="source"
          :class="['group__source', { 'group__source--miss': !isTextSpan(task.source) }]"
          :icon="PhFileText"
          @click="emit('open', task)"
        >
          {{ isTextSpan(task.source) ? 'Открыть в тексте' : 'Цитата не найдена' }}
        </AppButton>
      </li>
    </ul>
  </article>
</template>

<style lang="scss">
.group {
  padding: 22px 28px 8px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  animation: group-in var(--duration-slow) var(--ease-out) both;

  &__header {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    padding: 6px 0 18px;
  }

  &__who {
    flex: 1;
    min-width: 0;
  }

  &__name {
    margin: 0;
    color: var(--color-text-secondary);
    font-family: var(--font-sans);
    font-size: var(--text-lg);
    font-weight: 600;
    letter-spacing: 0;
    line-height: 1.3;
  }

  &__count {
    margin: 2px 0 0;
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }

  &__tasks {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__task {
    display: flex;
    flex-wrap: wrap;
    gap: 12px var(--space-4);
    align-items: center;
    padding: var(--space-4) 4px;
    border-top: 1px solid var(--color-border-soft);
  }

  &__check {
    display: flex;
    flex: 1 1 260px;
    gap: var(--space-4);
    align-items: flex-start;
    min-width: 0;
    cursor: pointer;
  }

  &__checkbox {
    flex: none;
    width: 22px;
    height: 22px;
    margin: 1px 0 0;
    border: 2px solid var(--color-ink);
    border-radius: 7px;
    background: var(--color-surface) center / 14px no-repeat;
    cursor: pointer;
    appearance: none;

    &:checked {
      background-color: var(--color-ink);
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3 8.5l3 3 7-7' fill='none' stroke='%23F2762E' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    }
  }

  &__title {
    font-size: var(--text-lg);
    font-weight: 500;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  &__task--done &__title {
    color: var(--color-text-muted);
    text-decoration: line-through;
    text-decoration-color: var(--color-mandarin);
    text-decoration-thickness: 2px;
  }

  &__date {
    font-weight: 400;
  }

  &__source--miss {
    border-style: dashed;
  }

  &__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (width <= 640px) {
    padding: 18px 18px 6px;

    &__copy-label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    &__check {
      flex-basis: 100%;
    }
  }
}

@keyframes group-in {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}
</style>
