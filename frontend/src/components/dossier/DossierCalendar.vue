<script setup lang="ts">
import { computed, ref } from 'vue'

import type { Schemas } from '@/api/client'
import { useScheduleTopic } from '@/api/calendar'
import { useWeek } from '@/api/week'
import DayPicker from '@/components/week/DayPicker.vue'
import { SAVED_BRIEF_PARAM } from '@/lib/savedBriefs'
import { scheduledLabel } from '@/lib/weekView'
import { RouteName } from '@/router'

import { SECONDARY_BUTTON_CLASS } from './dossierClasses'

const { opportunityId } = defineProps<{ opportunityId: string }>()

const ACTION_CLASS = 'min-h-[46px] w-full'

const weekQuery = useWeek()
const schedule = useScheduleTopic()
const isPickerOpen = ref(false)

const view = computed(() => weekQuery.data.value)
// Solo se mira la semana en curso: es la que se planea desde aquí.
const entry = computed(() => {
  const current = view.value
  if (!current) return null
  const all = [...current.slots.map((s) => s.entry), ...current.extra_entries]
  return all.find((e) => e !== null && e.opportunity_id === opportunityId) ?? null
})
const busyDays = computed(() =>
  schedule.isPending.value && schedule.variables.value ? [schedule.variables.value.day] : [],
)

function choose(day: Schemas['Weekday']) {
  isPickerOpen.value = false
  schedule.mutate({ opportunity_id: opportunityId, day })
}
</script>

<template>
  <template v-if="view && (view.can_edit || entry)">
    <template v-if="entry">
      <span
        class="inline-flex min-h-[46px] items-center justify-center rounded-[10px] bg-signal text-sm font-semibold text-signal-foreground"
      >
        {{ scheduledLabel(entry) }}
      </span>
      <RouterLink
        v-if="entry.brief_id !== null"
        :to="{ name: RouteName.Create, query: { [SAVED_BRIEF_PARAM]: String(entry.brief_id) } }"
        :class="[SECONDARY_BUTTON_CLASS, ACTION_CLASS]"
      >
        Abrir brief del calendario
      </RouterLink>
    </template>
    <p v-else-if="schedule.isPending.value" role="status" class="text-sm text-ink-soft">
      Preparando brief · suele tardar 10–20 s
    </p>
    <template v-else-if="view.slots.length > 0">
      <button
        type="button"
        :aria-expanded="isPickerOpen"
        :class="[SECONDARY_BUTTON_CLASS, ACTION_CLASS]"
        @click="isPickerOpen = !isPickerOpen"
      >
        + Calendario
      </button>
      <DayPicker v-if="isPickerOpen" :slots="view.slots" :busy-days="busyDays" @pick="choose" />
    </template>
    <p v-if="schedule.error.value" role="alert" class="text-sm text-destructive">
      {{ schedule.error.value.message }}
    </p>
  </template>
</template>
