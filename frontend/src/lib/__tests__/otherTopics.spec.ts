import { describe, expect, it } from 'vitest'

import fixture from '@fixtures/opportunities.json'
import { NAV_SHORTCUTS, NAV_VIEWS } from '@/lib/navigation'
import { RouteName } from '@/router/routeNames'
import type { components } from '@/types/api'

import { isBareCreate, otherTopics, WEEK_BRIEF_PARAM } from '../otherTopics'

type Opportunity = components['schemas']['Opportunity']

const base = (fixture.opportunities as components['schemas']['OpportunityList']).items[0]!

function topics(names: string[]): Opportunity[] {
  return names.map((topic, i) => ({ ...base, id: `opp_${i}`, topic }))
}

const CYBER = 'Riesgos de ciberseguridad con IA para empresas'
const LIST = topics([
  'Preparación de empleados',
  'Agentes de compra',
  CYBER,
  'Funciones de ChatGPT para ventas',
  'IA para pequeños negocios',
  'Integración agéntica',
  'Ataques autónomos',
])

describe('otherTopics', () => {
  it('leaves out the week topics and keeps the ranking order', () => {
    const found = otherTopics(LIST, new Set(['opp_0', 'opp_1']), '')
    expect(found.map((t) => t.id)).toEqual(['opp_2', 'opp_3', 'opp_4', 'opp_5', 'opp_6'])
  })

  it('shows at most five topics', () => {
    expect(otherTopics(LIST, new Set(), '')).toHaveLength(5)
  })

  it.each(['ciber', 'CIBERSEGURIDAD', 'ciberseguridád'])(
    'finds a topic ignoring case and accents: %s',
    (text) => {
      expect(otherTopics(LIST, new Set(), text).map((t) => t.topic)).toEqual([CYBER])
    },
  )
})

describe('isBareCreate', () => {
  it('sends a bare /create to the week', () => {
    expect(isBareCreate({})).toBe(true)
  })

  it('needs a topic to write a new version of a saved brief', () => {
    expect(isBareCreate({ parent: '2' })).toBe(true)
  })

  it.each([[{ brief: '3' }], [{ opportunity: 'opp_1' }], [{ parent: '2', opportunity: 'opp_1' }]])(
    'keeps the studio for links that name a brief or a topic: %j',
    (query) => {
      expect(isBareCreate(query)).toBe(false)
    },
  )
})

describe('navigation', () => {
  it('has no separate entry to write a brief', () => {
    const names = [...NAV_VIEWS, ...NAV_SHORTCUTS].map((e) => e.name)
    expect(names).not.toContain(RouteName.Create)
  })

  it('opens a topic brief in the week through one query param', () => {
    expect(WEEK_BRIEF_PARAM).toBe('brief_topic')
  })
})
