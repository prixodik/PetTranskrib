<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';

import { buildSegments, type Highlight, type HighlightKind } from '../../shared/highlight';
import { isTextSpan, type SpanRef } from '../../shared/schema';
import { PhQuotes, PhTextAlignLeft, PhUserCircle } from '@phosphor-icons/vue';

import AppChip from './AppChip.vue';
import AppDialog from './AppDialog.vue';

export interface SourceTarget {
  /** Заголовок окна: название задачи или пункт резюме; null — режим «Полный текст». */
  label: string | null;
  quote: SpanRef;
  assignee?: SpanRef;
  due?: SpanRef;
}

const props = defineProps<{ text: string; target: SourceTarget | null }>();
const open = defineModel<boolean>('open', { required: true });

const LEGEND: Record<HighlightKind, string> = { quote: 'Цитата', assignee: 'Кому', due: 'Срок' };
const LEGEND_ICON = { quote: PhQuotes, assignee: PhUserCircle, due: undefined } as const;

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
const title = computed(() => props.target?.label ?? 'Полный текст разговора');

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
  <AppDialog
    v-model:open="open"
    :title="title"
    size="lg"
    :eyebrow="target?.label ? 'Источник' : 'Расшифровка'"
    :eyebrow-icon="target?.label ? PhQuotes : PhTextAlignLeft"
  >
    <div class="source">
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
    <template v-if="legend.length" #footer>
      <ul class="source__legend" aria-label="Подсветка">
        <li class="source__legend-title" aria-hidden="true">Подсветка:</li>
        <li v-for="item in legend" :key="item.kind" class="source__legend-item">
          <AppChip :kind="item.kind" :icon="LEGEND_ICON[item.kind]">{{ item.label }}</AppChip>
        </li>
      </ul>
    </template>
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
    gap: 10px;
    align-items: center;
    margin: 0;
    padding: 0;
    color: var(--color-text-muted);
    font-size: var(--text-xs);
    list-style: none;
  }

  &__miss {
    margin: 0;
    padding: var(--space-3) var(--space-4);
    border: 1.5px dashed var(--color-border-dashed);
    border-radius: var(--radius-sm);
    color: var(--color-text-secondary);
    font-size: var(--text-sm);
  }

  &__text {
    flex: 1;
    min-height: 0;
    padding: 28px 32px;
    overflow-y: auto;
    border: 1px solid var(--color-border-soft);
    border-radius: var(--radius-md);
    background: var(--color-surface-muted);
    font-size: var(--text-lg);
    line-height: 30px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  &__mark {
    padding: 0 0.14em;
    border-radius: 3px;
    color: var(--color-ink);

    &--quote {
      background: var(--color-mark-quote);
    }

    &--assignee {
      background: var(--color-mark-assignee);
    }

    &--due {
      background: var(--color-mark-due);
    }

    &--hit {
      animation: source-hit 1.2s var(--ease-out) 0.3s;
    }
  }
}

@keyframes source-hit {
  30% {
    box-shadow: 0 0 0 4px var(--color-mandarin);
  }
}
</style>
