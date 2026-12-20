<script setup lang="ts">
import {
  PhArrowRight,
  PhArrowUpRight,
  PhListChecks,
  PhMicrophone,
  PhSparkle,
  PhTextAlignLeft,
} from '@phosphor-icons/vue';

import AppAvatar from './AppAvatar.vue';
import AppButton from './AppButton.vue';
import AppChip from './AppChip.vue';
import AppEyebrow from './AppEyebrow.vue';
import AppSticker from './AppSticker.vue';

const emit = defineEmits<{ start: [] }>();

/** Демонстрация: реплики → текст с подсветками → задачи. Чистый CSS, цикл 14 с. */
const BUBBLES = [
  { who: 'Аня', text: 'Борис, проверишь форму на мобильных до среды?' },
  { who: 'Борис', text: 'Да, возьму' },
  { who: 'Лена', text: 'Демо для клиента подготовлю к вторнику' },
];
const CARDS = [
  { who: 'Борис', title: 'Проверить форму на мобильных', due: 'до среды' },
  { who: 'Лена', title: 'Подготовить демо для клиента', due: 'к вторнику' },
  { who: 'Аня', title: 'Согласовать бюджет', due: null },
];
</script>

<template>
  <section class="intro" aria-labelledby="intro-title">
    <AppSticker kind="badge" class="intro__sticker intro__sticker--badge" />
    <AppSticker kind="confetti" class="intro__sticker intro__sticker--confetti" />
    <AppSticker kind="bubble" class="intro__sticker intro__sticker--bubble" />
    <AppSticker kind="note" class="intro__sticker intro__sticker--note" />

    <div class="intro__head">
      <AppEyebrow :icon="PhSparkle">Расшифровка на входе, договорённости на выходе</AppEyebrow>
      <h1 id="intro-title" class="intro__title">
        Разговор становится <span class="intro__underline">задачами</span>
      </h1>
      <p class="intro__lead">
        Вставьте расшифровку созвона. Получите резюме и список, кто что делает и к какому сроку.
      </p>
      <AppButton variant="primary" go class="intro__cta" @click="emit('start')">Попробовать</AppButton>
    </div>

    <div class="intro__stage" aria-hidden="true">
      <div class="intro__phase intro__phase--talk">
        <div v-for="(b, i) in BUBBLES" :key="i" :class="['intro__bubble', `intro__bubble--${i}`]">
          <AppAvatar :name="b.who" />
          <span class="intro__bubble-text">
            <span class="intro__wave"
              ><i class="intro__bar" /><i class="intro__bar" /><i class="intro__bar" /><i class="intro__bar"
            /></span>
            {{ b.text }}
          </span>
        </div>
      </div>

      <div class="intro__phase intro__phase--text">
        <div class="intro__sheet">
          <p class="intro__line intro__line--0">
            <span class="intro__speaker">Аня</span>
            <span class="intro__mark intro__mark--assignee">Борис</span>,
            <span class="intro__mark intro__mark--quote">проверишь форму на мобильных</span>
            <span class="intro__mark intro__mark--due">до среды</span>?
          </p>
          <p class="intro__line intro__line--1"><span class="intro__speaker">Борис</span> Да, возьму.</p>
          <p class="intro__line intro__line--2">
            <span class="intro__speaker">Лена</span> Демо для клиента подготовлю
            <span class="intro__mark intro__mark--due">к вторнику</span>.
          </p>
        </div>
      </div>

      <div class="intro__phase intro__phase--tasks">
        <div v-for="(c, i) in CARDS" :key="i" :class="['intro__card', `intro__card--${i}`]">
          <AppAvatar :name="c.who" />
          <span class="intro__card-title">{{ c.title }}</span>
          <AppChip :kind="c.due ? 'due' : 'none'">{{ c.due ?? 'Срок не назван' }}</AppChip>
          <span class="intro__card-link"><PhArrowUpRight weight="duotone" :size="14" /></span>
        </div>
      </div>
    </div>

    <ol class="intro__steps" aria-label="Как это работает">
      <li class="intro__step intro__step--talk">
        <PhMicrophone weight="duotone" :size="18" aria-hidden="true" />Разговор
      </li>
      <li class="intro__arrow" aria-hidden="true"><PhArrowRight weight="duotone" :size="22" /></li>
      <li class="intro__step intro__step--text">
        <PhTextAlignLeft weight="duotone" :size="18" aria-hidden="true" />Текст
      </li>
      <li class="intro__arrow" aria-hidden="true"><PhArrowRight weight="duotone" :size="22" /></li>
      <li class="intro__step intro__step--tasks">
        <PhListChecks weight="duotone" :size="18" aria-hidden="true" />Задачи
      </li>
    </ol>
  </section>
</template>

<style lang="scss">
// Хронометраж из холста: три фазы по ~4,5 с в цикле 14 с.
$cycle: 14s;
$ease: cubic-bezier(0.22, 1, 0.36, 1);

