import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { useAuth } from '@/composables/useAuth'

import { API_BASE_URL, api, type Schemas } from './client'
import { WEEK_KEY } from './week'

type CalendarEntry = Schemas['CalendarEntry']
type CalendarList = Schemas['CalendarList']
type CalendarTab = Schemas['CalendarTab']
type ScheduleRequest = Schemas['ScheduleRequest']

export const CALENDAR_KEY = ['calendar'] as const
const FALLBACK_MESSAGE = 'No se pudo guardar el cambio en el calendario.'

// 404 tema o día que ya no existe · 409 día ocupado o tema ya en el calendario · 422 día que la
// marca no publica · 429 cupo de briefs. La API explica cada uno en `detail`, para mostrar tal cual.
export class CalendarError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

// Un 422 de validación trae `detail` como lista de errores: ese no se muestra.
function detailOf(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('detail' in body)) return null
  return typeof body.detail === 'string' ? body.detail : null
}

function entryOrThrow(
  data: CalendarEntry | undefined,
  error: unknown,
  response: Response,
): CalendarEntry {
  if (data !== undefined) return data
  throw new CalendarError(response.status, detailOf(error) ?? FALLBACK_MESSAGE)
}

async function fetchCalendar(tab: CalendarTab): Promise<CalendarList> {
  const { data, error } = await api.GET('/api/v1/calendar', { params: { query: { tab } } })
  if (error !== undefined || data === undefined) throw new Error('GET /calendar falló')
  return data
}

export function useCalendar(tab: MaybeRefOrGetter<CalendarTab>) {
  const { email, isReady } = useAuth()
  return useQuery({
    queryKey: computed(() => [...CALENDAR_KEY, toValue(tab), email.value]),
    queryFn: () => fetchCalendar(toValue(tab)),
    enabled: isReady,
  })
}

export function calendarExportUrl(format: 'csv' | 'ics', tab: CalendarTab): string {
  return `${API_BASE_URL}/api/v1/calendar.${format}?tab=${tab}`
}

// Todo cambio en el calendario cambia también los huecos de la semana.
function useCalendarMutation<T>(mutationFn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    // Elegir día escribe un brief con el LLM: repetirlo solo gastaría cupo o chocaría con el 409.
    retry: false,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: WEEK_KEY }),
        queryClient.invalidateQueries({ queryKey: CALENDAR_KEY }),
      ]),
  })
}

export function useScheduleTopic() {
  return useCalendarMutation(async (body: ScheduleRequest) => {
    const { data, error, response } = await api.POST('/api/v1/calendar', { body })
    return entryOrThrow(data, error, response)
  })
}

export function useRetryBrief() {
  return useCalendarMutation(async (entryId: number) => {
    const { data, error, response } = await api.POST('/api/v1/calendar/{entry_id}/brief', {
      params: { path: { entry_id: entryId } },
    })
    return entryOrThrow(data, error, response)
  })
}

export function useMarkPublished() {
  return useCalendarMutation(async (input: { entryId: number; published: boolean }) => {
    const { data, error, response } = await api.PATCH('/api/v1/calendar/{entry_id}', {
      params: { path: { entry_id: input.entryId } },
      body: { published: input.published },
    })
    return entryOrThrow(data, error, response)
  })
}

export function useUnschedule() {
  return useCalendarMutation(async (entryId: number) => {
    const { error, response } = await api.DELETE('/api/v1/calendar/{entry_id}', {
      params: { path: { entry_id: entryId } },
    })
    if (error !== undefined) {
      throw new CalendarError(response.status, detailOf(error) ?? FALLBACK_MESSAGE)
    }
  })
}
