<script setup lang="ts">
import { PhCheckCircle, PhCircleDashed, PhSparkle } from '@phosphor-icons/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import AppEyebrow from './AppEyebrow.vue';
import AppSticker from './AppSticker.vue';

const props = defineProps<{ text: string }>();

/** Этапы показываются по таймеру: это оформление ожидания, а не реальный прогресс сервера. */
const STEPS = ['Текст получен', 'Нахожу, кому что поручили', 'Сверяю цитаты с текстом'];
const step = ref(1);
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  timer = setInterval(() => (step.value = Math.min(step.value + 1, STEPS.length - 1)), 3000);
});
onBeforeUnmount(() => clearInterval(timer));

/** Первые реплики отправленного текста: «Имя: реплика» делится на имя и текст. */
const preview = computed(() =>
  props.text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4)
    .map((line) => {
      const m = /^([^:]{1,40}):\s+(.*)$/.exec(line);
      return m ? { who: m[1], text: m[2] } : { who: null, text: line };
    }),
);
</script>

<template>
  <section class="loading" role="status" aria-live="polite" aria-labelledby="loading-title">
    <AppSticker kind="badge" class="loading__sticker" />
    <div class="loading__side">
      <AppEyebrow :icon="PhSparkle">Читаю разговор</AppEyebrow>
      <h1 id="loading-title" class="loading__title">Выделяю задачи и сроки</h1>
      <ol class="loading__steps">
        <li
          v-for="(label, i) in STEPS"
          :key="label"
          :class="[
            'loading__step',
            { 'loading__step--pending': i > step, 'loading__step--active': i === step },
          ]"
          :aria-current="i === step ? 'step' : undefined"
        >
          <component
            :is="i <= step ? PhCheckCircle : PhCircleDashed"
            class="loading__step-icon"
            weight="duotone"
            aria-hidden="true"
          />
          {{ label }}
        </li>
      </ol>
    </div>
    <div class="loading__sheet" aria-hidden="true">
      <p v-for="(line, i) in preview" :key="i" class="loading__line">
        <span v-if="line.who" class="loading__speaker">{{ line.who }}</span>{{ line.text }}
      </p>
      <span class="loading__scan" />
    </div>
  </section>
</template>

<style lang="scss">
.loading {
  position: relative;
  width: 100%;
  max-width: var(--width-page);
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-8);
  align-items: flex-start;
  padding-top: var(--space-5);

  &__sticker {
    right: -20px;
    bottom: -80px;
    width: 96px;
    height: 96px;
    transform: rotate(-10deg);
    animation: loading-spin 12s linear infinite;
  }

  &__side {
    flex: 0 1 380px;
    padding-top: var(--space-5);
  }

  &__title {
    margin: 18px 0 0;
    font-family: var(--font-display);
    font-size: clamp(26px, 3.4vw, 34px);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.1;
  }

  &__steps {
    display: grid;
    gap: var(--space-4);
    margin: 30px 0 0;
    padding: 0;
    list-style: none;
  }

  &__step {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    font-weight: 500;
    transition: color var(--duration-base) var(--ease-out);

    &--pending {
      color: var(--color-text-muted);
      font-weight: 400;
    }

    &--active .loading__step-icon {
      animation: loading-pulse 1.2s ease-in-out infinite;
    }
  }

  &__step-icon {
    flex: none;
    width: 22px;
    height: 22px;
    color: var(--color-mandarin);
  }

  &__sheet {
    position: relative;
    flex: 1 1 360px;
    min-height: 260px;
    padding: 28px 36px;
    overflow: hidden;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--shadow-card);
  }

  &__line {
    display: -webkit-box;
    margin: 0 0 10px;
    overflow: hidden;
    font-size: var(--text-lg);
    line-height: 30px;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &__speaker {
    margin-right: var(--space-3);
    color: var(--color-text-muted);
  }

  &__scan {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 64px;
    background: linear-gradient(transparent, rgb(255 224 138 / 55%), transparent);
    animation: loading-scan 2.4s var(--ease-out) infinite;
  }
}

@keyframes loading-scan {
  from {
    transform: translateY(-64px);
  }

  to {
    transform: translateY(300px);
  }
}

@keyframes loading-pulse {
  50% {
    transform: scale(1.15);
  }
}

@keyframes loading-spin {
  to {
    transform: rotate(350deg);
  }
}
</style>
