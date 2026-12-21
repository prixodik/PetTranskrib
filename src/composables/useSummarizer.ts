import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue';

import { DEFAULT_MAX_INPUT_CHARS } from '../../shared/limits';
import type { SummarizeRequest, SummarizeResult } from '../../shared/schema';
import { checkTranscript, type TranscriptIssue } from '../../shared/transcriptCheck';
import { messageFor, postSummarize, SummarizeError, type ClientErrorCode } from '../lib/api';

export type Screen = 'intro' | 'form' | 'loading' | 'result';

export interface SummarizerError {
  code: ClientErrorCode;
  message: string;
}

export interface UseSummarizerOptions {
  request?: (body: SummarizeRequest) => Promise<SummarizeResult>;
  maxChars?: number;
}

export const EMPTY_HINT = 'Вставьте расшифровку разговора: поле пустое.';

/**
 * Состояние всего сценария: какой экран показан, что отправлено, чем закончилось.
 * Текст в поле не очищается ни при ошибке, ни при возврате к редактированию.
 */
export function useSummarizer({
  request = postSummarize,
  maxChars = DEFAULT_MAX_INPUT_CHARS,
}: UseSummarizerOptions = {}) {
  const screen = ref<Screen>('intro');
  const text = ref('');
  const conversationDate = ref('');
  const emptyHint = ref(false);
  /** Текст не прошёл проверку «похоже на разговор»: запрос не отправлен (решение 18). */
  const inputIssue = ref<TranscriptIssue | null>(null);
  watch(text, () => (inputIssue.value = null));
  const result = shallowRef<SummarizeResult | null>(null);
  /** Снимок отправленного: окно полного текста показывает именно его, а не текущее поле. */
  const sent = shallowRef<SummarizeRequest | null>(null);
  const error = shallowRef<SummarizerError | null>(null);
  const retryWaitSec = ref(0);

  const length = computed(() => text.value.length);
  const overLimit = computed(() => length.value > maxChars);
  const busy = computed(() => screen.value === 'loading');

  let timer: ReturnType<typeof setInterval> | undefined;
  function startRetryCountdown(sec: number) {
    clearInterval(timer);
    retryWaitSec.value = sec;
    timer = setInterval(() => {
      retryWaitSec.value = Math.max(0, retryWaitSec.value - 1);
      if (retryWaitSec.value === 0) clearInterval(timer);
    }, 1000);
  }
  onScopeDispose(() => clearInterval(timer));

  async function run(body: SummarizeRequest) {
    screen.value = 'loading';
    error.value = null;
    try {
      result.value = await request(body);
      sent.value = body;
      screen.value = 'result';
    } catch (err) {
      const e =
        err instanceof SummarizeError
          ? err
          : new SummarizeError('internal_error', messageFor('internal_error', null));
      error.value = { code: e.code, message: e.message };
      // Отсчёт нужен только для ограничения частоты; у budget_exhausted время до конца суток не для кнопки.
      if (e.code === 'rate_limited' && e.retryAfterSec) startRetryCountdown(e.retryAfterSec);
      screen.value = 'form';
    }
  }

  /** Возвращает false, если запрос не отправлен (пустое поле, превышение, уже идёт обработка). */
  function submit(): boolean {
    if (busy.value || retryWaitSec.value > 0) return false;
    if (text.value.trim() === '') {
      emptyHint.value = true;
      return false;
    }
    if (overLimit.value) return false;
    emptyHint.value = false;
    inputIssue.value = checkTranscript(text.value);
    if (inputIssue.value) return false;
    void run({ text: text.value, conversationDate: conversationDate.value || null });
    return true;
  }

  function retry(): boolean {
    return submit();
  }

  function dismissError() {
    error.value = null;
  }

  function setText(value: string) {
    text.value = value;
    if (value.trim() !== '') emptyHint.value = false;
  }

  /** «Попробовать» на первом экране. */
  function start() {
    screen.value = 'form';
  }

  /** Логотип: на первый экран; введённый текст сохраняется. */
  function goIntro() {
    if (!busy.value) screen.value = 'intro';
  }

  function editText() {
    screen.value = 'form';
  }

  function newConversation() {
    text.value = '';
    conversationDate.value = '';
    result.value = null;
    sent.value = null;
    error.value = null;
    emptyHint.value = false;
    inputIssue.value = null;
    screen.value = 'form';
  }

  return {
    screen,
    text,
    conversationDate,
    emptyHint,
    inputIssue,
    result,
    sent,
    error,
    retryWaitSec,
    length,
    overLimit,
    busy,
    maxChars,
    submit,
    retry,
    dismissError,
    setText,
    start,
    goIntro,
    editText,
    newConversation,
  };
}

export type Summarizer = ReturnType<typeof useSummarizer>;
