import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, ref, type App } from 'vue'

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('@supabase/supabase-js', () => ({ createClient: vi.fn(() => ({ auth })) }))

const API_BASE = 'http://api.test'
const WEEK = { week_start: '2026-11-30', picks: [], slots: [], can_edit: true }
const CALENDAR = { tab: 'upcoming', weeks: [] }
const ENTRY = { id: 7, status: 'brief_ready' }

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function stubFetch(scheduleStatus = 201) {
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    if (!(input instanceof Request)) throw new Error('openapi-fetch no envió un Request')
    const path = new URL(input.url).pathname
    if (path === '/api/v1/week') return json(WEEK)
    if (path === '/api/v1/calendar' && input.method === 'POST') {
      return scheduleStatus === 201
        ? json(ENTRY, 201)
        : json({ detail: 'Ese día ya tiene un tema.' }, scheduleStatus)
    }
    if (path === '/api/v1/calendar') return json(CALENDAR)
    return json({}, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function callsTo(fetchMock: ReturnType<typeof stubFetch>, method: string, path: string): number {
  return fetchMock.mock.calls.filter(
    ([input]) =>
      input instanceof Request && input.method === method && new URL(input.url).pathname === path,
  ).length
}

let app: App | null = null

function setup<T>(use: () => T): T {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  let result!: T
  app = createApp({
    setup() {
      result = use()
      return () => null
    },
  })
  app.use(VueQueryPlugin, { queryClient })
  app.mount(document.createElement('div'))
  return result
}

describe('week and calendar api', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('VITE_API_BASE_URL', API_BASE)
  })

  afterEach(() => {
    app?.unmount()
    app = null
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('scheduling a topic refreshes the week and the calendar', async () => {
    const fetchMock = stubFetch()
    const { useWeek } = await import('../week')
    const { useCalendar, useScheduleTopic } = await import('../calendar')
    const result = setup(() => ({
      week: useWeek(),
      calendar: useCalendar(ref('upcoming')),
      schedule: useScheduleTopic(),
    }))
    await vi.waitFor(() => expect(result.week.data.value?.week_start).toBe('2026-11-30'))
    await vi.waitFor(() => expect(result.calendar.data.value?.tab).toBe('upcoming'))

    await result.schedule.mutateAsync({ pick_id: 3, day: 'mon' })

    await vi.waitFor(() => expect(callsTo(fetchMock, 'GET', '/api/v1/week')).toBe(2))
    await vi.waitFor(() => expect(callsTo(fetchMock, 'GET', '/api/v1/calendar')).toBe(2))
  })

  it('a busy day is reported with its message and not retried', async () => {
    const fetchMock = stubFetch(409)
    const { useScheduleTopic } = await import('../calendar')
    const schedule = setup(() => useScheduleTopic())

    await schedule.mutateAsync({ pick_id: 3, day: 'mon' }).catch(() => undefined)

    await vi.waitFor(() => expect(schedule.error.value?.message).toBe('Ese día ya tiene un tema.'))
    expect(callsTo(fetchMock, 'POST', '/api/v1/calendar')).toBe(1)
  })
})
