import { cleanup, fireEvent, render, screen } from '@testing-library/vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter, RouterView, type Router } from 'vue-router'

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
const ANGLE = 'Qué cambia para quien compra su primera vivienda.'

const ENTRY: Schemas['CalendarEntry'] = {
  id: 50,
  date: '2026-11-30',
  day: 'mon',
  channel: 'instagram',
  format: 'short_video',
  status: 'brief_ready',
  pick_id: 1,
  opportunity_id: 'opp_1',
  topic: 'Cambios a Mi Casa Ya en 2027',
  brief_id: 9,
  brief_error: null,
  angle: ANGLE,
  hook: 'Tu primer apartamento cambia de reglas.',
  published_at: null,
  outside_profile: false,
}

const CALENDAR: Schemas['CalendarList'] = {
  tab: 'upcoming',
  weeks: [
    {
      week_start: '2026-11-30',
      rows: [
        {
          date: '2026-11-30',
          day: 'mon',
          channel: 'instagram',
          format: 'short_video',
          entry: ENTRY,
        },
        { date: '2026-12-02', day: 'wed', channel: 'instagram', format: 'carousel', entry: null },
      ],
    },
  ],
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function stubApi(role: Schemas['WorkspaceRead']['role'], calendar = CALENDAR) {
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    if (!(input instanceof Request)) throw new Error('openapi-fetch no envió un Request')
    const path = new URL(input.url).pathname
    if (path === '/api/v1/workspace') {
      return json({ slug: '30x', name: '30X', public_demo: true, role })
    }
    if (path === '/api/v1/calendar') return json(calendar)
    if (path === '/api/v1/calendar/50' && input.method === 'PATCH') {
      return json({ ...ENTRY, status: 'published', published_at: '2026-11-30T15:00:00Z' })
    }
    return json({}, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function renderCalendar(path = '/calendario'): Promise<Router> {
  const [{ default: CalendarView }, { QueryClient, VueQueryPlugin }] = await Promise.all([
    import('../CalendarView.vue'),
    import('@tanstack/vue-query'),
  ])
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'week', component: Blank },
      { path: '/calendario', name: 'calendar', component: CalendarView },
      { path: '/create', name: 'create', component: Blank },
      { path: '/login', name: 'login', component: Blank },
    ],
  })
  await router.push(path)
  await router.isReady()
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(() => h(RouterView), { global: { plugins: [router, [VueQueryPlugin, { queryClient }]] } })
  return router
}

async function openFirstRow() {
  await fireEvent.click(await screen.findByRole('button', { name: /Cambios a Mi Casa Ya/ }))
}

describe('CalendarView', () => {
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

  it('the tabs change ?tab=', async () => {
    stubApi('member')
    const router = await renderCalendar()

    await fireEvent.click(await screen.findByRole('button', { name: 'Publicadas' }))

    await vi.waitFor(() => expect(router.currentRoute.value.query.tab).toBe('published'))
  })

  it('opening a row shows its angle', async () => {
    stubApi('member')
    await renderCalendar()

    await openFirstRow()

    expect(screen.getByText(ANGLE)).toBeTruthy()
  })

  it('marking a row as published calls the API', async () => {
    const fetchMock = stubApi('member')
    await renderCalendar()
    await openFirstRow()

    await fireEvent.click(await screen.findByRole('button', { name: 'Marcar como publicada' }))

    await vi.waitFor(() => {
      const patch = fetchMock.mock.calls.find(
        ([input]) => input instanceof Request && input.method === 'PATCH',
      )
      expect(patch).toBeTruthy()
    })
  })

  it('without permission there is no button to mark as published', async () => {
    stubApi(null)
    await renderCalendar()
    await openFirstRow()

    expect(screen.queryByRole('button', { name: 'Marcar como publicada' })).toBeNull()
  })

  it('an empty day links to the week', async () => {
    stubApi('member')
    await renderCalendar()

    const link = await screen.findByRole('link', { name: /elige uno en Esta semana/ })

    expect(link.getAttribute('href')).toBe('/')
  })

  it('an empty calendar shows the steps to fill it and links to the week', async () => {
    stubApi('member', { tab: 'upcoming', weeks: [] })
    await renderCalendar()

    expect(
      await screen.findByRole('heading', { name: 'No hay nada programado desde hoy' }),
    ).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    const link = screen.getByRole('link', { name: 'Planear esta semana' })
    expect(link.getAttribute('href')).toBe('/')
  })

  it('with nothing published yet, the empty state leads back to what is coming', async () => {
    stubApi('member', { tab: 'published', weeks: [] })
    const router = await renderCalendar('/calendario?tab=published')

    await fireEvent.click(await screen.findByRole('button', { name: 'Ver próximas' }))

    await vi.waitFor(() => expect(router.currentRoute.value.query.tab).toBe('upcoming'))
  })

  it('the export links follow the current tab', async () => {
    stubApi('member')
    await renderCalendar()

    const csv = await screen.findByRole('link', { name: 'Exportar CSV' })
    const ics = screen.getByRole('link', { name: 'Exportar iCal' })

    expect(csv.getAttribute('href')).toBe(`${API_BASE}/api/v1/calendar.csv?tab=upcoming`)
    expect(ics.getAttribute('href')).toBe(`${API_BASE}/api/v1/calendar.ics?tab=upcoming`)
  })
})
