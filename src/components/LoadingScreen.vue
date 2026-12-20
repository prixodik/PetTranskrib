<script setup lang="ts">
import { PhCheck, PhHourglassMedium } from '@phosphor-icons/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import AppEyebrow from './AppEyebrow.vue';
import AppSticker from './AppSticker.vue';

const props = defineProps<{ text: string }>();

/**
 * Этапы и полоса идут по таймеру: сервер не сообщает реальный прогресс, это оформление ожидания.
 * Полоса приближается к 90 % и не доходит до конца, пока не придёт ответ; последний этап остаётся активным.
 */
const STEPS = [
  { label: 'Читаю разговор', at: 0 },
  { label: 'Нахожу, кому что поручили', at: 4 },
  { label: 'Сверяю цитаты с текстом', at: 10 },
];
const elapsed = ref(0);
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  timer = setInterval(() => (elapsed.value += 1), 1000);
});
onBeforeUnmount(() => clearInterval(timer));

const step = computed(() => STEPS.reduce((acc, s, i) => (elapsed.value >= s.at ? i : acc), 0));
/** 90 % · (1 − e^(−t/18)): быстро в начале, затем медленнее. */
const progress = computed(() => Math.round(90 * (1 - Math.exp(-elapsed.value / 18))));

/** Первые реплики отправленного текста: «Имя: реплика» делится на имя и текст. */
const preview = computed(() =>
  props.text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 5)
    .map((line) => {
      const m = /^([^:]{1,40}):\s+(.*)$/.exec(line);
      return m ? { who: m[1], text: m[2] } : { who: null, text: line };
    }),
);
</script>

<template>
  <section class="loading" aria-labelledby="loading-title">
    <AppSticker kind="badge" class="loading__sticker" />
    <div class="loading__side">
      <AppEyebrow :icon="PhHourglassMedium">Обработка · {{ elapsed }} с</AppEyebrow>
      <h1 id="loading-title" class="loading__title">Обрабатываю разговор</h1>
      <p class="loading__lead">
        Ищу договорённости, исполнителей и сроки. Текст уже получен, ничего нажимать не нужно.
      </p>

      <div
        class="loading__bar"
        role="progressbar"
        aria-label="Обработка разговора"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="progress"
        :aria-valuetext="STEPS[step]!.label"
      >
        <span class="loading__fill" :style="{ width: `${Math.max(progress, 6)}%` }" />
      </div>

      <ol class="loading__steps" aria-live="polite">
        <li
          v-for="(s, i) in STEPS"
          :key="s.label"
          :class="[
            'loading__step',
            {
              'loading__step--done': i < step,
              'loading__step--active': i === step,
              'loading__step--pending': i > step,
            },
          ]"
          :aria-current="i === step ? 'step' : undefined"
        >
          <span class="loading__mark" aria-hidden="true">
            <PhCheck v-if="i < step" weight="bold" :size="14" />
          </span>
          <span class="loading__label">{{ s.label }}</span>
          <span class="loading__sr">{{ i < step ? ' — готово' : i === step ? ' — сейчас' : '' }}</span>
        </li>
      </ol>
    </div>

    <div class="loading__sheet" aria-hidden="true">
      <p v-for="(line, i) in preview" :key="i" class="loading__line" :style="{ '--i': i }">
        <span v-if="line.who" class="loading__speaker">{{ line.who }}</span>
        <span class="loading__text">{{ line.text }}</span>
      </p>
      <span class="loading__scan" />
    </div>
  </section>
</template>

