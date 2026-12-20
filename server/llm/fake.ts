import type { ModelOutput } from '../../shared/schema.js';
import { LlmError, type LlmProvider, type SummarizeInput } from './types.js';

/**
 * Детерминированный провайдер для автотестов и офлайн-демо. Сети не использует.
 * Специальные маркеры в тексте включают сценарии ошибок.
 */
export const FAKE_MARKERS = {
  badResponse: '[[fake:bad-response]]',
  unavailable: '[[fake:unavailable]]',
  timeout: '[[fake:timeout]]',
} as const;

export function createFakeProvider(): LlmProvider {
  return {
    name: 'fake',
    async summarize({ text }: SummarizeInput): Promise<ModelOutput> {
      if (text.includes(FAKE_MARKERS.badResponse))
        throw new LlmError('llm_bad_response', 'fake bad response');
      if (text.includes(FAKE_MARKERS.unavailable)) throw new LlmError('llm_unavailable', 'fake unavailable');
      if (text.includes(FAKE_MARKERS.timeout)) throw new LlmError('timeout', 'fake timeout');
      if (text.includes('Аня подготовит макет')) return TASK_EXAMPLE_OUTPUT;
      return {
        headline: 'Обмен новостями',
        summary: [
          {
            text: 'Участники обменялись новостями, договорённостей о задачах нет.',
            sourceQuote: firstWords(text),
          },
        ],
        tasks: [],
      };
    },
  };
}

function firstWords(text: string): string {
  return text.trim().split(/\s+/).slice(0, 6).join(' ');
}

/** Эталонный ответ на пример из тестового задания. */
export const TASK_EXAMPLE_OUTPUT: ModelOutput = {
  headline: 'Первая версия в пятницу',
  summary: [
    {
      text: 'Команда договорилась выпустить первую версию в пятницу.',
      sourceQuote: 'Договорились выпустить первую версию в пятницу',
    },
  ],
  tasks: [
    {
      title: 'Подготовить макет',
      assignee: 'Аня',
      assigneeQuote: 'Аня',
      due: null,
      dueQuote: null,
      dueResolution: { kind: 'none' },
      sourceQuote: 'Аня подготовит макет',
    },
    {
      title: 'Проверить форму',
      assignee: 'Борис',
      assigneeQuote: 'Борис',
      due: null,
      dueQuote: null,
      dueResolution: { kind: 'none' },
      sourceQuote: 'Борис проверит форму',
    },
  ],
};
