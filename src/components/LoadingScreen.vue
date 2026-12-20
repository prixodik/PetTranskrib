<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

const STEPS = ['Читаем расшифровку', 'Находим договорённости', 'Собираем задачи и ответственных'];
const step = ref(0);
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  timer = setInterval(() => (step.value = Math.min(step.value + 1, STEPS.length - 1)), 2600);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <section class="loading" role="status" aria-live="polite" aria-label="Обработка разговора">
    <div class="loading__indicator" aria-hidden="true">
      <span class="loading__orbit" />
    </div>
    <ol class="loading__steps">
      <li
        v-for="(label, i) in STEPS"
        :key="label"
        :class="['loading__step', { 'loading__step--done': i < step, 'loading__step--active': i === step }]"
        :aria-current="i === step ? 'step' : undefined"
      >
        {{ label }}
      </li>
    </ol>
  </section>
</template>

<style lang="scss">
.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--space-8) 0;
  text-align: center;

  &__indicator {
    position: relative;
    width: 88px;
    height: 88px;
    border-radius: 50%;
    background: var(--color-accent-soft);
    animation: loading-breathe 2.4s ease-in-out infinite;
  }

  &__orbit {
    position: absolute;
    inset: 0;
    animation: loading-orbit 1.6s linear infinite;

    &::after {
      position: absolute;
      top: -4px;
      left: calc(50% - 5px);
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--color-accent);
      content: '';
    }
  }

  &__steps {
    display: grid;
    gap: var(--space-2);
    margin: var(--space-6) 0 0;
    padding: 0;
    list-style: none;
  }

  &__step {
    color: var(--color-text-muted);
    font-size: var(--text-lg);
    transition: color var(--duration-base) var(--ease-out);

    &--done {
      color: var(--color-text-secondary);
    }

    &--active {
      color: var(--color-text);
      font-weight: 600;
    }
  }
}

@keyframes loading-breathe {
  50% {
    transform: scale(1.06);
  }
}

@keyframes loading-orbit {
  to {
    transform: rotate(360deg);
  }
}
</style>
