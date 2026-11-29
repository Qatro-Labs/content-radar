<script setup lang="ts">
import { computed, ref, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { Schemas } from '@/api/client'
import { useWeek } from '@/api/week'
import { SECONDARY_ON_CANVAS_CLASS } from '@/components/dossier/dossierClasses'
import SkeletonBone from '@/components/ui-states/SkeletonBone.vue'
import BriefSheet from '@/components/week/BriefSheet.vue'
import WeekAskRad from '@/components/week/WeekAskRad.vue'
import OtherTopicSearch from '@/components/week/OtherTopicSearch.vue'
import WeekStrip from '@/components/week/WeekStrip.vue'
import WeekTopicCard from '@/components/week/WeekTopicCard.vue'
import { useRadarAgent } from '@/composables/useRadarAgent'
import { useWeekPlanner } from '@/composables/useWeekPlanner'
import { LIST_ENTER_CLASS, staggerDelay } from '@/lib/motion'
import { WEEK_BRIEF_PARAM } from '@/lib/otherTopics'
import { filledCount, shortfallNote, slotStates, weekRange, weekTitle } from '@/lib/weekView'
import { RouteName } from '@/router'

const SKELETON_CARDS = 3

const route = useRoute()
const router = useRouter()
// D1 (28/11): el brief de un tema se prepara en un panel lateral; la URL dice cuál está abierto,
// para recargar o compartir la vista con el panel.
const briefTopicId = computed(() => {
  const value = route.query[WEEK_BRIEF_PARAM]
  return typeof value === 'string' && value ? value : null
})

// El panel sigue montado con el último tema al cerrarse, para que su salida se anime; un tema
// nuevo lo vuelve a montar (`:key`).
const sheetTopicId = ref<string | null>(null)
watch(
  briefTopicId,
  (id) => {
    if (id !== null) sheetTopicId.value = id
  },
  { immediate: true },
)

const briefPick = computed(
  () => view.value?.picks.find((p) => p.opportunity.id === sheetTopicId.value) ?? null,
)

function openBrief(id: string) {
  void router.push({ query: { ...route.query, [WEEK_BRIEF_PARAM]: id } })
}

function closeBrief() {
  const query = { ...route.query }
  delete query[WEEK_BRIEF_PARAM]
  void router.replace({ query })
}

const weekQuery = useWeek()
const view = computed(() => weekQuery.data.value)
const planner = useWeekPlanner(view)

const agent = useRadarAgent()
watchEffect(() => {
  agent.weekTopicIds.value = (view.value?.picks ?? []).map((pick) => pick.opportunity.id)
})

const states = computed(() => (view.value ? slotStates(view.value, planner.pending.value) : []))
const busyDays = computed(() => {
  const scheduling = planner.pending.value.scheduling
  return scheduling === null ? [] : [scheduling.day]
})
const entries = computed(() => {
  const all = [
    ...(view.value?.slots ?? []).map((s) => s.entry),
    ...(view.value?.extra_entries ?? []),
  ]
  return new Map(all.filter((e) => e !== null).map((e) => [e.pick_id, e]))
})
const subline = computed(() => {
  const current = view.value
  if (!current) return ''
  if (current.target_count === 0) return null
  return (
    shortfallNote(current.picks.length, current.target_count) ??
    `Publicas ${current.target_count} piezas por semana. Elige el día de cada tema y su brief queda listo.`
  )
})

function entryOf(pick: Schemas['WeekPick']): Schemas['CalendarEntry'] | null {
  return entries.value.get(pick.id) ?? null
}

function errorFor(pick: Schemas['WeekPick']): string | null {
  const error = planner.scheduleError.value
  return error?.pickId === pick.id ? error.message : null
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-[1040px] flex-col gap-5 pt-5 pb-12">
    <div v-if="weekQuery.isPending.value" class="flex flex-col gap-5" aria-busy="true">
      <SkeletonBone class="h-[72px] w-2/3 rounded-tile" />
      <SkeletonBone class="h-[160px] rounded-card" />
      <SkeletonBone v-for="card in SKELETON_CARDS" :key="card" class="h-[150px] rounded-card" />
    </div>

    <div v-else-if="weekQuery.isError.value || !view" class="flex flex-col items-start gap-3">
      <h1 class="font-display text-[32px] font-semibold tracking-[-0.02em]">Esta semana</h1>
      <p role="alert" class="text-[15px] text-ink-soft">
        No se pudo cargar la semana. Puede que todavía no haya temas analizados.
      </p>
      <button type="button" :class="SECONDARY_ON_CANVAS_CLASS" @click="weekQuery.refetch()">
        Reintentar
      </button>
    </div>

    <template v-else>
      <header class="flex flex-col gap-2">
        <span class="text-[13px] font-semibold text-ink-soft">
          Semana del {{ weekRange(view.week_start, view.week_end) }}
        </span>
        <h1
          class="font-display text-[clamp(2rem,4vw,2.5rem)] leading-[1.05] font-semibold tracking-[-0.02em]"
        >
          {{ weekTitle(view.picks.length) }}
        </h1>
        <p v-if="subline" class="text-[15px] text-ink-soft">{{ subline }}</p>
        <p v-else class="text-[15px] text-ink-soft">
          Tu marca no tiene días de publicación.
          <RouterLink :to="{ name: RouteName.Brand }" class="font-semibold text-foreground">
            Añádelos en Tu marca
          </RouterLink>
          para planear la semana.
        </p>
      </header>

      <WeekAskRad v-if="agent.canAsk && view.picks.length > 0" @ask="agent.askFromPage" />

      <WeekStrip
        v-if="view.slots.length > 0"
        :states="states"
        :summary="filledCount(view.slots)"
        :can-edit="view.can_edit"
        @retry="planner.retryBrief"
        @remove="planner.remove"
        @undo="planner.undo"
      />
      <p v-if="planner.removeError.value" role="alert" class="text-sm text-destructive">
        {{ planner.removeError.value.message }}
      </p>

      <WeekTopicCard
        v-for="(pick, index) in view.picks"
        :key="pick.id"
        :class="LIST_ENTER_CLASS"
        :style="{ animationDelay: staggerDelay(index) }"
        :pick="pick"
        :entry="entryOf(pick)"
        :slots="view.slots"
        :can-edit="view.can_edit"
        :busy-days="busyDays"
        :error="errorFor(pick)"
        @plan="(day) => planner.plan(pick.id, day)"
        @brief="openBrief(pick.opportunity.id)"
      />

      <OtherTopicSearch :week-ids="view.picks.map((p) => p.opportunity.id)" />

      <RouterLink
        :to="{ name: RouteName.Topics }"
        class="self-start py-3 text-[15px] font-semibold"
      >
        Ver los {{ view.total_topics }} temas en el Radar →
      </RouterLink>
    </template>

    <BriefSheet
      v-if="sheetTopicId"
      :key="sheetTopicId"
      :opportunity-id="sheetTopicId"
      :open="briefTopicId !== null"
      :pick="briefPick"
      @close="closeBrief"
    />
  </div>
</template>
