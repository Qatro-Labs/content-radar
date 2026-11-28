import { cleanup, fireEvent, render, screen } from '@testing-library/vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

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
const TOPIC_ID = 'opp_7'

function entry(overrides: Partial<Schemas['CalendarEntry']> = {}): Schemas['CalendarEntry'] {
  return {
    id: 50,
    date: '2026-11-30',
    day: 'mon',
    channel: 'instagram',
    format: 'short_video',
    status: 'brief_ready',
    pick_id: 3,
    opportunity_id: 'opp_other',
    topic: 'Otro tema',
    brief_id: 9,
    brief_error: null,
    angle: null,
    hook: null,
    published_at: null,
    outside_profile: false,
    ...overrides,
  }
}

function week(canEdit: boolean, monday: Schemas['CalendarEntry'] | null): Schemas['WeekView'] {
  return {
    week_start: '2026-11-30',
    week_end: '2026-12-06',
    target_count: 2,
    picks: [],
    slots: [
      {
        day: 'mon',
        date: '2026-11-30',
        channel: 'instagram',
        format: 'short_video',
        entry: monday,
      },
      { day: 'wed', date: '2026-12-02', channel: 'instagram', format: 'carousel', entry: null },
    ],
    extra_entries: [],
    total_topics: 10,
    can_edit: canEdit,
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function stubApi(view: Schemas['WeekView']) {
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    if (!(input instanceof Request)) throw new Error('openapi-fetch no envió un Request')
    const path = new URL(input.url).pathname
    if (path === '/api/v1/week') return json(view)
    if (path === '/api/v1/calendar' && input.method === 'POST') {
      return json(entry({ id: 51, day: 'wed', opportunity_id: TOPIC_ID }), 201)
    }
    return json({}, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function renderCalendarAction() {
  const [{ default: DossierCalendar }, { QueryClient, VueQueryPlugin }] = await Promise.all([
    import('../DossierCalendar.vue'),
    import('@tanstack/vue-query'),
  ])
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'week', component: Blank },
      { path: '/create', name: 'create', component: Blank },
    ],
  })
  await router.push('/')
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(() => h(DossierCalendar, { opportunityId: TOPIC_ID }), {
    global: { plugins: [router, [VueQueryPlugin, { queryClient }]] },
  })
}

describe('DossierCalendar', () => {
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

  it('the button opens the day picker with busy days disabled', async () => {
    stubApi(week(true, entry()))
    await renderCalendarAction()

    await fireEvent.click(await screen.findByRole('button', { name: '+ Calendario' }))

    expect((screen.getByRole('button', { name: 'Lun 30' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    expect((screen.getByRole('button', { name: 'Mié 2' }) as HTMLButtonElement).disabled).toBe(
      false,
    )
  })

  it('choosing a day schedules the topic by its id', async () => {
    const fetchMock = stubApi(week(true, null))
    await renderCalendarAction()

    await fireEvent.click(await screen.findByRole('button', { name: '+ Calendario' }))
    await fireEvent.click(screen.getByRole('button', { name: 'Mié 2' }))

    await vi.waitFor(async () => {
      const post = fetchMock.mock.calls
        .map(([input]) => input)
        .find((input): input is Request => input instanceof Request && input.method === 'POST')
      expect(await post?.clone().json()).toEqual({ opportunity_id: TOPIC_ID, day: 'wed' })
    })
  })

  it('a topic that already has a day says so instead of offering the button', async () => {
    stubApi(week(true, entry({ opportunity_id: TOPIC_ID })))
    await renderCalendarAction()

    expect(await screen.findByText('En calendario · Lun 30')).toBeTruthy()
    expect(screen.queryByRole('button', { name: '+ Calendario' })).toBeNull()
  })

  it('without permission there is no button', async () => {
    const fetchMock = stubApi(week(false, null))
    await renderCalendarAction()

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(screen.queryByRole('button', { name: '+ Calendario' })).toBeNull()
  })
})
