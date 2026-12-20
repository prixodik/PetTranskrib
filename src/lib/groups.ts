import { parseIso, toIso } from '../../shared/dueDate';
import type { Task } from '../../shared/schema';

export const NO_ASSIGNEE = 'Без исполнителя';

export interface TaskGroup {
  /** Имя как его вернула модель (первое написание); null — задачи без исполнителя. */
  assignee: string | null;
  label: string;
  tasks: Task[];
}

const keyOf = (name: string) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru-RU');

/** Группы по исполнителю в порядке первого появления; «Без исполнителя» в конце. */
export function groupByAssignee(tasks: Task[]): TaskGroup[] {
  const groups = new Map<string, TaskGroup>();
  const orphans: Task[] = [];
  for (const task of tasks) {
    const name = task.assignee?.trim();
    if (!name) {
      orphans.push(task);
      continue;
    }
    const key = keyOf(name);
    const group = groups.get(key);
    if (group) group.tasks.push(task);
    else groups.set(key, { assignee: name, label: name, tasks: [task] });
  }
  const list = [...groups.values()];
  if (orphans.length) list.push({ assignee: null, label: NO_ASSIGNEE, tasks: orphans });
  return list;
}

export interface WeekDay {
  iso: string;
  /** «Пн» */
  weekday: string;
  /** 21 */
  day: number;
  tasks: Task[];
}

export interface WeekBoard {
  days: WeekDay[];
  /** Задачи с датой вне показанных дней. */
  outside: Task[];
  /** Задачи без календарной даты. */
  undated: Task[];
}

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт'];

/**
 * Рабочая неделя (пн–пт), на которую приходится самая ранняя рассчитанная дата.
 * null, если ни у одной задачи нет календарной даты.
 */
export function weekBoard(tasks: Task[]): WeekBoard | null {
  const dated = tasks.filter((t) => t.dueDate && parseIso(t.dueDate));
  if (dated.length === 0) return null;
  const earliest = dated.map((t) => t.dueDate as string).sort()[0] as string;
  const first = parseIso(earliest) as Date;
  // getUTCDay: 0 — воскресенье. Неделя начинается в понедельник.
  const shift = (first.getUTCDay() + 6) % 7;
  const monday = new Date(first.getTime() - shift * 86_400_000);
  const days: WeekDay[] = WEEKDAYS.map((weekday, i) => {
    const d = new Date(monday.getTime() + i * 86_400_000);
    return { iso: toIso(d), weekday, day: d.getUTCDate(), tasks: [] };
  });
  const byIso = new Map(days.map((d) => [d.iso, d]));
  const outside: Task[] = [];
  for (const task of dated) {
    const day = byIso.get(task.dueDate as string);
    if (day) day.tasks.push(task);
    else outside.push(task);
  }
  return { days, outside, undated: tasks.filter((t) => !dated.includes(t)) };
}

/**
 * Число участников по именам в начале реплик («Аня: …»). Эвристика:
 * считаются строки, где до двоеточия 1–3 слова с заглавной буквы. Меньше двух реплик с именами — null.
 */
export function countSpeakers(text: string): number | null {
  const names = new Set<string>();
  let lines = 0;
  for (const line of text.split('\n')) {
    const m = /^\s*([А-ЯЁA-Z][\p{L}-]*(?: [А-ЯЁA-Z][\p{L}-]*){0,2})\s*:\s+\S/u.exec(line);
    if (!m) continue;
    lines++;
    names.add(keyOf(m[1] as string));
  }
  return lines >= 2 ? names.size : null;
}
