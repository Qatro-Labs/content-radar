<script setup lang="ts">
import {
  BRIEF_FORMAT_LABEL,
  BRIEF_FORMATS,
  BRIEF_GOAL_LABEL,
  BRIEF_GOALS,
  BRIEF_PLATFORM_LABEL,
  BRIEF_PLATFORMS,
} from '@/lib/briefView'
import { publishingSummary, toggleDay, WEEKDAY_LABEL, WEEKDAYS } from '@/lib/brandProfile'
import type { components } from '@/types/api'

import { LABEL_CLASS, READ_VALUE_CLASS, SELECT_CLASS } from './brandClasses'

type Schemas = components['schemas']
type PublishingDay = Schemas['PublishingDay']
type Weekday = Schemas['Weekday']

defineProps<{ editable: boolean; error?: string }>()
const days = defineModel<PublishingDay[]>('days', { required: true })
const goal = defineModel<Schemas['BriefGoal']>('goal', { required: true })

function entryOf(day: Weekday): PublishingDay | undefined {
  return days.value.find((entry) => entry.day === day)
}

function patchDay(day: Weekday, patch: Partial<Omit<PublishingDay, 'day'>>) {
  days.value = days.value.map((entry) => (entry.day === day ? { ...entry, ...patch } : entry))
}

function selected(event: Event): string {
  return (event.target as HTMLSelectElement).value
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <span :class="LABEL_CLASS">Días de publicación</span>
    <!-- Propuesta B (29/11): los siete días siempre a la vista, cada uno con su interruptor, para
         que la lista no cambie de forma al marcar un día. -->
    <table v-if="editable" class="w-full border-collapse text-left">
      <thead>
        <tr
          class="border-b border-table-line text-[13px] font-medium text-muted-foreground max-sm:sr-only"
        >
          <th scope="col" class="w-40 pb-2 font-medium">Día</th>
          <th scope="col" class="pb-2 font-medium">Dónde</th>
          <th scope="col" class="pb-2 pl-3 font-medium">Formato</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="day in WEEKDAYS"
          :key="day"
          class="border-b border-table-line last:border-b-0 max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-x-3 max-sm:gap-y-2 max-sm:py-2.5 sm:h-[52px]"
        >
          <!-- En móvil la fila se parte: el día arriba y, si publicas, los dos desplegables debajo. -->
          <th
            scope="row"
            class="pr-3 text-left max-sm:pr-0"
            :class="entryOf(day) ? 'max-sm:basis-full' : 'max-sm:flex-1'"
          >
            <label
              class="flex cursor-pointer items-center gap-2.5 text-[15px]"
              :class="entryOf(day) ? 'font-semibold text-foreground' : 'font-medium text-ink-soft'"
            >
              <input
                type="checkbox"
                role="switch"
                class="peer sr-only"
                :checked="entryOf(day) !== undefined"
                @change="days = toggleDay(days, day)"
              />
              <span
                aria-hidden="true"
                class="relative inline-block h-[22px] w-9 shrink-0 rounded-full bg-secondary-hover transition-colors duration-150 ease-out peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 after:absolute after:top-[3px] after:left-[3px] after:size-4 after:rounded-full after:bg-card after:transition-transform after:duration-150 after:ease-out peer-checked:after:translate-x-[14px] peer-checked:after:bg-signal motion-reduce:transition-none motion-reduce:after:transition-none"
              />
              {{ WEEKDAY_LABEL[day] }}
            </label>
          </th>
          <template v-if="entryOf(day)">
            <td class="py-1.5 max-sm:min-w-0 max-sm:flex-1 max-sm:py-0">
              <select
                :class="SELECT_CLASS"
                class="w-full"
                :aria-label="`Dónde publicas el ${WEEKDAY_LABEL[day].toLowerCase()}`"
                :value="entryOf(day)?.channel"
                @change="patchDay(day, { channel: selected($event) as PublishingDay['channel'] })"
              >
                <option v-for="channel in BRIEF_PLATFORMS" :key="channel" :value="channel">
                  {{ BRIEF_PLATFORM_LABEL[channel] }}
                </option>
              </select>
            </td>
            <td class="py-1.5 pl-3 max-sm:min-w-0 max-sm:flex-1 max-sm:py-0 max-sm:pl-0">
              <select
                :class="SELECT_CLASS"
                class="w-full"
                :aria-label="`Formato del ${WEEKDAY_LABEL[day].toLowerCase()}`"
                :value="entryOf(day)?.format"
                @change="patchDay(day, { format: selected($event) as PublishingDay['format'] })"
              >
                <option v-for="format in BRIEF_FORMATS" :key="format" :value="format">
                  {{ BRIEF_FORMAT_LABEL[format] }}
                </option>
              </select>
            </td>
          </template>
          <td v-else colspan="2" class="text-sm text-muted-foreground">No publicas</td>
        </tr>
      </tbody>
    </table>
    <p v-else :class="READ_VALUE_CLASS">{{ publishingSummary(days) }}</p>
    <p
      v-if="editable && error"
      id="brand-days-error"
      class="text-[13px] font-medium text-destructive"
    >
      {{ error }}
    </p>
  </div>

  <div class="flex flex-col gap-1.5">
    <label v-if="editable" for="brand-goal" :class="LABEL_CLASS">Objetivo</label>
    <span v-else :class="LABEL_CLASS">Objetivo</span>
    <select
      v-if="editable"
      id="brand-goal"
      :class="SELECT_CLASS"
      :value="goal"
      @change="goal = selected($event) as Schemas['BriefGoal']"
    >
      <option v-for="option in BRIEF_GOALS" :key="option" :value="option">
        {{ BRIEF_GOAL_LABEL[option] }}
      </option>
    </select>
    <p v-else :class="READ_VALUE_CLASS">{{ BRIEF_GOAL_LABEL[goal] }}</p>
  </div>
</template>
