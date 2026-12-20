import { vttToText } from './vtt';

export const ACCEPTED_EXTENSIONS = ['.txt', '.vtt'] as const;
export const ACCEPT_ATTR = '.txt,.vtt,text/plain,text/vtt';

export type FileReadResult = { ok: true; text: string; note: string } | { ok: false; message: string };

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
}

/** Читает .txt или .vtt; для .vtt убирает разметку. Длину проверяет вызывающий код. */
export async function readTranscriptFile(file: File): Promise<FileReadResult> {
  const ext = extensionOf(file.name);
  if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(ext)) {
    return { ok: false, message: `Файл «${file.name}» не подходит: нужен .txt или .vtt` };
  }
  let raw: string;
  try {
    raw = await file.text();
  } catch {
    return { ok: false, message: `Не удалось прочитать файл «${file.name}»` };
  }
  if (ext === '.vtt') {
    return { ok: true, text: vttToText(raw), note: `Загружен ${file.name}, таймкоды убраны` };
  }
  return {
    ok: true,
    text: raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'),
    note: `Загружен ${file.name}`,
  };
}
