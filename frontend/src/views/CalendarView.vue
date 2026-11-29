<script setup lang="ts">
import { Download } from '@lucide/vue'
import { computed, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { Schemas } from '@/api/client'
import { calendarExportUrl, useCalendar, useMarkPublished } from '@/api/calendar'
import { canEdit, useWorkspace } from '@/api/workspace'
import CalendarTable from '@/components/calendar/CalendarTable.vue'
import {
  PRIMARY_BUTTON_CLASS,
  SECONDARY_ON_CANVAS_CLASS,
} from '@/components/dossier/dossierClasses'
import ViewHeader from '@/components/layout/ViewHeader.vue'
import RadEmptyState from '@/components/ui-states/RadEmptyState.vue'
import SkeletonBone from '@/components/ui-states/SkeletonBone.vue'
import { useSlidingPill } from '@/composables/useSlidingPill'
import { CALENDAR_TAB_PARAM, CALENDAR_TABS, parseCalendarTab } from '@/lib/calendarView'
import { LIST_ENTER_CLASS, staggerDelay } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { RouteName } from '@/router'

interface EmptyGuide {
  title: string
  text: string
  steps: readonly string[]
}

const PLAN_GUIDE = {
  text: 'Ponle día a un tema y aparecerá aquí con su brief.',
  steps: ['Abre Esta semana', 'Elige el día de un tema', 'Su brief queda listo aquí'],
}
const EMPTY_GUIDE: Record<Schemas['CalendarTab'], EmptyGuide> = {
  upcoming: { title: 'No hay nada programado desde hoy', ...PLAN_GUIDE },
  published: {
    title: 'Todavía no marcaste ninguna pieza como publicada',
    text: 'Así sabrás qué salió y qué sigue pendiente.',
    steps: [
      'Abre una fila en Próximas',
      'Pulsa «Marcar como publicada»',
      'La pieza pasa a esta lista',
    ],
  },
  all: { title: 'El calendario está vacío', ...PLAN_GUIDE },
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
const guide = computed(() => EMPTY_GUIDE[tab.value])

const { pillStyle } = useSlidingPill({
  group: useTemplateRef<HTMLElement>('tabs'),
  pill: useTemplateRef<HTMLElement>('pill'),
  activeSelector: '[aria-pressed="true"]',
  active: tab,
})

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
      <div
        ref="tabs"
        class="relative flex gap-1 rounded-[12px] bg-card p-1"
        role="group"
        aria-label="Qué mostrar"
      >
        <span
          ref="pill"
          aria-hidden="true"
          class="absolute origin-top-left rounded-[9px] bg-foreground"
          :style="pillStyle"
        />
        <button
          v-for="option in CALENDAR_TABS"
          :key="option.tab"
          type="button"
          :aria-pressed="tab === option.tab"
          :class="
            cn(
              'relative min-h-10 rounded-[9px] px-4 text-sm font-semibold transition-colors duration-150 ease-out',
              tab === option.tab ? 'text-background' : 'text-ink-soft hover:bg-muted',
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
    <RadEmptyState
      v-else-if="weeks.length === 0"
      :key="tab"
      :title="guide.title"
      :steps="guide.steps"
    >
      {{ guide.text }}
      <template #action>
        <button
          v-if="tab === 'published'"
          type="button"
          :class="PRIMARY_BUTTON_CLASS"
          @click="selectTab('upcoming')"
        >
          Ver próximas
        </button>
        <RouterLink v-else :to="{ name: RouteName.Week }" :class="PRIMARY_BUTTON_CLASS">
          Planear esta semana
        </RouterLink>
      </template>
    </RadEmptyState>
    <CalendarTable
      v-for="(week, index) in weeks"
      v-else
      :key="week.week_start"
      :class="LIST_ENTER_CLASS"
      :style="{ animationDelay: staggerDelay(index) }"
      :week="week"
      :can-edit="isMember"
      :saving-entry-id="savingEntryId"
      @set-published="setPublished"
    />
  </div>
</template>
