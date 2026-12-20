<script setup lang="ts">
import {
  PhArrowCounterClockwise,
  PhArrowUpRight,
  PhCalendarDots,
  PhChatsCircle,
  PhPencilSimple,
  PhTextAlignLeft,
  PhUsersThree,
} from '@phosphor-icons/vue';
import { computed, ref, shallowReactive } from 'vue';

import type { SummarizeRequest, SummarizeResult, Task } from '../../shared/schema';
import { isTextSpan } from '../../shared/schema';
import { countSpeakers, groupByAssignee, type TaskGroup, weekBoard } from '../lib/groups';
import { DEFAULT_HEADLINE, groupToMarkdown, NO_TASKS_TEXT } from '../lib/markdown';
import { plural } from '../lib/plural';
import AppButton from './AppButton.vue';
import AppEyebrow from './AppEyebrow.vue';
import AppSticker from './AppSticker.vue';
import ExportSection from './ExportSection.vue';
import SourceDialog, { type SourceTarget } from './SourceDialog.vue';
import TaskGroupCard from './TaskGroupCard.vue';
import WeekBoard from './WeekBoard.vue';

/** Модель вернула пустое резюме: вместо пустой карточки объясняем, почему пусто. */
const NOTHING_TO_SUMMARIZE = 'Резюмировать нечего: в тексте не нашлось содержательных договорённостей.';

const props = defineProps<{ result: SummarizeResult; sent: SummarizeRequest }>();
const emit = defineEmits<{ edit: []; reset: []; notify: [message: string, bad?: boolean] }>();

const sourceOpen = ref(false);
const target = ref<SourceTarget | null>(null);
/** Отметки «сделано»: только в памяти страницы, в экспорт не попадают. */
const done = shallowReactive(new Set<Task>());

const MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

const meta = computed(() => {
  const parts: string[] = [];
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(props.sent.conversationDate ?? '');
  if (m) parts.push(`Разговор от ${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`);
  const speakers = countSpeakers(props.sent.text);
  if (speakers) parts.push(plural(speakers, 'участник', 'участника', 'участников'));
  if (!parts.length)
    parts.push(
      props.result.tasks.length
        ? plural(props.result.tasks.length, 'задача', 'задачи', 'задач')
        : 'Задач нет',
    );
  return parts.join(' · ');
});

const headline = computed(() => props.result.headline.trim() || DEFAULT_HEADLINE);
const groups = computed(() => groupByAssignee(props.result.tasks));
const board = computed(() => weekBoard(props.result.tasks));

function openSource(next: SourceTarget) {
  target.value = next;
  sourceOpen.value = true;
}

function openTask(task: Task) {
  openSource({ label: task.title, quote: task.source, assignee: task.assigneeSpan, due: task.dueSpan });
}

function toggle(task: Task) {
  if (done.has(task)) done.delete(task);
  else done.add(task);
}

async function copyGroup(group: TaskGroup) {
  try {
    await navigator.clipboard.writeText(groupToMarkdown(group));
    emit('notify', 'Скопировано');
  } catch {
    emit('notify', 'Браузер не дал доступ к буферу обмена. Скачайте файл .md', true);
  }
}
</script>

<template>
  <section class="result" aria-labelledby="result-title">
    <header class="result__header">
      <div class="result__heading">
        <AppEyebrow :icon="PhChatsCircle">{{ meta }}</AppEyebrow>
        <h1 id="result-title" class="result__title" tabindex="-1">{{ headline }}</h1>
      </div>
      <div class="result__actions">
        <AppButton variant="ghost" :icon="PhTextAlignLeft" @click="openSource({ label: null, quote: null })">
          Полный текст
        </AppButton>
        <AppButton variant="ghost" :icon="PhPencilSimple" @click="emit('edit')">Изменить текст</AppButton>
        <AppButton :icon="PhArrowCounterClockwise" @click="emit('reset')">Новый разговор</AppButton>
      </div>
    </header>

    <section class="result__summary" aria-label="Резюме">
      <AppSticker kind="badge" class="result__sticker" />
      <span class="result__sticker-gap" aria-hidden="true" />
      <p v-if="result.summary.length === 0" class="result__nothing">{{ NOTHING_TO_SUMMARIZE }}</p>
      <ul v-else class="summary">
        <li v-for="(point, i) in result.summary" :key="i" class="summary__item">
          {{ point.text
          }}<button
            v-if="point.source"
            type="button"
            :class="['summary__link', { 'summary__link--miss': !isTextSpan(point.source) }]"
            :aria-label="
              isTextSpan(point.source)
                ? `Открыть в тексте: ${point.text}`
                : `Цитата не найдена дословно, открыть полный текст: ${point.text}`
            "
            :title="isTextSpan(point.source) ? 'Открыть в тексте' : 'Цитата не найдена дословно'"
            @click="openSource({ label: point.text, quote: point.source })"
          >
            <PhArrowUpRight weight="bold" :size="14" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </section>

    <section class="result__section" aria-labelledby="tasks-title">
      <div class="result__section-head">
        <span class="result__tile" aria-hidden="true"><PhUsersThree weight="duotone" :size="26" /></span>
        <div>
          <h2 id="tasks-title" class="result__section-title">Задачи по людям</h2>
          <p v-if="result.tasks.length" class="result__section-note">
            Сначала по исполнителям, в конце без исполнителя. У каждого списка своя кнопка копирования.
          </p>
        </div>
      </div>
      <p v-if="result.tasks.length === 0" class="result__empty">{{ NO_TASKS_TEXT }}</p>
      <div v-else class="result__groups">
        <TaskGroupCard
          v-for="(group, i) in groups"
          :key="group.assignee ?? '__none__'"
          :group="group"
          :done="done"
          :style="{ animationDelay: `${i * 70}ms` }"
          @copy="copyGroup(group)"
          @open="openTask"
          @toggle="toggle"
        />
      </div>
    </section>

    <section v-if="board" class="result__section" aria-labelledby="week-title">
      <div class="result__section-head">
        <span class="result__tile" aria-hidden="true"><PhCalendarDots weight="duotone" :size="26" /></span>
        <h2 id="week-title" class="result__section-title">Сроки на неделю</h2>
      </div>
      <WeekBoard :board="board" />
    </section>

    <ExportSection
      v-if="result.summary.length > 0 || result.tasks.length > 0"
      :result="result"
      @notify="(m, bad) => emit('notify', m, bad)"
    />

    <SourceDialog v-model:open="sourceOpen" :text="sent.text" :target="target" />
  </section>
