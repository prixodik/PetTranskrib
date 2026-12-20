import { formatDueDate } from '../../shared/dueDate';
import type { SummarizeResult, Task } from '../../shared/schema';
import { groupByAssignee, type TaskGroup } from './groups';

export const NO_TASKS_TEXT = 'В разговоре задачи не обсуждались.';
export const DEFAULT_HEADLINE = 'Итоги разговора';

/** «до четверга · чт, 24 декабря» или исходная формулировка. */
export function dueLabel(due: string, dueDate: string | null): string {
  return dueDate ? `${due} · ${formatDueDate(dueDate)}` : due;
}

function taskLine(task: Task): string {
  return `- ${task.title}${task.due ? ` (срок: ${dueLabel(task.due, task.dueDate)})` : ''}`;
}

/** Задачи одной группы: для кнопки «Копировать список». */
export function groupToMarkdown(group: TaskGroup): string {
  return [`### ${group.label}`, '', ...group.tasks.map(taskLine)].join('\n') + '\n';
}

/** Весь результат в Markdown для «Копировать всё» и «Скачать .md». Ссылки на источники не включаются. */
export function toMarkdown(result: SummarizeResult): string {
  const lines: string[] = [`# ${result.headline || DEFAULT_HEADLINE}`, '', '## Резюме', ''];
  for (const point of result.summary) lines.push(`- ${point.text}`);
  lines.push('', '## Задачи', '');
  if (result.tasks.length === 0) {
    lines.push(NO_TASKS_TEXT, '');
  } else {
    for (const group of groupByAssignee(result.tasks)) lines.push(groupToMarkdown(group));
  }
  return lines.join('\n').replace(/\n+$/, '') + '\n';
}

/** protocolist-YYYY-MM-DD.md по местной дате пользователя. */
export function exportFileName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `protocolist-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.md`;
}
