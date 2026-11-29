import { cleanup, render, screen } from '@testing-library/vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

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

const Blank = { render: () => null }

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

async function renderBriefs() {
  const [{ default: BriefsView }, { QueryClient, VueQueryPlugin }] = await Promise.all([
    import('../BriefsView.vue'),
    import('@tanstack/vue-query'),
  ])
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/semana', name: 'week', component: Blank },
      { path: '/briefs', name: 'briefs', component: BriefsView },
      { path: '/create', name: 'create', component: Blank },
    ],
  })
  await router.push('/briefs')
  await router.isReady()
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(() => h(RouterView), { global: { plugins: [router, [VueQueryPlugin, { queryClient }]] } })
}

describe('BriefsView', () => {
  beforeEach(() => {
    vi.resetModules()
    supabaseJs.auth.getSession.mockResolvedValue({ data: { session: null }, error: null })
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.test')
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('without briefs, shows the steps to get the first one and links to the week', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async (input) => {
        if (!(input instanceof Request)) throw new Error('openapi-fetch no envió un Request')
        const path = new URL(input.url).pathname
        if (path === '/api/v1/workspace') {
          return json({ slug: '30x', name: '30X', public_demo: true, role: 'member' })
        }
        if (path === '/api/v1/editorial/briefs') return json([])
        return json({}, 404)
      }),
    )

    await renderBriefs()

    expect(await screen.findByRole('heading', { name: 'Todavía no hay briefs' })).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('link', { name: 'Elegir un tema' }).getAttribute('href')).toBe(
      '/semana',
    )
  })
})
