import { describe, expect, it } from 'vitest'

import { currentNavEntry, NAV_SHORTCUTS, NAV_VIEWS } from '@/lib/navigation'
import { AGENT_ANCHOR } from '@/lib/agentTargets'

describe('navigation', () => {
  it('has the five views of the content tool, in order', () => {
    expect(NAV_VIEWS.map((v) => v.label)).toEqual([
      'Esta semana',
      'Todos los temas',
      'Calendario',
      'Briefs',
      'Tu marca',
    ])
  })

  it('keeps Explorar and Crear as shortcuts apart from the views', () => {
    expect(NAV_SHORTCUTS.map((s) => s.label)).toEqual(['Lo que funciona', 'Crear brief'])
  })

  it('keeps the anchors Rad presses to reach the radar and Explorar', () => {
    expect(NAV_VIEWS.find((v) => v.label === 'Todos los temas')?.agentTarget).toBe(
      AGENT_ANCHOR.navRadar,
    )
    expect(NAV_SHORTCUTS.find((s) => s.label === 'Lo que funciona')?.agentTarget).toBe(
      AGENT_ANCHOR.navExplore,
    )
  })

  it.each([
    ['week', 'Esta semana'],
    ['topics', 'Todos los temas'],
    ['dossier', 'Todos los temas'],
    ['calendar', 'Calendario'],
    ['briefs', 'Briefs'],
    ['brand', 'Tu marca'],
    ['explore', 'Lo que funciona'],
    ['create', 'Crear brief'],
    ['login', null],
  ])('on %s the current entry is %s', (routeName, label) => {
    expect(currentNavEntry(routeName)?.label ?? null).toBe(label)
  })
})
