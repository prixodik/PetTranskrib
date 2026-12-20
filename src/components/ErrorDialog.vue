<script setup lang="ts">
import { computed } from 'vue';

import type { SummarizerError } from '../composables/useSummarizer';
import AppButton from './AppButton.vue';
import AppDialog from './AppDialog.vue';

const props = defineProps<{ error: SummarizerError | null; retryWaitSec: number }>();
const emit = defineEmits<{ retry: []; close: [] }>();

const TITLES: Partial<Record<SummarizerError['code'], string>> = {
  rate_limited: 'Слишком много запросов подряд',
  budget_exhausted: 'Лимит на сегодня исчерпан',
  too_long: 'Текст слишком длинный',
};
const title = computed(() => (props.error && TITLES[props.error.code]) || 'Не получилось обработать текст');
// Повтор бессмысленен, если сервер не примет тот же текст или лимит суток исчерпан.
const canRetry = computed(
  () => !!props.error && !['budget_exhausted', 'too_long', 'empty_text'].includes(props.error.code),
);
const open = computed({
  get: () => props.error !== null,
  set: (v: boolean) => {
    if (!v) emit('close');
  },
});
</script>

<template>
  <AppDialog v-model:open="open" :title="title" :description="error?.message">
    <p class="error-note">Ваш текст сохранён, вставлять заново не нужно.</p>
    <template #actions>
      <AppButton @click="emit('close')">Вернуться к тексту</AppButton>
      <AppButton v-if="canRetry" variant="primary" :disabled="retryWaitSec > 0" @click="emit('retry')">
        {{ retryWaitSec > 0 ? `Повторить через ${retryWaitSec} с` : 'Повторить' }}
      </AppButton>
    </template>
  </AppDialog>
</template>

<style lang="scss">
.error-note {
  margin: 0;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-success-bg);
  color: var(--color-success-text);
  font-size: var(--text-sm);
}
</style>
