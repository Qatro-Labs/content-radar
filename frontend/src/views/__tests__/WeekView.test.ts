import fixture from '@fixtures/opportunities.json'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import type { components } from '@/types/api'

type Schemas = components['schemas']

const supabaseJs = vi.hoisted(() => {
  const auth = {
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
  }
  return { auth, createClient: vi.fn(() => ({ auth })) }
})

vi.mock('@supabase/supabase-js', () => ({ createClient: supabaseJs.createClient }))

const API_BASE = 'http://api.test'
const Blank = { render: () => null }
const MARKUP = '<img src=x onerror=alert(1)> crece rápido'
const BRIEF_ERROR = 'No se pudo generar el brief; inténtalo de nuevo'

// TS lee los enums del JSON como `string`; el fixture cumple el contrato `OpportunityList`.
const [first, second] = (fixture.opportunities as Schemas['OpportunityList']).items as [
  Schemas['Opportunity'],
  Schemas['Opportunity'],
]

function entry(overrides: Partial<Schemas['CalendarEntry']>): Schemas['CalendarEntry'] {
  return {
    id: 50,
    date: '2026-11-30',
    day: 'mon',
    channel: 'instagram',
    format: 'short_video',
    status: 'brief_ready',
    pick_id: 1,
    opportunity_id: first.id,
    topic: first.topic,
    brief_id: 9,
    brief_error: null,
    angle: 'Un ángulo',
    hook: null,
    published_at: null,
    outside_profile: false,
    ...overrides,
  }
}

interface WeekStub {
  canEdit?: boolean
  mondayEntry?: Schemas['CalendarEntry'] | null
}

function week({ canEdit = true, mondayEntry = null }: WeekStub): Schemas['WeekView'] {
  const slot = (
    day: Schemas['Weekday'],
    date: string,
    format: Schemas['BriefFormat'],
    e: Schemas['CalendarEntry'] | null = null,
  ): Schemas['WeekSlot'] => ({ day, date, channel: 'instagram', format, entry: e })
  return {
    week_start: '2026-11-30',
    week_end: '2026-12-06',
    target_count: 3,
    picks: [
      {
        id: 1,
        position: 1,
        opportunity: { ...first, post_idea: MARKUP },
        evidence: [],
        entry_id: mondayEntry?.id ?? null,
      },
      { id: 2, position: 2, opportunity: second, evidence: [], entry_id: null },
    ],
    slots: [
      slot('mon', '2026-11-30', 'short_video', mondayEntry),
      slot('wed', '2026-12-02', 'carousel'),
      slot('fri', '2026-12-04', 'post'),
    ],
    extra_entries: [],
    total_topics: 27,
    can_edit: canEdit,
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function stubApi(stub: WeekStub, onSchedule: () => Promise<Response> = async () => json({}, 201)) {
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    if (!(input instanceof Request)) throw new Error('openapi-fetch no envió un Request')
    const path = new URL(input.url).pathname
    if (path === '/api/v1/week') return json(week(stub))
    if (path === '/api/v1/calendar' && input.method === 'POST') return onSchedule()
    if (path.endsWith('/brief') && input.method === 'POST') return json(entry({}))
    return json({}, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function requests(fetchMock: ReturnType<typeof stubApi>, method: string, path: string): Request[] {
  return fetchMock.mock.calls
    .map(([input]) => input)
    .filter(
      (input): input is Request =>
        input instanceof Request && input.method === method && new URL(input.url).pathname === path,
    )
}

async function renderWeek() {
  const [{ default: WeekView }, { QueryClient, VueQueryPlugin }] = await Promise.all([
    import('../WeekView.vue'),
    import('@tanstack/vue-query'),
  ])
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/semana', name: 'week', component: WeekView },
      { path: '/', name: 'topics', component: Blank },
      { path: '/calendario', name: 'calendar', component: Blank },
      { path: '/create', name: 'create', component: Blank },
      { path: '/marca', name: 'brand', component: Blank },
      { path: '/explore/:id', name: 'dossier', component: Blank },
      { path: '/login', name: 'login', component: Blank },
    ],
  })
  await router.push('/semana')
  await router.isReady()
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(() => h(RouterView), { global: { plugins: [router, [VueQueryPlugin, { queryClient }]] } })
}

describe('WeekView', () => {
  beforeEach(() => {
    vi.resetModules()
    supabaseJs.auth.getSession.mockResolvedValue({ data: { session: null }, error: null })
    vi.stubEnv('VITE_API_BASE_URL', API_BASE)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('choosing a day schedules the pick and the slot says the brief is being prepared', async () => {
    let finish!: (response: Response) => void
    const fetchMock = stubApi({}, () => new Promise((resolve) => (finish = resolve)))
    await renderWeek()

    const card = (await screen.findByRole('link', { name: second.topic })).closest('article')!
    await fireEvent.click(within(card as HTMLElement).getByRole('button', { name: '+ Calendario' }))
    await fireEvent.click(within(card as HTMLElement).getByRole('button', { name: 'Mié 2' }))

    expect(await screen.findByText(/Preparando brief/)).toBeTruthy()
    await vi.waitFor(() => expect(requests(fetchMock, 'POST', '/api/v1/calendar')).toHaveLength(1))
    const [post] = requests(fetchMock, 'POST', '/api/v1/calendar')
    expect(await post!.clone().json()).toEqual({ pick_id: 2, day: 'wed' })
    finish(json(entry({ id: 51, pick_id: 2, day: 'wed', date: '2026-12-02' }), 201))
  })

  it('a busy day is disabled in the day picker', async () => {
    stubApi({ mondayEntry: entry({}) })
    await renderWeek()

    const card = (await screen.findByRole('link', { name: second.topic })).closest('article')!
    await fireEvent.click(within(card as HTMLElement).getByRole('button', { name: '+ Calendario' }))

    const monday = within(card as HTMLElement).getByRole('button', { name: 'Lun 30' })
    expect((monday as HTMLButtonElement).disabled).toBe(true)
  })

  it('without permission there is nothing to plan and the week asks to sign in', async () => {
    stubApi({ canEdit: false })
    await renderWeek()

    expect(
      await screen.findByText('Inicia sesión como miembro del equipo para planear'),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: '+ Calendario' })).toBeNull()
  })

  it('a failed brief shows its error in the slot and can be retried', async () => {
    const fetchMock = stubApi({
      mondayEntry: entry({ status: 'brief_pending', brief_id: null, brief_error: BRIEF_ERROR }),
    })
    await renderWeek()

    expect(await screen.findByText(BRIEF_ERROR)).toBeTruthy()
    await fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    await vi.waitFor(() =>
      expect(requests(fetchMock, 'POST', '/api/v1/calendar/50/brief')).toHaveLength(1),
    )
  })

  it('markup in the post idea is shown as text', async () => {
    stubApi({})
    await renderWeek()

    expect(await screen.findByText(MARKUP)).toBeTruthy()
    expect(document.querySelector('img[src="x"]')).toBeNull()
  })

  it('prepares a topic brief in a side panel without leaving the week', async () => {
    stubApi({})
    await renderWeek()

    const card = (await screen.findByRole('link', { name: second.topic })).closest('article')!
    expect(screen.getByRole('heading', { name: '¿Prefieres escribir de otro tema?' })).toBeTruthy()
    await fireEvent.click(
      within(card as HTMLElement).getByRole('button', { name: 'Preparar brief' }),
    )

    expect(await screen.findByRole('dialog')).toBeTruthy()
  })
})
