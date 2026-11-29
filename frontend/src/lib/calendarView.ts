import type { LocationQuery } from 'vue-router'

import type { components } from '@/types/api'

import { DAY_SHORT } from './weekView'

type Schemas = components['schemas']
type CalendarTab = Schemas['CalendarTab']

export const CALENDAR_TAB_PARAM = 'tab'
export const DEFAULT_CALENDAR_TAB: CalendarTab = 'upcoming'

export const CALENDAR_TABS: { tab: CalendarTab; label: string }[] = [
  { tab: 'upcoming', label: 'Próximas' },
  { tab: 'published', label: 'Publicadas' },
  { tab: 'all', label: 'Todas' },
]

const STATUS_LABEL: Record<Schemas['EntryStatus'], string> = {
  brief_pending: 'Preparando brief',
  brief_ready: 'Brief listo',
  published: 'Publicada',
}

const MONTH_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
]
const DAYS_TO_SUNDAY = 6

export function statusLabel(entry: Pick<Schemas['CalendarEntry'], 'status'> | null): string {
  return entry === null ? 'Sin tema' : STATUS_LABEL[entry.status]
}

export function parseCalendarTab(query: LocationQuery): CalendarTab {
  const value = query[CALENDAR_TAB_PARAM]
  return CALENDAR_TABS.find((t) => t.tab === value)?.tab ?? DEFAULT_CALENDAR_TAB
}

// Las fechas del contrato son `YYYY-MM-DD` sin zona: se leen en UTC para que el huso no mueva el día.
function dayAndMonth(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  return `${date.getUTCDate()} ${MONTH_SHORT[date.getUTCMonth()]}`
}

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function rowDateLabel(row: Pick<Schemas['CalendarRow'], 'day' | 'date'>): string {
  return `${DAY_SHORT[row.day]} ${dayAndMonth(row.date)}`
}

export function calendarWeekTitle(weekStart: string): string {
  return `Semana del ${dayAndMonth(weekStart)} – ${dayAndMonth(addDays(weekStart, DAYS_TO_SUNDAY))}`
}

export function rowsSummary(rows: readonly Pick<Schemas['CalendarRow'], 'entry'>[]): string {
  const filled = rows.filter((r) => r.entry !== null).length
  return `${filled} de ${rows.length} con tema`
}