<style lang="scss">
.loading {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
  gap: var(--space-8);
  align-items: start;
  width: 100%;
  max-width: var(--width-page);
  margin: 0 auto;
  padding-top: var(--space-5);

  &__sticker {
    z-index: 1;
    top: -10px;
    right: -18px;
    animation: loading-spin 9s linear infinite;
  }

  &__title {
    margin: 18px 0 0;
    font-family: var(--font-display);
    font-size: clamp(30px, 4vw, 42px);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.1;
  }

  &__lead {
    margin: var(--space-3) 0 0;
    color: var(--color-text-secondary);
    font-size: var(--text-md);
    line-height: 1.6;
  }

  &__bar {
    position: relative;
    height: 14px;
    margin-top: var(--space-6);
    overflow: hidden;
    border: 1.5px solid var(--color-ink);
    border-radius: var(--radius-pill);
    background: var(--color-surface);
  }

  &__fill {
    position: absolute;
    inset: 0 auto 0 0;
    border-radius: inherit;
    background: repeating-linear-gradient(
      -45deg,
      var(--color-mandarin) 0 10px,
      var(--color-mandarin-soft) 10px 20px
    );
    background-size: 28px 28px;
    transition: width 1s linear;
    animation: loading-stripes 0.8s linear infinite;
  }

  &__steps {
    display: grid;
    gap: var(--space-3);
    margin: var(--space-6) 0 0;
    padding: 0;
    list-style: none;
  }

  &__step {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    padding: 12px var(--space-4);
    border: 1.5px solid transparent;
    border-radius: var(--radius-md);
    font-size: var(--text-md);
    font-weight: 500;
    transition:
      background-color var(--duration-base) var(--ease-out),
      border-color var(--duration-base) var(--ease-out);

    &--active {
      border-color: var(--color-ink);
      background: var(--color-surface);
      box-shadow: var(--shadow-hard-sm);
    }

    &--pending {
      color: var(--color-text-muted);
    }
  }

  &__mark {
    display: grid;
    flex: none;
    width: 24px;
    height: 24px;
    border: 2px dashed var(--color-border-dashed);
    border-radius: 50%;
    place-items: center;
  }

  &__step--done &__mark {
    border: 0;
    background: var(--color-ink);
    color: var(--color-mandarin);
    animation: loading-pop var(--duration-base) var(--ease-pop);
  }

  &__step--active &__mark {
    border: 3px solid var(--color-mark-quote);
    border-top-color: var(--color-mandarin);
    animation: loading-spin 0.9s linear infinite;
  }

  &__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  &__sheet {
    position: relative;
    padding: 28px 32px;
    overflow: hidden;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--shadow-card);
  }

  &__line {
    margin: 0 0 10px;
    font-size: var(--text-md);
    line-height: 1.7;
  }

  &__speaker {
    margin-right: 10px;
    color: var(--color-text-muted);
  }

  &__text {
    padding: 1px 2px;
    border-radius: 3px;
    box-decoration-break: clone;
    background: linear-gradient(var(--color-mark-quote), var(--color-mark-quote)) no-repeat 0 60% / 0% 90%;
    animation: loading-mark 7.5s var(--ease-out) infinite;
    animation-delay: calc(var(--i) * 1.2s);
  }

  &__scan {
    position: absolute;
    inset: 0 0 auto;
    height: 64px;
    background: linear-gradient(rgb(242 118 46 / 0%), rgb(242 118 46 / 14%));
    border-bottom: 2px solid var(--color-mandarin);
    animation: loading-scan 3s ease-in-out infinite alternate;
    pointer-events: none;
  }

  @media (width <= 900px) {
    grid-template-columns: 1fr;
    gap: var(--space-6);
  }

  @media (prefers-reduced-motion: reduce) {
    &__fill,
    &__sticker,
    &__scan,
    &__step--done &__mark,
    &__step--active &__mark {
      animation: none !important;
    }

    &__text {
      animation: none !important;
    }
  }
}

@keyframes loading-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes loading-stripes {
  to {
    background-position: 28px 0;
  }
}

@keyframes loading-pop {
  from {
    transform: scale(0.4);
  }
}

@keyframes loading-mark {
  0% {
    background-size: 0% 90%;
  }

  12%,
  70% {
    background-size: 100% 90%;
  }

  85%,
  100% {
    background-size: 0% 90%;
  }
}

@keyframes loading-scan {
  from {
    transform: translateY(-64px);
  }

  to {
    transform: translateY(260px);
  }
}
</style>
