import { describe, expect, it } from 'vitest'

import {
  calendarWeekTitle,
  parseCalendarTab,
  rowDateLabel,
  rowsSummary,
  statusLabel,
} from '@/lib/calendarView'
import type { components } from '@/types/api'

type Schemas = components['schemas']

function entry(status: Schemas['EntryStatus']): Schemas['CalendarEntry'] {
  return { status } as Schemas['CalendarEntry']
}

describe('calendarView', () => {
  it.each([
    [null, 'Sin tema'],
    [entry('brief_pending'), 'Preparando brief'],
    [entry('brief_ready'), 'Brief listo'],
    [entry('published'), 'Publicada'],
  ])('statusLabel(%o) is %s', (value, label) => {
    expect(statusLabel(value)).toBe(label)
  })

  it.each([
    [{}, 'upcoming'],
    [{ tab: 'published' }, 'published'],
    [{ tab: 'all' }, 'all'],
    [{ tab: 'whatever' }, 'upcoming'],
  ])('parseCalendarTab(%o) is %s', (query, tab) => {
    expect(parseCalendarTab(query)).toBe(tab)
  })

  it('rowDateLabel names weekday, day and month', () => {
    expect(rowDateLabel({ day: 'wed', date: '2026-12-02' })).toBe('Mié 2 dic')
  })

  it('calendarWeekTitle spans the week even across months', () => {
    expect(calendarWeekTitle('2026-11-30')).toBe('Semana del 30 nov – 6 dic')
  })

  it('rowsSummary counts the rows with a topic', () => {
    const rows = [{ entry: entry('brief_ready') }, { entry: null }] as Schemas['CalendarRow'][]

    expect(rowsSummary(rows)).toBe('1 de 2 con tema')
  })
})
