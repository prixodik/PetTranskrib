<template>
  <header class="header">
    <div class="header__inner">
      <span class="header__logo">
        <svg class="header__mark" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="3" width="16" height="18" rx="4" />
          <path d="M8 9h8M8 13h8M8 17h5" />
        </svg>
        Протоколист
      </span>
      <span class="header__tagline">Резюме и задачи из расшифровки разговора</span>
    </div>
  </header>
</template>

<style lang="scss">
.header {
  &__inner {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    align-items: center;
    justify-content: space-between;
    max-width: var(--width-page);
    margin: 0 auto;
    padding: var(--space-5) 0;
  }

  &__logo {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    font-weight: 700;
  }

  &__mark {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: var(--color-accent);
    stroke-linecap: round;
    stroke-width: 1.8;
  }

  &__tagline {
    color: var(--color-text-muted);
    font-size: var(--text-sm);
  }
}
</style>
