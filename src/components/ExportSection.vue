<script setup lang="ts">
import { PhCopy, PhDownloadSimple, PhPackage } from '@phosphor-icons/vue';

import type { SummarizeResult } from '../../shared/schema';
import { exportFileName, toMarkdown } from '../lib/markdown';
import AppButton from './AppButton.vue';
import AppSticker from './AppSticker.vue';

const props = defineProps<{ result: SummarizeResult }>();
const emit = defineEmits<{ notify: [message: string, bad?: boolean] }>();

const SOON = ['Jira', 'Notion', 'Telegram'];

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
    <AppSticker kind="confetti" class="export__sticker" />
    <div class="export__head">
      <span class="export__tile" aria-hidden="true"><PhPackage weight="duotone" :size="26" /></span>
      <h2 id="export-title" class="export__title">Забрать результат</h2>
    </div>
    <div class="export__actions">
      <AppButton variant="accent" :icon="PhCopy" @click="copy">Копировать всё</AppButton>
      <AppButton variant="on-ink" :icon="PhDownloadSimple" @click="download">Скачать .md</AppButton>
    </div>
    <ul class="export__soon" aria-label="Скоро">
      <li v-for="name in SOON" :key="name" class="export__pill" aria-disabled="true">{{ name }} · скоро</li>
    </ul>
  </section>
</template>

<style lang="scss">
.export {
  position: relative;
  padding: 36px 40px;
  overflow: hidden;
  border-radius: var(--radius-xl);
  background: var(--color-ink);
  color: var(--color-text-on-ink);

  &__sticker {
    position: absolute;
    right: 40px;
    bottom: -14px;
  }

  &__head {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    margin-bottom: var(--space-5);
  }

  &__tile {
    display: grid;
    flex: none;
    width: 48px;
    height: 48px;
    border-radius: 16px;
    background: var(--color-mandarin);
    color: var(--color-ink);
    place-items: center;
  }

  &__title {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-h2);
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  &__actions {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  &__soon {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin: var(--space-5) 0 0;
    padding: 0;
    list-style: none;
  }

  &__pill {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 18px;
    border: 1.5px dashed rgb(255 255 255 / 35%);
    border-radius: var(--radius-pill);
    color: var(--color-text-on-ink-muted);
    font-size: var(--text-sm);
    font-weight: 500;
  }

  @media (width <= 640px) {
    padding: 28px 22px;
  }
}
</style>