</template>

<style lang="scss">
.result {
  width: 100%;
  max-width: var(--width-page);
  margin: 0 auto;

  &__header {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4) var(--space-5);
    align-items: flex-end;
    justify-content: space-between;
    margin-bottom: 44px;
  }

  &__heading {
    min-width: 0;
  }

  &__title {
    margin: 18px 0 0;
    font-family: var(--font-display);
    font-size: clamp(32px, 5vw, 46px);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.08;
    overflow-wrap: anywhere;

    &:focus {
      outline: none;
    }
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  &__summary {
    position: relative;
    margin-bottom: 56px;
    padding: 32px 40px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--shadow-card);
  }

  // Обтекание звезды: первые строки резюме огибают наклейку, остальные идут на всю ширину блока.
  &__sticker-gap {
    float: right;
    width: 104px;
    height: 56px;
    margin-left: var(--space-2);

    // Наклейки скрыты на узких экранах, место под них не резервируем.
    @media (width <= 900px) {
      display: none;
    }
  }

  &__nothing {
    margin: 0;
    color: var(--color-text-secondary);
    font-size: var(--text-lg);
  }

  &__sticker {
    position: absolute;
    top: -34px;
    right: 24px;
    transform: rotate(14deg);
  }

  &__section {
    margin-bottom: 56px;
  }

  &__section-head {
    display: flex;
    gap: 14px;
    align-items: center;
    margin-bottom: var(--space-5);
  }

  &__tile {
    display: grid;
    flex: none;
    width: 48px;
    height: 48px;
    border-radius: 16px;
    background: var(--color-ink);
    color: var(--color-mandarin);
    place-items: center;
  }

  &__section-title {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-h2);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.1;
  }

  &__section-note {
    margin: 4px 0 0;
    color: var(--color-text-muted);
    font-size: var(--text-sm);
  }

  &__empty {
    margin: 0;
    padding: 28px 32px;
    border: 1.5px dashed var(--color-border-dashed);
    border-radius: var(--radius-lg);
    color: var(--color-text-secondary);
    font-size: var(--text-lg);
  }

  &__groups {
    display: grid;
    gap: 20px;
  }

  @media (width <= 640px) {
    &__summary {
      padding: 24px 22px;
    }
  }
}

.summary {
  margin: 0;
  padding: 0;
  list-style: none;

  &__item {
    margin: 0 0 14px;
    color: var(--color-text-secondary);
    font-size: var(--text-lg);
    line-height: 1.65;
    text-wrap: pretty;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__link {
    display: inline-grid;
    width: 24px;
    height: 24px;
    margin-left: 8px;
    padding: 0;
    border: 1.5px solid var(--color-ink);
    border-radius: 50%;
    background: var(--color-surface);
    box-shadow: var(--shadow-hard-sm);
    color: var(--color-ink);
    vertical-align: 1px;
    cursor: pointer;
    place-items: center;
    transition:
      transform var(--duration-fast) var(--ease-out),
      background-color var(--duration-fast) var(--ease-out);

    &:hover {
      background: var(--color-mark-quote);
      transform: translateY(-1px);
    }

    &--miss {
      border-style: dashed;
      box-shadow: none;
      color: var(--color-text-muted);
    }
  }
}
</style>