.intro {
  position: relative;
  padding: var(--space-3) 0 var(--space-8);
  text-align: center;

  &__sticker {
    &--badge {
      top: 100px;
      left: 4%;
      transform: rotate(-12deg);
    }

    &--confetti {
      top: 340px;
      left: 0;
    }

    &--bubble {
      top: 80px;
      right: 6%;
    }

    &--note {
      top: 240px;
      right: 3%;
      transform: rotate(6deg);
    }
  }

  &__head {
    position: relative;
  }

  &__title {
    max-width: 960px;
    margin: 18px auto 0;
    font-family: var(--font-display);
    font-size: var(--text-display);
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
      bottom: -18px;
      left: 0;
      height: 16px;
      background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 260 16' preserveAspectRatio='none'%3E%3Cpath d='M2 10 C 22 0, 38 16, 58 8 S 98 2, 118 9 S 158 15, 178 7 S 232 3, 258 9' fill='none' stroke='%23F2762E' stroke-width='5' stroke-linecap='round'/%3E%3C/svg%3E")
        no-repeat center / 100% 100%;
      content: '';
    }
  }

  &__lead {
    max-width: 520px;
    margin: 28px auto 0;
    color: var(--color-text-secondary);
    font-size: var(--text-lg);
    line-height: 1.6;
  }

  &__cta {
    margin-top: 26px;
  }

  &__stage {
    position: relative;
    max-width: 760px;
    height: 270px;
    margin: var(--space-7) auto 0;
    text-align: left;
  }

  &__phase {
    position: absolute;
    inset: 0;

    &--talk {
      animation: intro-phase-a $cycle linear infinite both;
    }

    &--text {
      opacity: 0;
      animation: intro-phase-b $cycle linear infinite both;
    }

    &--tasks {
      opacity: 0;
      animation: intro-phase-c $cycle linear infinite both;
    }
  }

  &__bubble {
    position: absolute;
    display: flex;
    gap: var(--space-3);
    align-items: center;

    &--0 {
      top: 6px;
      left: 0;
      animation: intro-bubble-0 $cycle $ease infinite both;
    }

    &--1 {
      top: 86px;
      left: 120px;
      animation: intro-bubble-1 $cycle $ease infinite both;
    }

    &--2 {
      top: 166px;
      left: 10px;
      animation: intro-bubble-2 $cycle $ease infinite both;
    }
  }

  &__bubble-text {
    display: flex;
    gap: 14px;
    align-items: center;
    padding: 12px 18px;
    border: 1.5px solid var(--color-ink);
    border-radius: 20px;
    background: var(--color-surface);
    box-shadow: var(--shadow-hard);
    font-size: 16px;
  }

  &__wave {
    display: flex;
    gap: 3px;
    align-items: center;
  }

  &__bar {
    display: block;
    width: 3px;
    height: 18px;
    border-radius: 2px;
    background: var(--color-mandarin);
    transform-origin: center;
    animation: intro-wave 1s ease-in-out infinite;

    &:nth-child(2) {
      animation-delay: 0.2s;
    }

    &:nth-child(3) {
      animation-delay: 0.4s;
    }

    &:nth-child(4) {
      animation-delay: 0.1s;
    }
  }

  &__sheet {
    height: 100%;
    padding: var(--space-5) var(--space-6);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--shadow-card);
  }

  &__line {
    margin: 0;
    font-size: var(--text-lg);
    line-height: 32px;

    &--0 {
      animation: intro-line-0 $cycle $ease infinite both;
    }

    &--1 {
      animation: intro-line-1 $cycle $ease infinite both;
    }

    &--2 {
      animation: intro-line-2 $cycle $ease infinite both;
    }
  }

  &__speaker {
    margin-right: var(--space-2);
    color: var(--color-text-muted);
  }

  &__mark {
    padding: 0 0.14em;
    border-radius: 3px;
    background-position: 0 62%;
    background-repeat: no-repeat;
    background-size: 100% 88%;

    &--quote {
      background-image: linear-gradient(var(--color-mark-quote), var(--color-mark-quote));
      animation: intro-swipe-a $cycle $ease infinite both;
    }

    &--assignee {
      background-image: linear-gradient(var(--color-mark-assignee), var(--color-mark-assignee));
      animation: intro-swipe-a $cycle $ease infinite both;
    }

    &--due {
      background-image: linear-gradient(var(--color-mark-due), var(--color-mark-due));
      animation: intro-swipe-b $cycle $ease infinite both;
    }
  }

  &__card {
    display: flex;
    gap: 14px;
    align-items: center;
    margin-bottom: var(--space-3);
    padding: 14px 20px;
    border: 1px solid var(--color-border);
    border-radius: 20px;
    background: var(--color-surface);
    box-shadow: var(--shadow-card);

    &--0 {
      animation: intro-card-0 $cycle $ease infinite both;
    }

    &--1 {
      animation: intro-card-1 $cycle $ease infinite both;
    }

    &--2 {
      animation: intro-card-2 $cycle $ease infinite both;
    }
  }

  &__card-title {
    flex: 1;
    font-size: 16px;
    font-weight: 500;
  }

  &__card-link {
    display: grid;
    width: 32px;
    height: 32px;
    border: 1.5px solid var(--color-ink);
    border-radius: 50%;
    background: var(--color-surface);
    box-shadow: var(--shadow-hard-sm);
    color: var(--color-mandarin);
    place-items: center;
  }

  &__steps {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    justify-content: center;
    margin: 22px 0 0;
    padding: 0;
    list-style: none;
  }

  &__step {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    min-height: 38px;
    padding: 0 var(--space-4);
    border: 1.5px solid var(--color-ink);
    border-radius: var(--radius-pill);
    font-size: var(--text-sm);
    font-weight: 500;

    &--talk {
      animation: intro-step-a $cycle linear infinite both;
    }

    &--text {
      animation: intro-step-b $cycle linear infinite both;
    }

    &--tasks {
      animation: intro-step-c $cycle linear infinite both;
    }
  }

  &__arrow {
    display: flex;
    color: var(--color-mandarin);
  }

  @media (width <= 720px) {
    &__stage {
      height: 300px;
    }

    &__bubble {
      position: static;
      margin-bottom: var(--space-3);
    }

    &__bubble-text {
      font-size: var(--text-sm);
    }

    &__card {
      flex-wrap: wrap;
    }
  }

  // Уменьшение движения: сразу итог — карточки задач, без смены фаз.
  @media (prefers-reduced-motion: reduce) {
    &__phase,
    &__bubble,
    &__line,
    &__card,
    &__mark,
    &__bar,
    &__step {
      animation: none !important;
    }

    &__step--tasks {
      background: var(--color-ink);
      color: var(--color-text-on-ink);
    }

    &__phase--talk,
    &__phase--text {
      opacity: 0 !important;
    }

    &__phase--tasks {
      opacity: 1 !important;
    }
  }
}

