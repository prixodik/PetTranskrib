/**
 * Превращает WebVTT в обычный текст расшифровки.
 * Убирает заголовок, блоки NOTE/STYLE/REGION, номера реплик, таймкоды и теги;
 * голос `<v Имя>` превращается в префикс «Имя: ».
 */
export function vttToText(source: string): string {
  const lines = source
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n');
  const out: string[] = [];
  let skipBlock = false;
  // Заголовок WEBVTT вместе с метаданными идёт до первой пустой строки.
  let inHeader =
    lines
      .find((l) => l.trim() !== '')
      ?.trim()
      .startsWith('WEBVTT') ?? false;

  for (let i = 0; i < lines.length; i++) {
    const line = (lines[i] as string).trim();
    if (line === '') {
      skipBlock = false;
      inHeader = false;
      continue;
    }
    if (inHeader || skipBlock) continue;
    if (/^(NOTE|STYLE|REGION)\b/.test(line)) {
      skipBlock = true;
      continue;
    }
    if (line.includes('-->')) continue;
    // Идентификатор реплики: строка прямо перед таймкодом (номер или произвольный id).
    if (lines[i + 1]?.includes('-->')) continue;

    const text = line
      .replace(/<v(?:\.[^\s>]+)?\s+([^>]+)>/g, (_m, name: string) => `${name.trim()}: `)
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (text) out.push(text);
  }
  return out.join('\n');
}
