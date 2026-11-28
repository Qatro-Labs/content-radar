import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('@supabase/supabase-js', () => ({ createClient: vi.fn(() => ({ auth })) }))
// Las vistas reales arrastran ECharts y la API: aquí solo importa a dónde lleva cada URL.
vi.mock('@/views/TopicsView.vue', () => ({ default: { render: () => null } }))
vi.mock('@/views/WeekView.vue', () => ({ default: { render: () => null } }))

async function loadRouter() {
  const { router } = await import('../index')
  return router
}

describe('routes', () => {
  beforeEach(() => {
    vi.resetModules()
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each([
    ['/', 'topics'],
    ['/semana', 'week'],
    ['/calendario', 'calendar'],
    ['/briefs', 'briefs'],
  ])('%s opens %s', async (path, name) => {
    const router = await loadRouter()

    await router.push(path)

    expect(router.currentRoute.value.name).toBe(name)
  })

  it('an old /temas link opens the radar on / with the same query', async () => {
    const router = await loadRouter()

    await router.push('/temas?tab=ranking&lifecycle=emerging&selected=opp_1')

    expect(router.currentRoute.value.path).toBe('/')
    expect(router.currentRoute.value.name).toBe('topics')
    expect(router.currentRoute.value.query).toEqual({
      tab: 'ranking',
      lifecycle: 'emerging',
      selected: 'opp_1',
    })
  })

  it('an unknown path opens the radar', async () => {
    const router = await loadRouter()

    await router.push('/no-existe')

    expect(router.currentRoute.value.name).toBe('topics')
  })
})
