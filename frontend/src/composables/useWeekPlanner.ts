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
  // La entrada en su ventana de «Deshacer» y las que ya se están borrando: las dos se ven como
  // quitadas, pero solo la primera se puede deshacer.
  const undoEntryId = ref<number | null>(null)
  const deletingEntryIds = ref<number[]>([])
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
      undoEntryId: undoEntryId.value,
      removingEntryIds: [
        ...deletingEntryIds.value,
        ...(undoEntryId.value === null ? [] : [undoEntryId.value]),
      ],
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
    const entryId = undoEntryId.value
    if (entryId === null) return
    undoEntryId.value = null
    deletingEntryIds.value = [...deletingEntryIds.value, entryId]
    // `mutate` solo avisa al terminar la última llamada; cada borrado necesita su propio aviso. El
    // hueco sigue quitado hasta que la semana se recarga sin la entrada (onSettled de la mutación).
    unschedule
      .mutateAsync(entryId)
      .catch(() => undefined)
      .finally(() => {
        deletingEntryIds.value = deletingEntryIds.value.filter((id) => id !== entryId)
      })
  }

  function remove(entryId: number) {
    if (deletingEntryIds.value.includes(entryId)) return
    commitRemoval()
    undoEntryId.value = entryId
    removalTimer = setTimeout(commitRemoval, UNDO_WINDOW_MS)
  }

  function undo() {
    clearTimeout(removalTimer)
    undoEntryId.value = null
  }

  // Salir de la vista durante el Deshacer no deja el tema puesto por sorpresa.
  onBeforeUnmount(commitRemoval)

  return { pending, scheduleError, plan, retryBrief, remove, undo, removeError: unschedule.error }
}
