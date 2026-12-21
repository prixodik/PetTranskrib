<script setup lang="ts">
import { PhLightning } from '@phosphor-icons/vue';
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
  llm_truncated: 'Разговор слишком большой',
  network: 'Сервис не ответил',
  client_timeout: 'Сервис не ответил',
  timeout: 'Сервис не ответил',
};
const title = computed(() => (props.error && TITLES[props.error.code]) || 'Не получилось обработать текст');
// Повтор бессмысленен, если сервер не примет тот же текст или лимит суток исчерпан.
const canRetry = computed(
  () => !!props.error && !['budget_exhausted', 'too_long', 'empty_text', 'llm_truncated'].includes(props.error.code),
);
const open = computed({
  get: () => props.error !== null,
  set: (v: boolean) => {
    if (!v) emit('close');
  },
});
</script>

<template>
  <AppDialog v-model:open="open" :title="title" :description="error?.message" :icon="PhLightning">
    <p class="error-note">Ваш текст сохранён, вводить его заново не нужно.</p>
    <template #actions>
      <AppButton v-if="canRetry" variant="primary" go :disabled="retryWaitSec > 0" @click="emit('retry')">
        {{ retryWaitSec > 0 ? `Повторить через ${retryWaitSec} с` : 'Повторить' }}
      </AppButton>
      <AppButton variant="ghost" class="error-note__back" @click="emit('close')"
        >Вернуться к тексту</AppButton
      >
    </template>
  </AppDialog>
</template>

<style lang="scss">
.error-note {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--text-md);
  line-height: 1.6;

  &__back {
    min-height: 44px;
  }
}
</style>
