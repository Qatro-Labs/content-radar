<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { ref } from 'vue'

import type { Schemas } from '@/api/client'
import {
  CARD_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
} from '@/components/dossier/dossierClasses'
import CollapsePanel from '@/components/ui-states/CollapsePanel.vue'
import { BRIEF_FORMAT_LABEL, BRIEF_PLATFORM_LABEL } from '@/lib/briefView'
import { calendarWeekTitle, rowDateLabel, rowsSummary, statusLabel } from '@/lib/calendarView'
import { SAVED_BRIEF_PARAM } from '@/lib/savedBriefs'
import { cn } from '@/lib/utils'
import { RouteName } from '@/router'

defineProps<{
  week: Schemas['CalendarWeek']
  canEdit: boolean
  // La entrada que se está marcando ahora: su botón espera a la API.
  savingEntryId: number | null
}>()

const emit = defineEmits<{ setPublished: [entryId: number, published: boolean] }>()

const openEntryId = ref<number | null>(null)

const STATUS_CLASS: Record<Schemas['EntryStatus'], string> = {
  brief_pending: 'bg-notice text-notice-foreground',
  brief_ready: 'bg-signal text-signal-foreground',
  published: 'bg-foreground text-background',
}

function toggle(entryId: number) {
  openEntryId.value = openEntryId.value === entryId ? null : entryId
}

function rowKey(row: Schemas['CalendarRow']): string {
  return row.entry ? `entry-${row.entry.id}` : `slot-${row.date}`
}
</script>

<template>
  <section
    :aria-label="calendarWeekTitle(week.week_start)"
    :class="cn(CARD_CLASS, 'flex-col gap-2 p-4')"
  >
    <div class="flex flex-wrap items-baseline justify-between gap-2 px-2">
      <h2 class="text-[17px] font-semibold">{{ calendarWeekTitle(week.week_start) }}</h2>
      <span class="text-[13px] text-muted-foreground">{{ rowsSummary(week.rows) }}</span>
    </div>

    <ul class="flex flex-col gap-1">
      <li v-for="row in week.rows" :key="rowKey(row)" class="flex flex-col">
        <component
          :is="row.entry ? 'button' : 'div'"
          :type="row.entry ? 'button' : undefined"
          :aria-expanded="row.entry ? openEntryId === row.entry.id : undefined"
          class="grid min-h-12 grid-cols-[88px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-[10px] px-2 py-2 text-left sm:grid-cols-[88px_minmax(0,1fr)_120px_96px_132px_20px]"
          :class="row.entry ? 'transition-colors duration-150 ease-out hover:bg-muted' : ''"
          @click="row.entry && toggle(row.entry.id)"
        >
          <span class="text-sm font-semibold">{{ rowDateLabel(row) }}</span>
          <span class="flex min-w-0 flex-col">
            <span v-if="row.entry" class="truncate text-[15px] font-medium">{{
              row.entry.topic
            }}</span>
            <RouterLink v-else :to="{ name: RouteName.Week }" class="text-sm font-semibold">
              Libre · elige uno en Esta semana
            </RouterLink>
            <span v-if="row.entry?.outside_profile" class="text-[13px] text-ink-soft">
              Ya no publicas este día
            </span>
          </span>
          <span class="hidden text-sm text-ink-soft sm:inline">{{
            BRIEF_FORMAT_LABEL[row.format]
          }}</span>
          <span class="hidden text-sm text-ink-soft sm:inline">{{
            BRIEF_PLATFORM_LABEL[row.channel]
          }}</span>
          <span
            v-if="row.entry"
            :class="
              cn(
                'justify-self-start rounded-full px-2.5 py-1 text-[13px] font-semibold',
                STATUS_CLASS[row.entry.status],
              )
            "
          >
            {{ statusLabel(row.entry) }}
          </span>
          <span
            v-else
            class="justify-self-start rounded-full bg-muted px-2.5 py-1 text-[13px] font-semibold text-muted-foreground"
          >
            {{ statusLabel(null) }}
          </span>
          <ChevronDown
            v-if="row.entry"
            class="hidden size-4 transition-transform duration-200 ease-out motion-reduce:transition-none sm:block"
            :class="{ 'rotate-180': openEntryId === row.entry.id }"
            aria-hidden="true"
          />
        </component>

        <CollapsePanel :open="row.entry !== null && openEntryId === row.entry.id">
          <div
            v-if="row.entry"
            class="mx-2 mb-2 flex flex-col gap-3 rounded-tile bg-muted px-4 py-3.5"
          >
            <div class="flex flex-col gap-1">
              <span class="text-[13px] font-semibold text-ink-soft">Ángulo</span>
              <p class="text-[15px]">{{ row.entry.angle ?? 'El brief aún no tiene ángulo.' }}</p>
            </div>
            <div v-if="row.entry.hook" class="flex flex-col gap-1">
              <span class="text-[13px] font-semibold text-ink-soft">Gancho</span>
              <p class="text-[15px]">{{ row.entry.hook }}</p>
            </div>
            <p v-if="row.entry.brief_error" class="text-sm text-destructive">
              {{ row.entry.brief_error }}
            </p>
            <div class="flex flex-wrap gap-2">
              <RouterLink
                v-if="row.entry.brief_id !== null"
                :to="{
                  name: RouteName.Create,
                  query: { [SAVED_BRIEF_PARAM]: String(row.entry.brief_id) },
                }"
                :class="PRIMARY_BUTTON_CLASS"
              >
                Abrir brief
              </RouterLink>
              <button
                v-if="canEdit && row.entry.status !== 'brief_pending'"
                type="button"
                :class="SECONDARY_BUTTON_CLASS"
                class="bg-card"
                :disabled="savingEntryId === row.entry.id"
                @click="emit('setPublished', row.entry.id, row.entry.status !== 'published')"
              >
                {{
                  row.entry.status === 'published'
                    ? 'Marcar como pendiente'
                    : 'Marcar como publicada'
                }}
              </button>
            </div>
          </div>
        </CollapsePanel>
      </li>
    </ul>
  </section>
</template>
