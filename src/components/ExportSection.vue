<script setup lang="ts">
import type { SummarizeResult } from '../../shared/schema';
import { exportFileName, toMarkdown } from '../lib/markdown';

const props = defineProps<{ result: SummarizeResult }>();
const emit = defineEmits<{ notify: [message: string, bad?: boolean] }>();

async function copy() {
  try {
    await navigator.clipboard.writeText(toMarkdown(props.result));
    emit('notify', 'Скопировано');
  } catch {
    emit('notify', 'Браузер не дал доступ к буферу обмена. Скачайте файл .md', true);
  }
}

function download() {
  try {
    const blob = new Blob([toMarkdown(props.result)], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportFileName(new Date());
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  } catch {
    emit('notify', 'Не удалось скачать файл', true);
  }
}
</script>

<template>
  <section class="export" aria-labelledby="export-title">
    <h2 id="export-title" class="result__section-title">Забрать результат</h2>
    <ul class="export__grid">
      <li class="export__cell">
        <button type="button" class="export__card" @click="copy">
          <span class="export__name">Копировать</span>
          <span class="export__hint">Текстом в буфер обмена</span>
        </button>
      </li>
      <li class="export__cell">
        <button type="button" class="export__card" @click="download">
          <span class="export__name">Скачать .md</span>
          <span class="export__hint">Файл для команды или вики</span>
        </button>
      </li>
      <li class="export__cell">
        <div class="export__card export__card--soon" aria-disabled="true">
          <span class="export__name">Отправить в Jira <span class="export__pill">Скоро</span></span>
          <span class="export__hint">Задачи станут тикетами</span>
        </div>
      </li>
      <li class="export__cell">
        <div class="export__card export__card--soon" aria-disabled="true">
          <span class="export__name">Другие сервисы <span class="export__pill">Скоро</span></span>
          <span class="export__hint">Trello, Notion, YouTrack</span>
        </div>
      </li>
    </ul>
  </section>
</template>

<style lang="scss">
.export {
  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__cell {
    display: flex;
  }

  &__card {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    text-align: left;
    cursor: pointer;
    transition:
      transform var(--duration-fast) var(--ease-out),
      box-shadow var(--duration-fast) var(--ease-out);

    &:hover {
      box-shadow: var(--shadow-lift);
      transform: translateY(-2px);
    }

    &--soon {
      border-style: dashed;
      background: var(--color-surface-muted);
      cursor: default;

      &:hover {
        box-shadow: none;
        transform: none;
      }
    }
  }

  &__name {
    font-weight: 600;
  }

  &__hint {
    color: var(--color-text-muted);
    font-size: var(--text-sm);
  }

  &__pill {
    margin-left: var(--space-1);
    padding: 1px var(--space-2);
    border-radius: var(--radius-pill);
    background: var(--color-border-soft);
    color: var(--color-text-secondary);
    font-size: 12px;
    font-weight: 500;
  }
}
</style>
