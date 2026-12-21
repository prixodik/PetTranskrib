import * as z from 'zod';

/** Календарная дата без времени и часового пояса. */
export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ожидается дата в формате ГГГГ-ММ-ДД');

// ---------- Запрос клиента ----------

export const SummarizeRequest = z.object({
  text: z.string(),
  conversationDate: IsoDate.nullish(),
});
export type SummarizeRequest = z.infer<typeof SummarizeRequest>;

// ---------- Ответ модели (структурированный вывод) ----------

/**
 * Как привязать срок к календарю. Модель только классифицирует формулировку,
 * дату считает код (server/dueDate.ts).
 */
export const DueResolution = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('weekday'),
    /** 1 = понедельник … 7 = воскресенье */
    weekday: z.number().int(),
    /** this_or_next: ближайший такой день после даты разговора; next: на следующей календарной неделе */
    week: z.enum(['this_or_next', 'next']),
  }),
  z.object({
    kind: z.literal('offset'),
    amount: z.number().int(),
    unit: z.enum(['day', 'week', 'month']),
  }),
  z.object({
    kind: z.literal('date'),
    day: z.number().int(),
    month: z.number().int(),
    year: z.number().int().nullable(),
  }),
  z.object({
    kind: z.literal('end_of'),
    unit: z.enum(['week', 'month']),
  }),
  z.object({ kind: z.literal('none') }),
]);
export type DueResolution = z.infer<typeof DueResolution>;

export const ModelSummaryPoint = z.object({
  text: z.string(),
  sourceQuote: z.string(),
});

export const ModelTask = z.object({
  title: z.string(),
  assignee: z.string().nullable(),
  assigneeQuote: z.string().nullable(),
  due: z.string().nullable(),
  dueQuote: z.string().nullable(),
  dueResolution: DueResolution,
  sourceQuote: z.string(),
});

export const ModelOutput = z.object({
  /** Заголовок разговора: суть итога в нескольких словах. */
  headline: z.string(),
  summary: z.array(ModelSummaryPoint),
  tasks: z.array(ModelTask),
});
export type ModelOutput = z.infer<typeof ModelOutput>;

// ---------- Ответ API клиенту ----------

/** Позиция фрагмента в отправленном тексте: [start, end) в UTF-16 единицах, как у String.slice. */
export const TextSpan = z.object({ start: z.number().int(), end: z.number().int() });
export type TextSpan = z.infer<typeof TextSpan>;

/** Фрагмент найден, не найден дословно, или его нет (например, исполнитель не назван). */
export const SpanRef = z.union([TextSpan, z.object({ notFound: z.literal(true) })]).nullable();
export type SpanRef = z.infer<typeof SpanRef>;

export const SummaryPoint = z.object({
  text: z.string(),
  source: SpanRef,
});
export type SummaryPoint = z.infer<typeof SummaryPoint>;

export const Task = z.object({
  title: z.string(),
  assignee: z.string().nullable(),
  due: z.string().nullable(),
  /** Календарная дата срока, если указана дата разговора и формулировку можно однозначно привязать. */
  dueDate: IsoDate.nullable(),
  source: SpanRef,
  assigneeSpan: SpanRef,
  dueSpan: SpanRef,
});
export type Task = z.infer<typeof Task>;

export const SummarizeResult = z.object({
  /** Может быть пустым: тогда интерфейс показывает «Итоги разговора». */
  headline: z.string(),
  summary: z.array(SummaryPoint),
  tasks: z.array(Task),
});
export type SummarizeResult = z.infer<typeof SummarizeResult>;

// ---------- Ошибки ----------

export const ERROR_CODES = [
  'invalid_input',
  'empty_text',
  'too_long',
  'too_short',
  'not_conversation',
  'method_not_allowed',
  'rate_limited',
  'budget_exhausted',
  'llm_bad_response',
  'llm_truncated',
  'llm_refused',
  'llm_unavailable',
  'timeout',
  'config_error',
  'internal_error',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const ApiError = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    retryAfterSec: z.number().int().optional(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;

export function isTextSpan(ref: SpanRef): ref is TextSpan {
  return ref !== null && 'start' in ref;
}
