import { cleanup, fireEvent, render, screen, within } from '@testing-library/vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import fixture from '@fixtures/opportunities.json'
import { DEFAULT_BRIEF_OPTIONS } from '@/lib/briefView'
import type { components } from '@/types/api'

import BriefSheet from '../BriefSheet.vue'
import OtherTopicSearch from '../OtherTopicSearch.vue'

type Opportunity = components['schemas']['Opportunity']

const base = (fixture.opportunities as components['schemas']['OpportunityList']).items[0]!
const CYBER: Opportunity = {
  ...base,
  id: 'opp_cyber',
  topic: 'Riesgos de ciberseguridad con IA para empresas',
  recommendation: 'wait_for_case',
  growth_status: 'observed',
  confidence: 'medium',
}
const WEEK: Opportunity = { ...base, id: 'opp_week', topic: 'Preparación de empleados' }

const push = vi.fn()
const briefData = ref<components['schemas']['EditorialBrief'] | undefined>(undefined)
const briefVariables = ref<Record<string, unknown> | undefined>(undefined)
const briefSuccess = ref(false)
const routeQuery: Record<string, string> = {}
const mutate = vi.fn()

vi.mock('vue-router', async (original) => ({
  ...(await original<typeof import('vue-router')>()),
  useRouter: () => ({ push, replace: push, resolve: () => ({ href: '/create' }) }),
  useRoute: () => ({ query: routeQuery }),
}))

vi.mock('@/api/opportunities', () => ({
  useOpportunities: () => ({
    data: ref({ items: [WEEK, CYBER] }),
    isPending: ref(false),
    isError: ref(false),
  }),
  useOpportunity: () => ({
    data: ref(CYBER),
    isPending: ref(false),
    isError: ref(false),
    refetch: vi.fn(),
  }),
  useOpportunityEvidence: () => ({
    data: ref([]),
    isPending: ref(false),
    isError: ref(false),
  }),
}))

vi.mock('@/api/editorial', () => ({
  useBrief: () => ({
    mutate,
    data: briefData,
    error: ref(null),
    variables: briefVariables,
    isPending: ref(false),
    isSuccess: briefSuccess,
    isError: ref(false),
  }),
}))

const global = { stubs: { RouterLink: { template: '<a><slot /></a>' } } }

beforeEach(() => {
  briefData.value = undefined
  briefVariables.value = undefined
  briefSuccess.value = false
  for (const key of Object.keys(routeQuery)) delete routeQuery[key]
  push.mockReset()
  mutate.mockReset()
})
afterEach(cleanup)

describe('OtherTopicSearch', () => {
  it('finds a topic outside the week and opens its brief in the week', async () => {
    render(OtherTopicSearch, { props: { weekIds: ['opp_week'] }, global })

    await fireEvent.update(screen.getByRole('searchbox', { name: 'Buscar otro tema' }), 'ciber')

    expect(screen.queryByText(WEEK.topic)).toBeNull()
    expect(screen.getByText(CYBER.topic)).toBeTruthy()
    await fireEvent.click(screen.getByRole('button', { name: `Preparar brief: ${CYBER.topic}` }))
    expect(push).toHaveBeenCalledWith({ query: { brief_topic: 'opp_cyber' } })
  })
  it('keeps the rest of the week URL when it opens a brief', async () => {
    routeQuery.semana = '2026-11-23'
    render(OtherTopicSearch, { props: { weekIds: ['opp_week'] }, global })

    await fireEvent.update(screen.getByRole('searchbox', { name: 'Buscar otro tema' }), 'ciber')
    await fireEvent.click(screen.getByRole('button', { name: `Preparar brief: ${CYBER.topic}` }))
    expect(push).toHaveBeenCalledWith({
      query: { semana: '2026-11-23', brief_topic: 'opp_cyber' },
    })
  })

  it('announces how many topics match and never quotes an empty search', async () => {
    render(OtherTopicSearch, { props: { weekIds: ['opp_week', 'opp_cyber'] }, global })

    expect(document.body.textContent).not.toContain('«»')
    await fireEvent.update(screen.getByRole('searchbox', { name: 'Buscar otro tema' }), 'ciber')
    expect(screen.getByRole('status').textContent).toContain(
      'Ningún otro tema coincide con «ciber»',
    )
  })
})

