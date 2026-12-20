<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';

import { buildSegments, type Highlight, type HighlightKind } from '../../shared/highlight';
import { isTextSpan, type SpanRef } from '../../shared/schema';
import AppDialog from './AppDialog.vue';

export interface SourceTarget {
  /** Подпись в заголовке: «Задача: …» или «Резюме: …»; null — режим «Полный текст». */
  label: string | null;
  quote: SpanRef;
  assignee?: SpanRef;
  due?: SpanRef;
}

const props = defineProps<{ text: string; target: SourceTarget | null }>();
const open = defineModel<boolean>('open', { required: true });

const LEGEND: Record<HighlightKind, string> = { quote: 'Цитата', assignee: 'Кому поручено', due: 'Срок' };

const highlights = computed<Highlight[]>(() => {
  const t = props.target;
  if (!t || !isTextSpan(t.quote)) return [];
  const list: Highlight[] = [{ kind: 'quote', span: t.quote }];
  if (t.assignee && isTextSpan(t.assignee)) list.push({ kind: 'assignee', span: t.assignee });
  if (t.due && isTextSpan(t.due)) list.push({ kind: 'due', span: t.due });
  return list;
});
const legend = computed(() => highlights.value.map((h) => ({ kind: h.kind, label: LEGEND[h.kind] })));
const segments = computed(() => buildSegments(props.text, highlights.value));
const quoteStart = computed(() => highlights.value[0]?.span.start ?? -1);
const missing = computed(() => props.target?.label != null && highlights.value.length === 0);
const title = computed(() => (props.target?.label ? 'Где это сказано' : 'Полный текст разговора'));

const body = ref<HTMLElement | null>(null);
watch(open, async (isOpen) => {
  if (!isOpen || quoteStart.value < 0) return;
  await nextTick();
  // Окно открывается с анимацией; ждём кадр, чтобы прокрутка учитывала итоговую высоту.
  requestAnimationFrame(() => {
    const hit = body.value?.querySelector<HTMLElement>('[data-hit]');
    hit?.scrollIntoView?.({
      block: 'center',
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  });
});
</script>

<template>
  <AppDialog v-model:open="open" :title="title" :description="target?.label ?? undefined" size="lg">
    <div class="source">
      <ul v-if="legend.length" class="source__legend" aria-label="Обозначения">
        <li v-for="item in legend" :key="item.kind" class="source__legend-item">
          <span :class="['source__swatch', `source__swatch--${item.kind}`]" aria-hidden="true" />{{
            item.label
          }}
        </li>
      </ul>
      <p v-if="missing" class="source__miss" role="note">
        Этот фрагмент не удалось найти в тексте дословно: модель могла пересказать его своими словами. Ниже
        полный текст разговора.
      </p>
      <div ref="body" class="source__text" tabindex="0" aria-label="Текст разговора">
        <template v-for="seg in segments" :key="seg.start">
          <mark
            v-if="seg.kind"
            :class="[
              'source__mark',
              `source__mark--${seg.kind}`,
              { 'source__mark--hit': seg.start === quoteStart },
            ]"
            :data-hit="seg.start === quoteStart ? '' : undefined"
            >{{ seg.text }}</mark><template v-else>{{ seg.text }}</template>
        </template>
      </div>
    </div>
  </AppDialog>
</template>

<style lang="scss">
.source {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  height: 100%;

  &__legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4);
    margin: 0;
    padding: 0;
    color: var(--color-text-secondary);
    font-size: var(--text-sm);
    list-style: none;
  }

  &__legend-item {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
  }

  &__swatch {
    width: 14px;
    height: 14px;
    border-radius: 4px;

    &--quote {
      background: var(--color-mark-quote);
    }

    &--assignee {
      background: var(--color-mark-assignee);
    }

    &--due {
      background: var(--color-mark-due);
    }
  }

  &__miss {
    margin: 0;
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-sm);
    background: var(--color-chip-miss-bg);
    color: var(--color-chip-miss-text);
    font-size: var(--text-sm);
  }

  &__text {
    flex: 1;
    min-height: 0;
    padding: var(--space-4);
    overflow-y: auto;
    border-radius: var(--radius-md);
    background: var(--color-surface-muted);
    line-height: 1.7;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  &__mark {
    padding: 2px 0;
    border-radius: 4px;
    font-weight: 600;

    &--quote {
      background: var(--color-mark-quote);
      color: var(--color-mark-quote-text);
    }

    &--assignee {
      background: var(--color-mark-assignee);
      color: var(--color-mark-assignee-text);
    }

    &--due {
      background: var(--color-mark-due);
      color: var(--color-mark-due-text);
    }

    &--hit {
      animation: source-hit 1.2s var(--ease-out) 0.3s;
    }
  }
}

@keyframes source-hit {
  30% {
    box-shadow: 0 0 0 4px var(--color-mark-quote);
  }
}
</style>
