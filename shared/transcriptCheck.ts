/**
 * Дешёвая проверка «похоже на разговор» до вызова LLM (design.md, решение 18).
 * Одна функция для клиента и сервера. Это эвристика: она отсекает пару слов и набор символов,
 * но не доказывает, что текст — разговор.
 */
export type TranscriptIssue = 'too_short' | 'not_conversation';

/** Нужно больше этого числа слов. */
export const MIN_WORDS_EXCLUSIVE = 5;
const MIN_UNIQUE_WORDS = 4;
const MIN_LETTER_SHARE = 0.6;
const MIN_VOWEL_WORD_SHARE = 0.7;
const MAX_WORD_LETTERS = 40;

const WORD = /[\p{L}\p{N}]+/gu;
const LETTER = /\p{L}/u;
const VOWEL = /[аеёиоуыэюяaeiouy]/iu;

export function checkTranscript(text: string): TranscriptIssue | null {
  const words = (text.match(WORD) ?? []).filter((w) => LETTER.test(w));
  if (words.length <= MIN_WORDS_EXCLUSIVE) return 'too_short';

  const unique = new Set(words.map((w) => w.toLocaleLowerCase('ru-RU')));
  if (unique.size < MIN_UNIQUE_WORDS) return 'not_conversation';

  const visible = text.replace(/\s+/g, '');
  const letters = (visible.match(/\p{L}/gu) ?? []).length;
  if (letters / visible.length < MIN_LETTER_SHARE) return 'not_conversation';

  const lettersOnly = words.map((w) => w.replace(/\P{L}/gu, ''));
  if (lettersOnly.some((w) => w.length > MAX_WORD_LETTERS)) return 'not_conversation';

  const long = lettersOnly.filter((w) => w.length >= 3);
  if (long.length > 0) {
    const withVowel = long.filter((w) => VOWEL.test(w)).length;
    if (withVowel / long.length < MIN_VOWEL_WORD_SHARE) return 'not_conversation';
  }
  return null;
}
