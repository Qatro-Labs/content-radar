import type { components } from '@/types/api'

import { BRIEF_FORMAT_LABEL } from './briefView'
import { countLabel, outlierBadge, PLATFORM_LABEL } from './evidenceFormat'
import { formatUtcDay } from './format'

type Schemas = components['schemas']
type Weekday = Schemas['Weekday']

export const DAY_SHORT: Record<Weekday, string> = {
  mon: 'Lun',
  tue: 'Mar',
  wed: 'Mié',
  thu: 'Jue',
  fri: 'Vie',
  sat: 'Sáb',
  sun: 'Dom',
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
// «el tercer día»: el día que queda sin tema, contado entre los días de publicación de la marca.
const ORDINAL_DAY = ['primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo']

export const FREE_SLOT_TEXT = 'Libre · elige un tema abajo'
export const NO_TOPIC_SLOT_TEXT = 'Sin tema propuesto esta semana'
export const SIGN_IN_TO_PLAN = 'Inicia sesión como miembro del equipo para planear'

// Las fechas del contrato son `YYYY-MM-DD` sin zona: se leen a mano para que el huso del navegador
// no mueva el día.
function dayOfMonth(isoDate: string): number {
  return Number(isoDate.slice(8, 10))
}

function monthShort(isoDate: string): string {
  return MONTH_SHORT[Number(isoDate.slice(5, 7)) - 1] ?? ''
}

export function weekTitle(count: number): string {
  if (count === 0) return 'Esta semana ningún tema pasa el filtro'
  if (count === 1) return 'Tu tema de esta semana'
  return `Tus ${count} temas de esta semana`
}

export function weekRange(start: string, end: string): string {
  return `${dayOfMonth(start)} ${monthShort(start)} – ${dayOfMonth(end)} ${monthShort(end)}`
}

export function slotLabel(slot: Pick<Schemas['WeekSlot'], 'day' | 'format'>): string {
  return `${DAY_SHORT[slot.day]} · ${BRIEF_FORMAT_LABEL[slot.format]}`
}

export function dayButtonLabel(slot: Pick<Schemas['WeekSlot'], 'day' | 'date'>): string {
  return `${DAY_SHORT[slot.day]} ${dayOfMonth(slot.date)}`
}

export function filledCount(slots: readonly Schemas['WeekSlot'][]): string {
  const filled = slots.filter((s) => s.entry !== null).length
  return `${filled} de ${slots.length} días con tema`
}

// Spec §6.2: con menos temas que días se dice por qué, nunca se rellena (CLAUDE.md §2.3).
export function shortfallNote(picks: number, days: number): string | null {
  if (picks >= days) return null
  if (picks === 0) {
    return 'Solo proponemos temas que se pueden publicar ya o con un ángulo propio. Puedes llenar tus días desde Todos los temas.'
  }
  const missing = days - picks
  const passes = picks === 1 ? '1 tema pasa' : `${picks} temas pasan`
  const rest = missing === 1 ? `el ${ORDINAL_DAY[days - 1]} día` : `los otros ${missing} días`
  return `Esta semana solo ${passes} el filtro; ${rest} puedes elegir de Todos los temas.`
}

export function topicFigures(o: Pick<Schemas['Opportunity'], 'source_count' | 'outlier_count'>) {
  const sources = countLabel(o.source_count, 'fuente distinta', 'fuentes distintas')
  if (o.outlier_count === 0) return sources
  const outliers =
    o.outlier_count === 1
      ? '1 pieza rinde 3× más que lo normal'
      : `${o.outlier_count} piezas rinden 3× más que lo normal`
  return `${sources} · ${outliers}`
}

export function scheduledLabel(entry: Pick<Schemas['CalendarEntry'], 'day' | 'date'>): string {
  return `En calendario · ${dayButtonLabel(entry)}`
}

export interface FreeSlotText {
  text: string
  offersAllTopics: boolean
}

// Los primeros huecos libres esperan a los temas que aún no tienen día; los que sobran no tendrán
// tema propuesto y llevan a Todos los temas.
export function freeSlotTexts(freeSlots: number, unscheduledPicks: number): FreeSlotText[] {
  return Array.from({ length: freeSlots }, (_, index) =>
    index < unscheduledPicks
      ? { text: FREE_SLOT_TEXT, offersAllTopics: false }
      : { text: NO_TOPIC_SLOT_TEXT, offersAllTopics: true },
  )
}

export function evidenceLine(
  piece: Pick<Schemas['Evidence'], 'platform' | 'published_at' | 'is_outlier' | 'outlier_ratio'>,
): string {
  const parts = [PLATFORM_LABEL[piece.platform], formatUtcDay(piece.published_at)]
  const badge = outlierBadge(piece)
  if (badge !== null) parts.push(`rinde ${badge}`)
  return parts.join(' · ')
}

export type SlotKind = 'ready' | 'published' | 'preparing' | 'error' | 'undo' | 'free'

export interface SlotState {
  slot: Schemas['WeekSlot']
  kind: SlotKind
  label: string
  topic: string | null
  entry: Schemas['CalendarEntry'] | null
  message: string | null
  offersAllTopics: boolean
}

// Lo que la vista está haciendo y la API aún no refleja: el día que se está eligiendo, el brief que
// se reintenta y el tema que se quita (con su Deshacer).
export interface PendingWork {
  scheduling: { day: Weekday; topic: string } | null
  retryingEntryId: number | null
  removingEntryId: number | null
}

// Una entrada sin brief y sin error no debería quedar así; si queda, se ofrece reintentar.
export const BRIEF_NOT_READY = 'El brief no está listo.'

function entryKind(entry: Schemas['CalendarEntry'], pending: PendingWork): SlotKind {
  if (entry.id === pending.removingEntryId) return 'undo'
  if (entry.id === pending.retryingEntryId) return 'preparing'
  if (entry.status === 'published') return 'published'
  if (entry.status === 'brief_ready') return 'ready'
  return 'error'
}

export function slotStates(view: Schemas['WeekView'], pending: PendingWork): SlotState[] {
  const scheduling = pending.scheduling
  const isFree = (s: Schemas['WeekSlot']) => s.entry === null && s.day !== scheduling?.day
  const unscheduled = view.picks.filter((p) => p.entry_id === null).length
  const inFlight = scheduling === null ? 0 : 1
  const freeTexts = freeSlotTexts(view.slots.filter(isFree).length, unscheduled - inFlight)
  let freeIndex = 0
  return view.slots.map((slot): SlotState => {
    const base = { slot, label: slotLabel(slot), message: null, offersAllTopics: false }
    if (slot.entry !== null) {
      const kind = entryKind(slot.entry, pending)
      const message = kind === 'error' ? (slot.entry.brief_error ?? BRIEF_NOT_READY) : null
      return { ...base, kind, topic: slot.entry.topic, entry: slot.entry, message }
    }
    if (scheduling !== null && slot.day === scheduling.day) {
      return { ...base, kind: 'preparing', topic: scheduling.topic, entry: null }
    }
    const free = freeTexts[freeIndex++] ?? { text: FREE_SLOT_TEXT, offersAllTopics: false }
    return {
      ...base,
      kind: 'free',
      topic: null,
      entry: null,
      message: free.text,
      offersAllTopics: free.offersAllTopics,
    }
  })
}
