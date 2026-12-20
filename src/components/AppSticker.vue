<script setup lang="ts">
/**
 * Декоративные наклейки холста: чёрный контур и жёсткая тень. Только украшение (aria-hidden),
 * на узких экранах скрываются.
 */
defineProps<{ kind: 'badge' | 'bubble' | 'note' | 'confetti' }>();

// Зубчатый значок: 24 зубца по окружности (вместо 300 точек из холста).
const R_OUT = 44;
const R_IN = 38;
const TEETH = 24;
const badgePath =
  Array.from({ length: TEETH * 2 }, (_, i) => {
    const a = (Math.PI * i) / TEETH;
    const r = i % 2 === 0 ? R_OUT : R_IN;
    return `${i === 0 ? 'M' : 'L'}${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ') + 'Z';
</script>

<template>
  <span :class="['sticker', `sticker--${kind}`]" aria-hidden="true">
    <svg v-if="kind === 'badge'" class="sticker__svg" viewBox="-4 -4 112 112">
      <path :d="badgePath" transform="translate(5 6)" class="sticker__shadow" />
      <path :d="badgePath" class="sticker__fill sticker__fill--mandarin" />
      <path d="M50 30 L55 44 L70 50 L55 56 L50 70 L45 56 L30 50 L45 44Z" class="sticker__ink" />
    </svg>
    <svg v-else-if="kind === 'bubble'" class="sticker__svg" viewBox="0 0 120 110">
      <path
        d="M20 14h74a14 14 0 0 1 14 14v38a14 14 0 0 1-14 14H64L40 102V80H20A14 14 0 0 1 6 66V28A14 14 0 0 1 20 14Z"
        transform="translate(5 6)"
        class="sticker__shadow"
      />
      <path
        d="M20 14h74a14 14 0 0 1 14 14v38a14 14 0 0 1-14 14H64L40 102V80H20A14 14 0 0 1 6 66V28A14 14 0 0 1 20 14Z"
        class="sticker__fill sticker__fill--mint"
      />
      <g class="sticker__ink">
        <rect x="30" y="41" width="6" height="12" rx="3" />
        <rect x="43" y="34" width="6" height="26" rx="3" />
        <rect x="56" y="38" width="6" height="18" rx="3" />
        <rect x="69" y="31" width="6" height="32" rx="3" />
        <rect x="82" y="40" width="6" height="14" rx="3" />
      </g>
    </svg>
    <span v-else-if="kind === 'note'" class="sticker__note">
      <span v-for="(w, i) in ['100%', '60%', '75%']" :key="i" class="sticker__row">
        <span :class="['sticker__box', { 'sticker__box--done': i === 1 }]" />
        <span class="sticker__line" :style="{ width: w }" />
      </span>
    </span>
    <svg v-else class="sticker__svg" viewBox="0 0 150 120">
      <circle cx="14" cy="20" r="7" class="sticker__dot sticker__dot--mandarin" />
      <circle cx="110" cy="14" r="5" class="sticker__ink" />
      <path d="M60 40l8 14-16 0z" class="sticker__fill sticker__fill--mint" />
      <path d="M128 70h14M135 63v14" class="sticker__plus" />
      <rect
        x="20"
        y="80"
        width="14"
        height="14"
        rx="4"
        transform="rotate(20 27 87)"
        class="sticker__fill sticker__fill--pink"
      />
      <circle cx="90" cy="96" r="6" class="sticker__fill sticker__fill--yellow" />
    </svg>
  </span>
</template>

<style lang="scss">
.sticker {
  position: absolute;
  display: block;
  pointer-events: none;

  &--badge {
    width: 104px;
    height: 104px;
  }

  &--bubble {
    width: 117px;
    height: 108px;
  }

  &--confetti {
    width: 150px;
    height: 120px;
  }

  &__svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  &__shadow,
  &__ink {
    fill: var(--color-ink);
  }

  &__fill {
    stroke: var(--color-ink);
    stroke-linejoin: round;
    stroke-width: 2.5;

    &--mandarin {
      fill: var(--color-mandarin);
    }

    &--mint {
      fill: var(--color-mark-assignee);
    }

    &--pink {
      fill: var(--color-mark-due);
    }

    &--yellow {
      fill: var(--color-mark-quote);
    }
  }

  &__dot--mandarin {
    fill: var(--color-mandarin);
  }

  &__plus {
    stroke: var(--color-mandarin);
    stroke-linecap: round;
    stroke-width: 4;
  }

  &__note {
    display: grid;
    gap: var(--space-2);
    width: 150px;
    padding: 14px 16px;
    border: 2.5px solid var(--color-ink);
    border-radius: 14px;
    background: var(--color-mark-quote);
    box-shadow: var(--shadow-sticker);
  }

  &__row {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  &__box {
    flex: none;
    width: 16px;
    height: 16px;
    border: 2px solid var(--color-ink);
    border-radius: 5px;
    background: var(--color-surface);

    &--done {
      background: var(--color-mandarin);
    }
  }

  &__line {
    height: 5px;
    border-radius: 3px;
    background: var(--color-ink);
  }

  @media (width <= 900px) {
    display: none;
  }
}
</style>
