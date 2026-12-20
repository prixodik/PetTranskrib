<script setup lang="ts">
defineEmits<{ home: [] }>();
</script>

<template>
  <header class="header">
    <button
      type="button"
      class="header__logo"
      aria-label="Протоколист, на первый экран"
      @click="$emit('home')"
    >
      <svg class="header__mark" viewBox="0 0 30 30" aria-hidden="true">
        <rect width="30" height="30" rx="10" class="header__mark-bg" />
        <rect x="7" y="8" width="11" height="3" rx="1.5" class="header__mark-line" />
        <rect
          x="7"
          y="13.5"
          width="16"
          height="3"
          rx="1.5"
          class="header__mark-line header__mark-line--accent"
        />
        <rect x="7" y="19" width="8" height="3" rx="1.5" class="header__mark-line" />
      </svg>
      <span class="header__name">Протоколист</span>
    </button>
  </header>
</template>

<style lang="scss">
.header {
  display: flex;
  align-items: center;
  max-width: calc(var(--width-page) + 2 * var(--gutter));
  min-height: 84px;
  margin: 0 auto;
  padding: 0 var(--gutter);

  &__logo {
    display: inline-flex;
    gap: 10px;
    align-items: center;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }

  &__mark {
    width: 30px;
    height: 30px;
  }

  &__mark-bg {
    fill: var(--color-ink);
  }

  &__mark-line {
    fill: var(--color-surface);

    &--accent {
      fill: var(--color-mandarin);
    }
  }

  &__name {
    font-family: var(--font-display);
    font-size: 18px;
    font-weight: 600;
    letter-spacing: -0.02em;
  }
}
</style>
