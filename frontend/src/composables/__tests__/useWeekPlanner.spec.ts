import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { cleanup, render } from '@testing-library/vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'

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

type Planner = ReturnType<typeof import('../useWeekPlanner').useWeekPlanner>

function deletes(fetchMock: ReturnType<typeof vi.fn<typeof fetch>>): string[] {
  return fetchMock.mock.calls
    .map(([input]) => input)
    .filter((input): input is Request => input instanceof Request && input.method === 'DELETE')
    .map((input) => new URL(input.url).pathname)
}

async function mountPlanner(): Promise<{ planner: Planner; UNDO_WINDOW_MS: number }> {
  const { useWeekPlanner, UNDO_WINDOW_MS } = await import('../useWeekPlanner')
  let planner!: Planner
  const Host = defineComponent({
    setup() {
      planner = useWeekPlanner(undefined)
      return () => null
    },
  })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(Host, { global: { plugins: [[VueQueryPlugin, { queryClient }]] } })
  return { planner, UNDO_WINDOW_MS }
}

describe('useWeekPlanner', () => {
  let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>

  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    supabaseJs.auth.getSession.mockResolvedValue({ data: { session: null }, error: null })
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.test')
    fetchMock = vi.fn<typeof fetch>(async () => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('a second removal inside the undo window keeps its undo and is deleted later', async () => {
    const { planner, UNDO_WINDOW_MS } = await mountPlanner()

    planner.remove(1)
    planner.remove(2)
    await vi.waitFor(() => expect(deletes(fetchMock)).toEqual(['/api/v1/calendar/1']))
    await vi.advanceTimersByTimeAsync(0)

    expect(planner.pending.value.removingEntryIds).toContain(2)

    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS)
    await vi.waitFor(() =>
      expect(deletes(fetchMock)).toEqual(['/api/v1/calendar/1', '/api/v1/calendar/2']),
    )
  })

  it('an entry is deleted once even if the view closes while its delete is in flight', async () => {
    const { planner, UNDO_WINDOW_MS } = await mountPlanner()

    planner.remove(1)
    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS)
    cleanup()
    await vi.advanceTimersByTimeAsync(0)

    expect(deletes(fetchMock)).toEqual(['/api/v1/calendar/1'])
  })
})
