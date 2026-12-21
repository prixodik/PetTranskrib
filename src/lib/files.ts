import { vttToText } from './vtt';

export const ACCEPTED_EXTENSIONS = ['.txt', '.vtt'] as const;
export const ACCEPT_ATTR = '.txt,.vtt,text/plain,text/vtt';
/** Предел размера файла: с запасом больше 30 000 символов (до 4 байт на символ, `.vtt` с таймкодами тяжелее). */
export const FILE_MAX_BYTES = 2 * 1024 * 1024;

export type FileReadResult = { ok: true; text: string; note: string } | { ok: false; message: string };

/** Нужная часть File: так проще подставлять объект в тестах. */
export type FileLike = Pick<File, 'name' | 'size' | 'arrayBuffer'>;

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
}

export type DecodedBytes = { text: string; encoding: 'UTF-8' | 'UTF-16' | 'Windows-1251' };

/**
 * Порядок: метка UTF-16, затем строгий UTF-8, затем Windows-1251 (самая частая не-UTF-8 кодировка русских
 * `.txt`). Другие кодировки (KOI8-R, CP866) не определяются: текст может прочитаться с «кракозябрами».
 */
export function decodeBytes(bytes: Uint8Array): DecodedBytes {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { text: new TextDecoder('utf-16le').decode(bytes.subarray(2)), encoding: 'UTF-16' };
  }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { text: new TextDecoder('utf-16be').decode(bytes.subarray(2)), encoding: 'UTF-16' };
  }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), encoding: 'UTF-8' };
  } catch {
    return { text: new TextDecoder('windows-1251').decode(bytes), encoding: 'Windows-1251' };
  }
}

/** Читает .txt или .vtt; для .vtt убирает разметку. Длину текста проверяет вызывающий код. */
export async function readTranscriptFile(file: FileLike): Promise<FileReadResult> {
  const ext = extensionOf(file.name);
  if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(ext)) {
    return { ok: false, message: `Файл «${file.name}» не подходит: нужен .txt или .vtt` };
  }
  if (file.size > FILE_MAX_BYTES) {
    return {
      ok: false,
      message: `Файл «${file.name}» слишком большой: максимум ${FILE_MAX_BYTES / 1024 / 1024} МБ`,
    };
  }
  let decoded: DecodedBytes;
  try {
    decoded = decodeBytes(new Uint8Array(await file.arrayBuffer()));
  } catch {
    return { ok: false, message: `Не удалось прочитать файл «${file.name}»` };
  }
  const encodingNote = decoded.encoding === 'UTF-8' ? '' : `, кодировка определена как ${decoded.encoding}`;
  const raw = decoded.text.replace(/^\uFEFF/, '');
  if (ext === '.vtt') {
    return { ok: true, text: vttToText(raw), note: `Загружен ${file.name}, таймкоды убраны${encodingNote}` };
  }
  return {
    ok: true,
    text: raw.replace(/\r\n?/g, '\n'),
    note: `Загружен ${file.name}${encodingNote}`,
  };
}