@keyframes intro-phase-a {
  0%,
  30% {
    opacity: 1;
  }

  34%,
  100% {
    opacity: 0;
  }
}

@keyframes intro-phase-b {
  0%,
  31% {
    opacity: 0;
  }

  35%,
  63% {
    opacity: 1;
  }

  67%,
  100% {
    opacity: 0;
  }
}

@keyframes intro-phase-c {
  0%,
  64% {
    opacity: 0;
  }

  68%,
  97% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

@mixin rise($from, $in, $out, $gone, $dy) {
  0%,
  #{$from} {
    opacity: 0;
    transform: translateY($dy);
  }

  #{$in},
  #{$out} {
    opacity: 1;
    transform: none;
  }

  #{$gone},
  100% {
    opacity: 0;
    transform: translateY(-6px);
  }
}

@keyframes intro-bubble-0 {
  @include rise(2%, 5%, 30%, 32.5%, 14px);
}

@keyframes intro-bubble-1 {
  @include rise(9%, 12%, 30%, 32.5%, 14px);
}

@keyframes intro-bubble-2 {
  @include rise(16%, 19%, 30%, 32.5%, 14px);
}

@keyframes intro-line-0 {
  @include rise(36%, 39%, 62%, 64.5%, 10px);
}

@keyframes intro-line-1 {
  @include rise(39%, 42%, 62%, 64.5%, 10px);
}

@keyframes intro-line-2 {
  @include rise(42%, 45%, 62%, 64.5%, 10px);
}

@keyframes intro-card-0 {
  @include rise(70%, 73%, 95%, 97.5%, 18px);
}

@keyframes intro-card-1 {
  @include rise(75%, 78%, 95%, 97.5%, 18px);
}

@keyframes intro-card-2 {
  @include rise(80%, 83%, 95%, 97.5%, 18px);
}

@keyframes intro-swipe-a {
  0%,
  38% {
    background-size: 0% 88%;
  }

  46%,
  100% {
    background-size: 100% 88%;
  }
}

@keyframes intro-swipe-b {
  0%,
  44% {
    background-size: 0% 88%;
  }

  52%,
  100% {
    background-size: 100% 88%;
  }
}

@keyframes intro-wave {
  0%,
  100% {
    transform: scaleY(0.35);
  }

  50% {
    transform: scaleY(1);
  }
}

@mixin step-on {
  background: var(--color-ink);
  color: var(--color-text-on-ink);
}

@mixin step-off {
  background: var(--color-surface);
  color: var(--color-text-muted);
}

@keyframes intro-step-a {
  0%,
  30% {
    @include step-on;
  }

  34%,
  100% {
    @include step-off;
  }
}

@keyframes intro-step-b {
  0%,
  34% {
    @include step-off;
  }

  36%,
  63% {
    @include step-on;
  }

  67%,
  100% {
    @include step-off;
  }
}

@keyframes intro-step-c {
  0%,
  67% {
    @include step-off;
  }

  69%,
  97% {
    @include step-on;
  }

  100% {
    @include step-off;
  }
}
</style>
