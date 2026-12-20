<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue';

import { ACCEPT_ATTR, readTranscriptFile } from '../lib/files';
import { PhCalendarBlank, PhClipboardText, PhQuotes, PhSparkle, PhUploadSimple } from '@phosphor-icons/vue';

import AppButton from './AppButton.vue';
import AppDialog from './AppDialog.vue';
import AppEyebrow from './AppEyebrow.vue';
import AppSticker from './AppSticker.vue';
import { ERROR_MESSAGES } from '../../shared/messages';
import type { TranscriptIssue } from '../../shared/transcriptCheck';

const props = defineProps<{
  length: number;
  maxChars: number;
  overLimit: boolean;
  emptyHint: boolean;
  /** Текст не похож на разговор: показываем подсказку вместо отправки. */
  inputIssue?: TranscriptIssue | null;
  busy: boolean;
  retryWaitSec: number;
  example: string;
  exampleDate: string;
}>();
const text = defineModel<string>('text', { required: true });
const date = defineModel<string>('date', { required: true });
const emit = defineEmits<{ submit: [] }>();

const ids = {
  text: useId(),
  date: useId(),
  counter: useId(),
  hint: useId(),
  note: useId(),
  dateHint: useId(),
};
const fileInput = ref<HTMLInputElement | null>(null);
const textarea = ref<HTMLTextAreaElement | null>(null);
const confirmOpen = ref(false);
const dragging = ref(false);
const shake = ref(false);
const note = ref<{ text: string; bad: boolean } | null>(null);

const fmt = (n: number) => n.toLocaleString('ru-RU');
const counterLabel = computed(() => `${fmt(props.length)} / ${fmt(props.maxChars)}`);
const submitDisabled = computed(() => props.overLimit || props.busy || props.retryWaitSec > 0);
const submitLabel = computed(() =>
  props.retryWaitSec > 0 ? `Повторить через ${props.retryWaitSec} с` : 'Получить резюме',
);

defineExpose({ focus: () => textarea.value?.focus() });

async function onSubmit() {
  emit('submit');
  // Подсказку показывает сценарий; здесь только встряхиваем поле и возвращаем фокус.
  await nextTick();
  if (props.emptyHint || props.inputIssue) {
    shake.value = false;
    requestAnimationFrame(() => (shake.value = true));
    textarea.value?.focus();
  }
}

function insertExample() {
  if (text.value.trim() !== '' && text.value !== props.example) {
    confirmOpen.value = true;
    return;
  }
  applyExample();
}

function applyExample() {
  confirmOpen.value = false;
  text.value = props.example;
  date.value = props.exampleDate;
  note.value = null;
}

async function loadFile(file: File | undefined) {
  if (!file) return;
  const res = await readTranscriptFile(file);
  if (!res.ok) {
    note.value = { text: res.message, bad: true };
    return;
  }
  text.value = res.text;
  const over = res.text.length > props.maxChars;
  note.value = over
    ? { text: `${res.note}. Текст длиннее ${fmt(props.maxChars)} символов, сократите его`, bad: true }
    : { text: res.note, bad: false };
}

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement;
  void loadFile(input.files?.[0]);
  input.value = '';
}

function onDragOver(e: DragEvent) {
  if (!e.dataTransfer?.types.includes('Files')) return;
  e.preventDefault();
  dragging.value = true;
}

function onDragLeave(e: DragEvent) {
  const to = e.relatedTarget as Node | null;
  if (!to || !(e.currentTarget as HTMLElement).contains(to)) dragging.value = false;
}

function onDrop(e: DragEvent) {
  e.preventDefault();
  dragging.value = false;
  void loadFile(e.dataTransfer?.files[0]);
}
</script>

