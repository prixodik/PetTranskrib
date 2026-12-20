import { describe, expect, it } from 'vitest';

import { checkTranscript } from '../transcriptCheck';

describe('checkTranscript', () => {
  it('«ываа» и ровно пять слов — слишком мало', () => {
    expect(checkTranscript('ываа')).toBe('too_short');
    expect(checkTranscript('Аня подготовит макет к пятнице')).toBe('too_short');
    expect(checkTranscript('12 34 56 78 90 11 22')).toBe('too_short');
  });

  it('шесть осмысленных слов проходят', () => {
    expect(checkTranscript('Аня подготовит макет, Борис проверит форму')).toBeNull();
  });

  it('пример из задания проходит', () => {
    expect(
      checkTranscript(
        'Обсудили запуск. Аня подготовит макет. Борис проверит форму. Договорились выпустить первую версию в пятницу.',
      ),
    ).toBeNull();
  });

  it('повторы одного слова — не разговор', () => {
    expect(checkTranscript('ываа ываа ываа ываа ываа ываа ываа')).toBe('not_conversation');
    expect(checkTranscript('да нет да нет да нет да нет')).toBe('not_conversation');
  });

  it('символы вместо букв — не разговор', () => {
    expect(checkTranscript('а1 б2 в3 г4 д5 е6 !!!! ???? #### $$$$ %%%% ^^^^ &&&& ****')).toBe(
      'not_conversation',
    );
  });

  it('сочетания согласных — не разговор', () => {
    expect(checkTranscript('ршгнщ взкпт хзщшр ткпрн мнвбк сдфгх')).toBe('not_conversation');
  });

  it('слово длиннее 40 букв — не разговор', () => {
    expect(checkTranscript(`Аня сказала ${'ыва'.repeat(15)} и Борис ответил`)).toBe('not_conversation');
  });

  it('реплики разговора с именами проходят', () => {
    expect(checkTranscript('Аня: Привет.\nБорис: Привет, слышно нормально.\nАня: Начнём.')).toBeNull();
  });
});
