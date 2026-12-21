import { describe, expect, it, vi } from 'vitest';

import { decodeBytes, FILE_MAX_BYTES, readTranscriptFile, type FileLike } from '../files';

const RU = 'Аня: подготовлю макет до пятницы.\nБорис: проверю форму.';

/** Windows-1251: А–я лежат в 0xC0–0xFF, «ё» 0xB8, «Ё» 0xA8. */
function toWin1251(text: string): Uint8Array {
  return Uint8Array.from(text, (ch) => {
    const code = ch.charCodeAt(0);
    if (code === 0x401) return 0xa8;
    if (code === 0x451) return 0xb8;
    return code >= 0x410 && code <= 0x44f ? code - 0x410 + 0xc0 : code;
  });
}

function toUtf16(text: string, bigEndian: boolean): Uint8Array {
  const out = new Uint8Array(2 + text.length * 2);
  out.set(bigEndian ? [0xfe, 0xff] : [0xff, 0xfe]);
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    out[2 + i * 2] = bigEndian ? c >> 8 : c & 0xff;
    out[3 + i * 2] = bigEndian ? c & 0xff : c >> 8;
  }
  return out;
}

function fileOf(name: string, bytes: Uint8Array, size = bytes.byteLength): FileLike {
  return { name, size, arrayBuffer: vi.fn(async () => bytes.buffer as ArrayBuffer) };
}

describe('decodeBytes', () => {
  it('UTF-8 читается как есть', () => {
    expect(decodeBytes(new TextEncoder().encode(RU))).toEqual({ text: RU, encoding: 'UTF-8' });
  });
  it('не UTF-8 читается как Windows-1251', () => {
    expect(decodeBytes(toWin1251(RU))).toEqual({ text: RU, encoding: 'Windows-1251' });
  });
  it('UTF-16 LE и BE определяются по метке', () => {
    expect(decodeBytes(toUtf16(RU, false))).toEqual({ text: RU, encoding: 'UTF-16' });
    expect(decodeBytes(toUtf16(RU, true))).toEqual({ text: RU, encoding: 'UTF-16' });
  });
});

describe('readTranscriptFile', () => {
  it('.txt в UTF-8: без заметки о кодировке, переносы строк приведены к \\n', async () => {
    const res = await readTranscriptFile(fileOf('a.txt', new TextEncoder().encode('Аня: да\r\nБорис: нет')));
    expect(res).toEqual({ ok: true, text: 'Аня: да\nБорис: нет', note: 'Загружен a.txt' });
  });

  it('.txt в Windows-1251: читаемый текст и заметка о кодировке', async () => {
    const res = await readTranscriptFile(fileOf('a.txt', toWin1251(RU)));
    expect(res).toMatchObject({ ok: true, text: RU });
    expect(res.ok && res.note).toBe('Загружен a.txt, кодировка определена как Windows-1251');
  });

  it('.vtt в UTF-16: таймкоды убираются, кодировка в заметке', async () => {
    const vtt = 'WEBVTT\n\n00:00:01.000 --> 00:00:03.000\n<v Аня>Привет</v>\n';
    const res = await readTranscriptFile(fileOf('a.vtt', toUtf16(vtt, false)));
    expect(res.ok && res.text).toContain('Аня: Привет');
    expect(res.ok && res.text).not.toContain('-->');
    expect(res.ok && res.note).toContain('UTF-16');
  });

  it('слишком большой файл отклоняется до чтения', async () => {
    const file = fileOf('big.txt', new Uint8Array(1), FILE_MAX_BYTES + 1);
    const res = await readTranscriptFile(file);
    expect(res).toEqual({ ok: false, message: 'Файл «big.txt» слишком большой: максимум 2 МБ' });
    expect(file.arrayBuffer).not.toHaveBeenCalled();
  });

  it('файл ровно в предел читается', async () => {
    const res = await readTranscriptFile(fileOf('ok.txt', new Uint8Array(1).fill(0x41), FILE_MAX_BYTES));
    expect(res.ok).toBe(true);
  });

  it('другой формат и ошибка чтения', async () => {
    expect(await readTranscriptFile(fileOf('a.pdf', new Uint8Array(1)))).toMatchObject({ ok: false });
    const broken: FileLike = {
      name: 'a.txt',
      size: 1,
      arrayBuffer: vi.fn().mockRejectedValue(new Error('x')),
    };
    expect(await readTranscriptFile(broken)).toEqual({
      ok: false,
      message: 'Не удалось прочитать файл «a.txt»',
    });
  });
});