<template>
  <section class="form" aria-labelledby="form-title">
    <AppSticker kind="badge" class="form__sticker form__sticker--badge" />
    <AppSticker kind="note" class="form__sticker form__sticker--note" />

    <div class="form__head">
      <AppEyebrow :icon="PhSparkle">Расшифровка разговора</AppEyebrow>
      <h1 id="form-title" class="form__title">
        Из разговора в <span class="form__underline">договорённости</span>
      </h1>
      <p class="form__lead">
        Вставьте расшифровку. Получите резюме и список задач, у каждого пункта есть ссылка на место в тексте.
      </p>
    </div>

    <form class="form__box" novalidate @submit.prevent="onSubmit">
      <div
        :class="['form__field', { 'form__field--dragging': dragging, 'form__field--shake': shake }]"
        @dragover="onDragOver"
        @dragleave="onDragLeave"
        @drop="onDrop"
        @animationend="shake = false"
      >
        <div class="form__field-head">
          <label :for="ids.text" class="form__label">
            <PhQuotes class="form__label-icon" weight="duotone" aria-hidden="true" />Расшифровка разговора
          </label>
          <div class="form__tools">
            <AppButton variant="ghost" :icon="PhUploadSimple" :disabled="busy" @click="fileInput?.click()">
              Загрузить .txt, .vtt
            </AppButton>
            <AppButton variant="ghost" :icon="PhClipboardText" :disabled="busy" @click="insertExample">
              Вставить пример
            </AppButton>
            <input
              ref="fileInput"
              class="form__file"
              type="file"
              :accept="ACCEPT_ATTR"
              tabindex="-1"
              @change="onFileChange"
            />
          </div>
        </div>
        <textarea
          :id="ids.text"
          ref="textarea"
          v-model="text"
          class="form__textarea"
          placeholder="Аня: Борис, проверишь форму на мобильных до среды?&#10;Борис: Да, возьму."
          :aria-invalid="emptyHint || overLimit || !!inputIssue"
          :aria-describedby="`${ids.counter} ${ids.hint} ${ids.note}`"
          :disabled="busy"
        />
        <div class="form__field-foot">
          <span class="form__drag-hint">Файл можно перетащить прямо в поле</span>
          <span :id="ids.counter" :class="['form__counter', { 'form__counter--over': overLimit }]">
            <span class="form__sr">Символов: </span>{{ counterLabel }}
          </span>
        </div>
        <div class="form__status" aria-live="polite">
          <p v-if="emptyHint" :id="ids.hint" class="form__message form__message--error">
            Вставьте расшифровку разговора: поле пустое.
          </p>
          <p v-else-if="inputIssue" :id="ids.hint" class="form__message form__message--error">
            {{ ERROR_MESSAGES[inputIssue] }}
          </p>
          <p v-else-if="overLimit" :id="ids.hint" class="form__message form__message--error">
            Текст длиннее {{ fmt(maxChars) }} символов. Сократите его, чтобы отправить.
          </p>
          <p v-if="note" :id="ids.note" :class="['form__message', { 'form__message--error': note.bad }]">
            {{ note.text }}
          </p>
        </div>
        <div v-if="dragging" class="form__drop" aria-hidden="true">Отпустите, чтобы загрузить</div>
      </div>

      <div class="form__panel">
        <div class="form__date">
          <label :for="ids.date" class="form__date-label">
            <PhCalendarBlank class="form__date-icon" weight="duotone" aria-hidden="true" />
            Дата разговора <span class="form__optional">· необязательно</span>
          </label>
          <input
            :id="ids.date"
            v-model="date"
            class="form__date-input"
            type="date"
            :aria-describedby="ids.dateHint"
            :disabled="busy"
          />
          <p :id="ids.dateHint" class="form__date-hint">С ней «до среды» превратится в календарную дату</p>
        </div>
        <AppButton variant="accent" go type="submit" class="form__submit" :disabled="submitDisabled">
          {{ submitLabel }}
        </AppButton>
      </div>
    </form>

    <AppDialog
      v-model:open="confirmOpen"
      title="Заменить текст примером?"
      description="В поле уже есть текст. Если вставить пример, текущий текст пропадёт."
    >
      <template #actions>
        <AppButton @click="confirmOpen = false">Оставить мой текст</AppButton>
        <AppButton variant="primary" @click="applyExample">Заменить примером</AppButton>
      </template>
    </AppDialog>
  </section>
</template>

