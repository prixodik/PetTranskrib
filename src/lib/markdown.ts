import { formatDueDate } from '../../shared/dueDate';
import type { SummarizeResult } from '../../shared/schema';

export const NO_TASKS_TEXT = 'В разговоре задачи не обсуждались.';

/** Результат в Markdown для копирования и скачивания. Ссылки на источники не включаются. */
export function toMarkdown(result: SummarizeResult): string {
  const lines: string[] = ['# Итоги разговора', '', '## Резюме', ''];
  for (const point of result.summary) lines.push(`- ${point.text}`);
  lines.push('', '## Задачи', '');
  if (result.tasks.length === 0) {
    lines.push(NO_TASKS_TEXT);
  } else {
    result.tasks.forEach((task, i) => {
      const meta: string[] = [];
      if (task.assignee) meta.push(`ответственный: ${task.assignee}`);
      if (task.due) meta.push(`срок: ${dueLabel(task.due, task.dueDate)}`);
      lines.push(`${i + 1}. ${task.title}${meta.length ? ` (${meta.join('; ')})` : ''}`);
    });
  }
  return lines.join('\n') + '\n';
}

/** «до четверга · чт, 24 декабря» или исходная формулировка. */
export function dueLabel(due: string, dueDate: string | null): string {
  return dueDate ? `${due} · ${formatDueDate(dueDate)}` : due;
}

/** protocolist-YYYY-MM-DD.md по местной дате пользователя. */
export function exportFileName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `protocolist-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.md`;
}
