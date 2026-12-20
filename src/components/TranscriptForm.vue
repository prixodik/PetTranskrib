<script setup lang="ts">
import { computed, ref, useId } from 'vue';

import { ACCEPT_ATTR, readTranscriptFile } from '../lib/files';
import AppButton from './AppButton.vue';
import AppDialog from './AppDialog.vue';

const props = defineProps<{
  length: number;
  maxChars: number;
  overLimit: boolean;
  emptyHint: boolean;
  busy: boolean;
  retryWaitSec: number;
  example: string;
  exampleDate: string;
}>();
const text = defineModel<string>('text', { required: true });
const date = defineModel<string>('date', { required: true });
const emit = defineEmits<{ submit: [] }>();

const ids = { text: useId(), date: useId(), counter: useId(), hint: useId(), note: useId() };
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

function onSubmit() {
  if (text.value.trim() === '') {
    // Подсказку показывает сценарий; здесь только встряхиваем поле и возвращаем фокус.
    shake.value = false;
    requestAnimationFrame(() => (shake.value = true));
    textarea.value?.focus();
  }
  emit('submit');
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
    <h1 id="form-title" class="form__title">Весь разговор в одном коротком резюме</h1>
    <p class="form__lead">
      Вставьте расшифровку созвона или загрузите файл. Протоколист соберёт резюме и задачи с ответственными и
      сроками, если их назвали.
    </p>

    <form class="form__card" novalidate @submit.prevent="onSubmit">
      <div
        :class="['form__field', { 'form__field--dragging': dragging, 'form__field--shake': shake }]"
        @dragover="onDragOver"
        @dragleave="onDragLeave"
        @drop="onDrop"
        @animationend="shake = false"
      >
        <label :for="ids.text" class="form__label">Расшифровка разговора</label>
        <textarea
          :id="ids.text"
          ref="textarea"
          v-model="text"
          class="form__textarea"
          placeholder="Аня: Договорились выпустить первую версию в пятницу…"
          :aria-invalid="emptyHint || overLimit"
          :aria-describedby="`${ids.counter} ${ids.hint} ${ids.note}`"
          :disabled="busy"
        />
        <div v-if="dragging" class="form__drop" aria-hidden="true">Отпустите, чтобы загрузить</div>
      </div>

      <div class="form__status" aria-live="polite">
        <p v-if="emptyHint" :id="ids.hint" class="form__message form__message--error">
          Вставьте расшифровку разговора: поле пустое.
        </p>
        <p v-else-if="overLimit" :id="ids.hint" class="form__message form__message--error">
          Текст длиннее {{ fmt(maxChars) }} символов. Сократите его, чтобы отправить.
        </p>
        <p v-if="note" :id="ids.note" :class="['form__message', { 'form__message--error': note.bad }]">
          {{ note.text }}
        </p>
      </div>

      <div class="form__toolbar">
        <div class="form__tools">
          <AppButton variant="ghost" :disabled="busy" @click="insertExample">Вставить пример</AppButton>
          <AppButton variant="ghost" :disabled="busy" @click="fileInput?.click()"
            >Загрузить .txt / .vtt</AppButton
          >
          <input
            ref="fileInput"
            class="form__file"
            type="file"
            :accept="ACCEPT_ATTR"
            tabindex="-1"
            @change="onFileChange"
          />
        </div>
        <span :id="ids.counter" :class="['form__counter', { 'form__counter--over': overLimit }]">
          <span class="form__counter-sr">Символов: </span>{{ counterLabel }}
        </span>
      </div>

      <div class="form__footer">
        <div class="form__date">
          <label :for="ids.date" class="form__label form__label--inline"
            >Дата разговора (необязательно)</label
          >
          <input :id="ids.date" v-model="date" class="form__date-input" type="date" :disabled="busy" />
        </div>
        <AppButton variant="primary" type="submit" :disabled="submitDisabled">{{ submitLabel }}</AppButton>
      </div>
    </form>

    <p class="form__hints">
      До {{ fmt(maxChars) }} символов · Файлы .txt и .vtt · Ссылка на источник у каждого пункта
    </p>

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
  width: 100%;
  max-width: var(--width-form);
  margin: 0 auto;

  &__title {
    margin: 0;
    font-size: var(--text-display);
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.1;
  }

  &__lead {
    max-width: 620px;
    margin: var(--space-4) 0 var(--space-6);
    color: var(--color-text-secondary);
    font-size: var(--text-lg);
  }

  &__card {
    padding: var(--space-4);
    border-radius: var(--radius-xl);
    background: var(--color-surface);
    box-shadow: var(--shadow-card);
  }

  &__field {
    position: relative;

    &--shake {
      animation: form-shake 0.4s var(--ease-out);
    }
  }

  &__label {
    display: block;
    margin-bottom: var(--space-2);
    color: var(--color-text-secondary);
    font-size: var(--text-sm);
    font-weight: 500;

    &--inline {
      margin-bottom: var(--space-1);
    }
  }

  &__textarea {
    display: block;
    width: 100%;
    min-height: 340px;
    padding: var(--space-4);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    line-height: 1.6;
    resize: vertical;

    &::placeholder {
      color: var(--color-text-muted);
    }

    &[aria-invalid='true'] {
      border-color: var(--color-danger-text);
    }
  }

  &__drop {
    position: absolute;
    inset: 28px 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2px dashed var(--color-accent);
    border-radius: var(--radius-md);
    background: rgb(255 255 255 / 92%);
    color: var(--color-accent);
    font-weight: 600;
    pointer-events: none;
  }

  &__status {
    min-height: var(--space-2);
  }

  &__message {
    margin: var(--space-2) 0 0;
    color: var(--color-text-secondary);
    font-size: var(--text-sm);

    &--error {
      color: var(--color-danger-text);
    }
  }

  &__toolbar,
  &__footer {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
    margin-top: var(--space-3);
  }

  &__tools {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }

  &__file {
    display: none;
  }

  &__counter {
    color: var(--color-text-muted);
    font-size: var(--text-sm);
    font-variant-numeric: tabular-nums;

    &--over {
      color: var(--color-danger-text);
      font-weight: 600;
    }
  }

  &__counter-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  &__date {
    display: flex;
    flex-direction: column;
  }

  &__date-input {
    min-height: 44px;
    padding: 0 var(--space-3);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-sm);
    background: var(--color-surface);
  }

  &__hints {
    margin: var(--space-4) 0 0;
    color: var(--color-text-muted);
    font-size: var(--text-sm);
    text-align: center;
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
