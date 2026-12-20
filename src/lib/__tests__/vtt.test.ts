import { describe, expect, it } from 'vitest';

import { vttToText } from '../vtt';

describe('vttToText', () => {
  it('убирает заголовок, номера, таймкоды и голосовые теги', () => {
    const vtt = [
      'WEBVTT',
      'Kind: captions',
      'Language: ru',
      '',
      '1',
      '00:00:01.000 --> 00:00:04.000',
      '<v Аня>Договорились выпустить первую версию в пятницу.',
      '',
      '2',
      '00:00:04.500 --> 00:00:07.000 align:start position:10%',
      '<v.loud Борис>Я проверю <b>форму</b>.</v>',
    ].join('\r\n');
    expect(vttToText(vtt)).toBe(
      'Аня: Договорились выпустить первую версию в пятницу.\nБорис: Я проверю форму.',
    );
  });

  it('пропускает блоки NOTE, STYLE и REGION целиком', () => {
    const vtt = `WEBVTT

NOTE это комментарий
на две строки

STYLE
::cue { color: red }

REGION
id:fred

00:01.000 --> 00:02.000
Текст реплики`;
    expect(vttToText(vtt)).toBe('Текст реплики');
  });

  it('формат Teams/Zoom: имя в теге, многострочная реплика, BOM и сущности', () => {
    const vtt = `\uFEFFWEBVTT

a1b2c3-0
00:00:00.000 --> 00:00:03.000
<v Кирилл Петров>Лимит длины &amp; ошибки
я добавлю</v>`;
    expect(vttToText(vtt)).toBe('Кирилл Петров: Лимит длины & ошибки\nя добавлю');
  });

  it('текст без заголовка WEBVTT не теряется', () => {
    expect(vttToText('Просто строка\nещё одна')).toBe('Просто строка\nещё одна');
  });
});