describe('BriefSheet', () => {
  it('shows the topic with what to do and prepares its brief with the default options', async () => {
    render(BriefSheet, { props: { opportunityId: 'opp_cyber' }, global })

    expect(await screen.findByRole('dialog')).toBeTruthy()
    expect(screen.getByText(CYBER.topic)).toBeTruthy()
    expect(screen.getByText('Guárdalo para después: todavía no hay un caso real')).toBeTruthy()

    await fireEvent.click(screen.getByRole('button', { name: /Generar brief/ }))
    expect(mutate).toHaveBeenCalledWith({ opportunity_id: 'opp_cyber', ...DEFAULT_BRIEF_OPTIONS })
  })

  it('writes a week topic brief from its frozen copy and its run', async () => {
    const frozen: Opportunity = { ...CYBER, id: 'opp_frozen', topic: 'Tema congelado' }
    const pick = { id: 42, position: 1, opportunity: frozen, evidence: [], entry_id: null }
    render(BriefSheet, { props: { opportunityId: 'opp_frozen', pick }, global })

    expect(await screen.findByText('Tema congelado')).toBeTruthy()
    await fireEvent.click(screen.getByRole('button', { name: /Generar brief/ }))
    expect(mutate).toHaveBeenCalledWith({
      opportunity_id: 'opp_frozen',
      ...DEFAULT_BRIEF_OPTIONS,
      week_pick_id: 42,
    })
  })

  it('describes the panel with what to do', async () => {
    render(BriefSheet, { props: { opportunityId: 'opp_cyber' }, global })

    const dialog = await screen.findByRole('dialog')
    const descriptionId = dialog.getAttribute('aria-describedby')
    expect(descriptionId).toBeTruthy()
    expect(document.getElementById(descriptionId!)?.textContent).toContain(
      'Guárdalo para después: todavía no hay un caso real',
    )
  })

  it('keeps the brief actions in a bar at the foot of the panel, not over the brief', async () => {
    briefData.value = {
      opportunity_id: 'opp_cyber',
      topic: CYBER.topic,
      platform: 'linkedin',
      goal: 'educate',
      format: 'post',
      recommendation: 'wait_for_case',
      angle: 'Ángulo de prueba',
      hook: 'Gancho de prueba',
      structure: ['Paso'],
      key_points: [],
      why_it_fits: null,
      evidence: [],
      limitations: [],
      model: 'claude-haiku-5-5',
    } as components['schemas']['EditorialBrief']
    briefVariables.value = { opportunity_id: 'opp_cyber', ...DEFAULT_BRIEF_OPTIONS }
    briefSuccess.value = true
    render(BriefSheet, { props: { opportunityId: 'opp_cyber' }, global })

    const bar = await screen.findByRole('group', { name: 'Acciones del brief' })
    for (const name of [/Cambiar enfoque/, /Copiar enlace/, /Copiar brief/]) {
      expect(within(bar).getByRole('button', { name })).toBeTruthy()
    }
    expect(screen.getAllByRole('button', { name: /Copiar brief/ })).toHaveLength(1)
    expect(within(bar).queryByText('Brief listo')).toBeNull()
    expect(screen.getByText('Brief listo')).toBeTruthy()
  })

  it('asks to close when the close button is pressed', async () => {
    const { emitted } = render(BriefSheet, { props: { opportunityId: 'opp_cyber' }, global })

    await fireEvent.click(await screen.findByRole('button', { name: 'Cerrar' }))
    expect(emitted().close).toBeTruthy()
  })
})
