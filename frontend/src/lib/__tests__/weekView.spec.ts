import { describe, expect, it } from 'vitest'

import {
  evidenceLine,
  filledCount,
  freeSlotTexts,
  scheduledLabel,
  shortfallNote,
  slotLabel,
  slotStates,
  topicFigures,
  weekRange,
  weekTitle,
} from '@/lib/weekView'
import type { components } from '@/types/api'

type Schemas = components['schemas']

function slot(day: Schemas['Weekday'], date: string, entry: unknown = null): Schemas['WeekSlot'] {
  return {
    day,
    date,
    channel: 'instagram',
    format: 'carousel',
    entry: entry as Schemas['CalendarEntry'] | null,
  }
}

const ENTRY = { id: 1, day: 'mon', date: '2026-11-30' } as Schemas['CalendarEntry']

describe('weekView', () => {
  it.each([
    [3, 'Tus 3 temas de esta semana'],
    [1, 'Tu tema de esta semana'],
    [0, 'Esta semana ningún tema pasa el filtro'],
  ])('weekTitle(%i)', (count, title) => {
    expect(weekTitle(count)).toBe(title)
  })

  it('weekRange writes both days with their month', () => {
    expect(weekRange('2026-11-30', '2026-12-06')).toBe('30 nov – 6 dic')
  })

  it('slotLabel names the day and the format', () => {
    expect(slotLabel(slot('wed', '2026-12-02'))).toBe('Mié · Carrusel')
  })

  it('filledCount counts the days with a topic', () => {
    const slots = [
      slot('mon', '2026-11-30', ENTRY),
      slot('wed', '2026-12-02'),
      slot('fri', '2026-12-04'),
    ]

    expect(filledCount(slots)).toBe('1 de 3 días con tema')
  })

  it.each([
    [3, 3, null],
    [2, 3, 'Esta semana proponemos 2 temas; el tercer día puedes elegirlo de Todos los temas.'],
    [1, 3, 'Esta semana proponemos 1 tema; los otros 2 días puedes elegirlos de Todos los temas.'],
    [
      0,
      3,
      'Solo proponemos temas que se pueden publicar ya o con un ángulo propio. Puedes llenar tus días desde Todos los temas.',
    ],
  ])('shortfallNote with %i topics for %i days', (picks, days, note) => {
    expect(shortfallNote(picks, days)).toBe(note)
  })

  it('topicFigures gives sources and outliers in plain words', () => {
    expect(topicFigures({ source_count: 12, outlier_count: 2 })).toBe(
      '12 fuentes distintas · 2 piezas rinden 3× más que lo normal',
    )
    expect(topicFigures({ source_count: 1, outlier_count: 1 })).toBe(
      '1 fuente distinta · 1 pieza rinde 3× más que lo normal',
    )
  })

  it('topicFigures leaves out the outliers when there are none', () => {
    expect(topicFigures({ source_count: 4, outlier_count: 0 })).toBe('4 fuentes distintas')
  })

  it('scheduledLabel names the day and its date', () => {
    expect(scheduledLabel(ENTRY)).toBe('En calendario · Lun 30')
  })

  it('freeSlotTexts offers the topics left and says when a day has none', () => {
    expect(freeSlotTexts(3, 1)).toEqual([
      { text: 'Libre · elige un tema abajo', offersAllTopics: false },
      { text: 'Sin tema propuesto esta semana', offersAllTopics: true },
      { text: 'Sin tema propuesto esta semana', offersAllTopics: true },
    ])
  })

  it('evidenceLine gives platform, date and ratio only when it is an outlier', () => {
    const base = { platform: 'youtube' as const, published_at: '2026-11-28T10:00:00Z' }

    expect(evidenceLine({ ...base, is_outlier: true, outlier_ratio: 3.4 })).toBe(
      'YouTube · 28/11 · rinde 3,4×',
    )
    expect(evidenceLine({ ...base, is_outlier: null, outlier_ratio: null })).toBe('YouTube · 28/11')
  })

  it.each([
    [null, 'preparing'],
    ['No se pudo generar el brief; inténtalo de nuevo', 'error'],
  ])('a pending brief with error %o is %s', (briefError, kind) => {
    const pending = {
      ...ENTRY,
      status: 'brief_pending',
      brief_id: null,
      brief_error: briefError,
    } as Schemas['CalendarEntry']
    const view = {
      picks: [],
      slots: [slot('mon', '2026-11-30', pending)],
    } as unknown as Schemas['WeekView']
    const none = {
      scheduling: null,
      retryingEntryId: null,
      removingEntryIds: [],
      undoEntryId: null,
    }

    expect(slotStates(view, none)[0]!.kind).toBe(kind)
  })
})
