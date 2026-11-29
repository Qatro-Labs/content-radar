<script setup lang="ts">
import { Download } from '@lucide/vue'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { Schemas } from '@/api/client'
import { calendarExportUrl, useCalendar, useMarkPublished } from '@/api/calendar'
import { canEdit, useWorkspace } from '@/api/workspace'
import CalendarTable from '@/components/calendar/CalendarTable.vue'
import { SECONDARY_ON_CANVAS_CLASS } from '@/components/dossier/dossierClasses'
import ViewHeader from '@/components/layout/ViewHeader.vue'
import SkeletonBone from '@/components/ui-states/SkeletonBone.vue'
import { CALENDAR_TAB_PARAM, CALENDAR_TABS, parseCalendarTab } from '@/lib/calendarView'
import { cn } from '@/lib/utils'
import { RouteName } from '@/router'

const EMPTY_TEXT: Record<Schemas['CalendarTab'], string> = {
  upcoming: 'No hay nada programado desde hoy.',
  published: 'Todavía no marcaste ninguna pieza como publicada.',
  all: 'El calendario está vacío.',
}

const route = useRoute()
const router = useRouter()
const tab = computed(() => parseCalendarTab(route.query))
const calendarQuery = useCalendar(tab)
const workspaceQuery = useWorkspace()
const isMember = computed(() => canEdit(workspaceQuery.data.value))
const markPublished = useMarkPublished()
const savingEntryId = computed(() =>
  markPublished.isPending.value ? (markPublished.variables.value?.entryId ?? null) : null,
)
const weeks = computed(() => calendarQuery.data.value?.weeks ?? [])

function selectTab(next: Schemas['CalendarTab']) {
  router.replace({ query: { ...route.query, [CALENDAR_TAB_PARAM]: next } })
}

function setPublished(entryId: number, published: boolean) {
  markPublished.mutate({ entryId, published })
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-[1040px] flex-col gap-5 pt-5 pb-12">
    <ViewHeader title="Calendario">
      Lo que ya tiene día. Despliega una fila para ver el ángulo y abrir su brief.
    </ViewHeader>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex gap-1 rounded-[12px] bg-card p-1" role="group" aria-label="Qué mostrar">
        <button
          v-for="option in CALENDAR_TABS"
          :key="option.tab"
          type="button"
          :aria-pressed="tab === option.tab"
          :class="
            cn(
              'min-h-10 rounded-[9px] px-4 text-sm font-semibold transition-colors duration-150 ease-out',
              tab === option.tab ? 'bg-foreground text-background' : 'text-ink-soft hover:bg-muted',
            )
          "
          @click="selectTab(option.tab)"
        >
          {{ option.label }}
        </button>
      </div>
      <div class="flex gap-2">
        <a :href="calendarExportUrl('csv', tab)" download :class="SECONDARY_ON_CANVAS_CLASS">
          <Download class="size-4" aria-hidden="true" />
          Exportar CSV
        </a>
        <a :href="calendarExportUrl('ics', tab)" download :class="SECONDARY_ON_CANVAS_CLASS">
          <Download class="size-4" aria-hidden="true" />
          Exportar iCal
        </a>
      </div>
    </div>

    <p v-if="markPublished.error.value" role="alert" class="text-sm text-destructive">
      {{ markPublished.error.value.message }}
    </p>

    <div v-if="calendarQuery.isPending.value" class="flex flex-col gap-4" aria-busy="true">
      <SkeletonBone class="h-[200px] rounded-card" />
      <SkeletonBone class="h-[200px] rounded-card" />
    </div>
    <div v-else-if="calendarQuery.isError.value" class="flex flex-col items-start gap-3">
      <p role="alert" class="text-[15px] text-ink-soft">No se pudo cargar el calendario.</p>
      <button type="button" :class="SECONDARY_ON_CANVAS_CLASS" @click="calendarQuery.refetch()">
        Reintentar
      </button>
    </div>
    <p v-else-if="weeks.length === 0" class="text-[15px] text-ink-soft">
      {{ EMPTY_TEXT[tab] }}
      <RouterLink :to="{ name: RouteName.Week }" class="font-semibold text-foreground">
        Planear esta semana
      </RouterLink>
    </p>
    <CalendarTable
      v-for="week in weeks"
      v-else
      :key="week.week_start"
      :week="week"
      :can-edit="isMember"
      :saving-entry-id="savingEntryId"
      @set-published="setPublished"
    />
  </div>
</template>
