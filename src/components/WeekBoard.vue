<script setup lang="ts">
import { computed } from 'vue';

import type { WeekBoard } from '../lib/groups';
import { plural } from '../lib/plural';

const props = defineProps<{ board: WeekBoard }>();

const note = computed((): string | null => {
  const parts: string[] = [];
  if (props.board.outside.length) {
    parts.push(
      `${props.board.outside.map((t) => `«${t.title}»`).join(', ')} (срок вне дней пн–пт этой недели)`,
    );
  }
  if (props.board.undated.length) {
    parts.push(`${plural(props.board.undated.length, 'задача', 'задачи', 'задач')} без календарной даты`);
  }
  return parts.length ? `В неделю не вошли: ${parts.join('; ')}.` : null;
});
</script>

<template>
  <div class="week">
    <ol class="week__days">
      <li v-for="day in board.days" :key="day.iso" class="week__day">
        <p class="week__date">
          {{ day.weekday }} <b class="week__num">{{ day.day }}</b>
        </p>
        <ul v-if="day.tasks.length" class="week__tasks">
          <li v-for="(task, i) in day.tasks" :key="i" class="week__task">
            {{ task.title }}
            <span class="week__who">{{ task.assignee || 'Без исполнителя' }}</span>
          </li>
        </ul>
      </li>
    </ol>
    <p v-if="note" class="week__note">{{ note }}</p>
  </div>
</template>

<style lang="scss">
.week {
  &__days {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--shadow-card);
    list-style: none;
  }

  &__day {
    min-width: 0;
    min-height: 150px;
    padding: 18px var(--space-4);
    border-left: 1.5px dashed var(--color-border-soft);

    &:first-child {
      border-left: 0;
    }
  }

  &__date {
    margin: 0;
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }

  &__num {
    color: var(--color-ink);
    font-size: var(--text-md);
  }

  &__tasks {
    display: grid;
    gap: 10px;
    margin: 14px 0 0;
    padding: 0;
    list-style: none;
  }

  &__task {
    padding: 10px 12px;
    border: 1.5px solid var(--color-ink);
    border-radius: var(--radius-sm);
    background: var(--color-surface);
    box-shadow: var(--shadow-hard-sm);
    font-size: var(--text-xs);
    font-weight: 500;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  &__who {
    display: block;
    margin-top: 6px;
    color: var(--color-text-secondary);
    font-weight: 400;
  }

  &__note {
    margin: 14px 0 0;
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }

  @media (width <= 760px) {
    &__days {
      grid-template-columns: 1fr;
    }

    &__day {
      min-height: 0;
      border-top: 1.5px dashed var(--color-border-soft);
      border-left: 0;

      &:first-child {
        border-top: 0;
      }
    }
  }
}
</style>