<style lang="scss">
.form {
  position: relative;
  width: 100%;
  max-width: var(--width-page);
  margin: 0 auto;

  &__sticker {
    &--badge {
      top: -24px;
      right: 18%;
      transform: rotate(12deg);
    }

    &--note {
      top: 80px;
      right: 0;
      transform: rotate(7deg);
    }
  }

  &__head {
    position: relative;
    max-width: 760px;
  }

  &__title {
    margin: 18px 0 0;
    font-family: var(--font-display);
    font-size: clamp(32px, 5vw, 50px);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.08;
  }

  &__underline {
    position: relative;
    display: inline-block;

    &::after {
      position: absolute;
      right: 0;
      bottom: -20px;
      left: 0;
      height: 16px;
      background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 260 16' preserveAspectRatio='none'%3E%3Cpath d='M2 10 C 22 0, 38 16, 58 8 S 98 2, 118 9 S 158 15, 178 7 S 232 3, 258 9' fill='none' stroke='%23F2762E' stroke-width='5' stroke-linecap='round'/%3E%3C/svg%3E")
        no-repeat center / 100% 100%;
      content: '';
    }
  }

  &__lead {
    max-width: 540px;
    margin: 30px 0 0;
    color: var(--color-text-secondary);
    font-size: var(--text-lg);
    line-height: 1.6;
  }

  &__box {
    position: relative;
    margin-top: var(--space-6);
  }

  &__field {
    position: relative;
    padding: var(--space-5) clamp(20px, 3vw, 40px) var(--space-3);
    border: 1px solid var(--color-border);
    border-bottom: 0;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    background: var(--color-surface);
    box-shadow: var(--shadow-card);

    &--shake {
      animation: form-shake 0.4s var(--ease-out);
    }
  }

  &__field-head {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-4);
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-3);
  }

  &__label {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    color: var(--color-text-secondary);
    font-size: var(--text-sm);
    font-weight: 500;
  }

  &__field-foot {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    align-items: center;
    justify-content: space-between;
    padding: var(--space-2) var(--space-1) 0;
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }

  &__label-icon {
    width: 18px;
    height: 18px;
    color: var(--color-mandarin);
  }

  &__textarea {
    display: block;
    width: 100%;
    min-height: 300px;
    padding: var(--space-3);
    border: 1.5px solid transparent;
    border-radius: var(--radius-sm);
    background: var(--color-surface);
    font-size: var(--text-lg);
    line-height: 30px;
    resize: vertical;

    &::placeholder {
      color: var(--color-text-muted);
    }

    &:hover {
      border-color: var(--color-border);
    }

    &:focus-visible {
      outline: none;
      border-color: var(--color-ink);
    }

    &[aria-invalid='true'] {
      border-color: var(--color-danger);
    }
  }

  &__drop {
    position: absolute;
    inset: var(--space-4);
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2px dashed var(--color-ink);
    border-radius: var(--radius-md);
    background: rgb(255 224 138 / 92%);
    font-weight: 600;
    pointer-events: none;
  }

  &__panel {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4) var(--space-6);
    align-items: center;
    justify-content: space-between;
    padding: var(--space-5) clamp(20px, 3vw, 40px);
    border-radius: 0 0 var(--radius-lg) var(--radius-lg);
    background: var(--color-ink);
    color: var(--color-text-on-ink);
  }

  &__tools {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  &__file {
    display: none;
  }

  &__date {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--space-2) var(--space-4);
    align-items: center;
  }

  &__date-label {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    font-size: var(--text-sm);
    font-weight: 500;
  }

  &__date-icon {
    width: 18px;
    height: 18px;
    color: var(--color-mandarin);
  }

  &__optional {
    color: var(--color-text-on-ink-muted);
    font-weight: 400;
  }

  &__date-input {
    justify-self: start;
    min-height: 44px;
    padding: 0 var(--space-3);
    border: 1.5px solid var(--color-border-on-ink);
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--color-text-on-ink);
    color-scheme: dark;
  }

  &__date-hint {
    grid-column: 1 / -1;
    margin: 0;
    color: var(--color-text-on-ink-muted);
    font-size: var(--text-xs);
  }

  &__submit {
    min-height: 56px;
    padding-left: 28px;
    font-size: var(--text-lg);
  }

  &__counter {
    white-space: nowrap;

    &--over {
      color: var(--color-danger);
      font-weight: 600;
    }
  }

  &__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  &__status {
    padding: 0 var(--space-1);
  }

  &__message {
    margin: var(--space-2) 0 0;
    color: var(--color-text-secondary);
    font-size: var(--text-sm);

    &--error {
      color: var(--color-danger);
      font-weight: 500;
    }
  }

  @media (width <= 900px) {
    &__panel {
      flex-direction: column;
      align-items: stretch;
    }

    &__submit {
      width: 100%;
      justify-content: space-between;
    }
  }

  @media (width <= 720px) {
    &__panel {
      padding: var(--space-4);
    }

    &__date {
      grid-template-columns: 1fr;
    }

    &__drag-hint {
      display: none;
    }
  }
}

@keyframes form-shake {
  20%,
  60% {
    transform: translateX(-6px);
  }

  40%,
  80% {
    transform: translateX(6px);
  }
}
</style>
