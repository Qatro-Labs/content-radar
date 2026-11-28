import { computed, onBeforeUnmount, ref, toValue, type MaybeRefOrGetter } from 'vue'

import type { Schemas } from '@/api/client'
import { useRetryBrief, useScheduleTopic, useUnschedule } from '@/api/calendar'
import type { PendingWork } from '@/lib/weekView'

type Weekday = Schemas['Weekday']

// Lo que dura el «Deshacer» en el hueco antes de quitar el tema de verdad (DESIGN.md §9).
export const UNDO_WINDOW_MS = 6000

// Las acciones de la semana y lo que aún no ha llegado a la API. Quitar un tema espera a que pase
// el Deshacer: así deshacer no vuelve a escribir el brief con el LLM.
export function useWeekPlanner(view: MaybeRefOrGetter<Schemas['WeekView'] | undefined>) {
  const schedule = useScheduleTopic()
  const retry = useRetryBrief()
  const unschedule = useUnschedule()
  const removingEntryId = ref<number | null>(null)
  let removalTimer: ReturnType<typeof setTimeout> | undefined

  function topicOfPick(pickId: number): string {
    return toValue(view)?.picks.find((p) => p.id === pickId)?.opportunity.topic ?? ''
  }

  const pending = computed<PendingWork>(() => {
    const scheduling = schedule.isPending.value ? schedule.variables.value : undefined
    return {
      scheduling:
        scheduling?.pick_id != null
          ? { day: scheduling.day, topic: topicOfPick(scheduling.pick_id) }
          : null,
      retryingEntryId: retry.isPending.value ? (retry.variables.value ?? null) : null,
      removingEntryId: removingEntryId.value,
    }
  })

  const scheduleError = computed(() => {
    const error = schedule.error.value
    const pickId = schedule.variables.value?.pick_id
    return error === null || pickId == null ? null : { pickId, message: error.message }
  })

  function plan(pickId: number, day: Weekday) {
    schedule.mutate({ pick_id: pickId, day })
  }

  function retryBrief(entryId: number) {
    retry.mutate(entryId)
  }

  function commitRemoval() {
    clearTimeout(removalTimer)
    const entryId = removingEntryId.value
    if (entryId === null) return
    // El hueco sigue en «Deshacer» hasta que la semana se recarga sin la entrada.
    unschedule.mutate(entryId, { onSettled: () => (removingEntryId.value = null) })
  }

  function remove(entryId: number) {
    commitRemoval()
    removingEntryId.value = entryId
    removalTimer = setTimeout(commitRemoval, UNDO_WINDOW_MS)
  }

  function undo() {
    clearTimeout(removalTimer)
    removingEntryId.value = null
  }

  // Salir de la vista durante el Deshacer no deja el tema puesto por sorpresa.
  onBeforeUnmount(commitRemoval)

  return { pending, scheduleError, plan, retryBrief, remove, undo, removeError: unschedule.error }
}
