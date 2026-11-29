import fixture from '@fixtures/opportunities.json'
import { cleanup, fireEvent, render, screen } from '@testing-library/vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

const { auth } = supabaseJs
const API_BASE = 'http://api.test'
const SESSION = { access_token: 'token', user: { email: 'ana@example.com' } }
const Blank = { render: () => null }

// El fixture se generó contra el schema de Opportunity (opportunities.spec.ts lo vigila).
const OPPORTUNITY = fixture.opportunities.items[0] as Schemas['Opportunity']
const EVIDENCE = (fixture.evidence as Record<string, Schemas['Evidence'][]>)[OPPORTUNITY.id] ?? []

const REQUEST: Schemas['BriefRequest'] = {
  opportunity_id: OPPORTUNITY.id,
  platform: 'linkedin',
  goal: 'educate',
  format: 'carousel',
}

const BRIEF: Schemas['EditorialBrief'] = {
  ...REQUEST,
  topic: 'Evaluación de agentes de IA',
  recommendation: 'publish_now',
  angle: 'Medir un agente es medir un proceso.',
  hook: 'Tu agente no falla: falla cómo lo mides.',
  structure: ['El problema'],
  key_points: [],
  why_it_fits: null,
  evidence: [],
  limitations: [],
  model: 'claude-haiku-5-5',
}

// Una cadena de dos versiones: la 3 es la primera y la 7, la última (la que da la lista).
const FIRST_VERSION: Schemas['BriefVersion'] = {
  id: 3,
  version: 1,
  platform: 'linkedin',
  goal: 'educate',
  format: 'post',
  created_at: '2026-10-17T10:00:00Z',
}
const LATEST_VERSION: Schemas['BriefVersion'] = {
  id: 7,
  version: 2,
  platform: 'linkedin',
  goal: 'educate',
  format: 'carousel',
  created_at: '2026-10-17T19:00:00Z',
}

const SUMMARY: Schemas['SavedBriefSummary'] = {
  id: LATEST_VERSION.id,
  root_id: FIRST_VERSION.id,
  version: LATEST_VERSION.version,
  version_count: 2,
  ...REQUEST,
  topic: BRIEF.topic,
  created_at: LATEST_VERSION.created_at,
}

function savedBrief(version: Schemas['BriefVersion']): Schemas['SavedBrief'] {
  const request = { ...REQUEST, platform: version.platform, format: version.format }
  return {
    id: version.id,
    root_id: FIRST_VERSION.id,
    version: version.version,
    created_at: version.created_at,
    request,
    brief: { ...BRIEF, ...request, id: version.id, version: version.version },
    versions: [FIRST_VERSION, LATEST_VERSION],
  }
}

const SAVED_BY_ID = new Map(
  [FIRST_VERSION, LATEST_VERSION].map((version) => [version.id, savedBrief(version)]),
)
const SAVED_BRIEF_PATH = /^\/api\/v1\/editorial\/briefs\/(\d+)$/

interface ApiStub {
  savedBriefs?: Schemas['SavedBriefSummary'][]
  postedBrief?: Schemas['EditorialBrief']
  role?: Schemas['WorkspaceRead']['role']
}

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
}

function respond(request: Request, stub: ApiStub): Response {
  const path = new URL(request.url).pathname
  if (path === '/api/v1/workspace') {
    return json({ slug: '30x', name: '30X', public_demo: true, role: stub.role ?? null })
  }
  if (path === '/api/v1/editorial/briefs') return json(stub.savedBriefs ?? [])
  const savedId = Number(SAVED_BRIEF_PATH.exec(path)?.[1])
  if (savedId && request.method === 'DELETE') {
    stub.savedBriefs = (stub.savedBriefs ?? []).filter((saved) => saved.id !== savedId)
    return new Response(null, { status: 204 })
  }
  const saved = SAVED_BY_ID.get(savedId)
  if (saved) return json(saved)
  if (path === '/api/v1/editorial/brief') return json(stub.postedBrief ?? BRIEF)
  if (path === `/api/v1/opportunities/${OPPORTUNITY.id}`) return json(OPPORTUNITY)
  if (path === `/api/v1/opportunities/${OPPORTUNITY.id}/evidence`) return json(EVIDENCE)
  if (path === '/api/v1/opportunities') {
    return json({ ...fixture.opportunities, items: [] })
  }
  return new Response('{}', { status: 404, headers: { 'Content-Type': 'application/json' } })
}

// openapi-fetch guarda `fetch` al crear el cliente: el stub va antes de importar la vista.
function stubApi(input: ApiStub = {}) {
  const stub: ApiStub = { role: 'member', ...input }
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    if (!(input instanceof Request)) throw new Error('openapi-fetch no envió un Request')
    return respond(input, stub)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function postedBodies(fetchMock: ReturnType<typeof stubApi>): Promise<unknown[]> {
  const posts = fetchMock.mock.calls
    .map(([input]) => input)
    .filter((input): input is Request => input instanceof Request && input.method === 'POST')
  return Promise.all(posts.map((post) => post.clone().json()))
}

function requestedPaths(fetchMock: ReturnType<typeof stubApi>): string[] {
  return fetchMock.mock.calls.map(([input]) =>
    input instanceof Request ? new URL(input.url).pathname : '',
  )
}

// `/create` sin tema ni brief lleva a la semana (D1): la lista se ve junto al estudio de un tema.
const WITH_TOPIC = '/create?opportunity=opp_001'

async function renderCreateAt(url: string) {
  const [{ default: CreateView }, { QueryClient, VueQueryPlugin }] = await Promise.all([
    import('../CreateView.vue'),
    import('@tanstack/vue-query'),
  ])
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'discover', component: Blank },
      { path: '/explore/:id', name: 'dossier', component: Blank },
      { path: '/create', name: 'create', component: CreateView },
      { path: '/semana', name: 'week', component: Blank },
      { path: '/login', name: 'login', component: Blank },
    ],
  })
  await router.push(url)
  await router.isReady()
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(CreateView, { global: { plugins: [router, [VueQueryPlugin, { queryClient }]] } })
  return router
}

describe('CreateView · Briefs del equipo', () => {
  beforeEach(() => {
    vi.resetModules()
    supabaseJs.createClient.mockClear()
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null })
    vi.stubEnv('VITE_API_BASE_URL', API_BASE)
    vi.stubEnv('VITE_SUPABASE_URL', 'https://project.supabase.test')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key')
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('lists the team briefs to a visitor without session, with no delete button', async () => {
    const fetchMock = stubApi({ savedBriefs: [SUMMARY], role: null })

    await renderCreateAt(WITH_TOPIC)

    expect(await screen.findByRole('heading', { name: 'Briefs del equipo' })).toBeTruthy()
    expect(await screen.findByRole('link', { name: /Evaluación de agentes de IA/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Borrar el brief/ })).toBeNull()
    expect(screen.queryByText(/Inicia sesión/)).toBeNull()
    expect(requestedPaths(fetchMock)).toContain('/api/v1/editorial/briefs')
  })

  it('opens a team brief to a visitor without session', async () => {
    stubApi({ savedBriefs: [SUMMARY], role: null })

    await renderCreateAt(`/create?brief=${LATEST_VERSION.id}`)

    expect(await screen.findByText(`«${BRIEF.hook}»`)).toBeTruthy()
    expect(screen.getByText('Versión 2 · guardada el 17/10, 19:00 UTC')).toBeTruthy()
    expect(screen.queryByText(/Inicia sesión/)).toBeNull()
  })

  it('says a missing brief does not exist or is not from this team', async () => {
    stubApi({ savedBriefs: [SUMMARY], role: null })

    await renderCreateAt('/create?brief=999')

    expect(await screen.findByText('Este brief no existe o no es de este equipo.')).toBeTruthy()
  })

  it('lists the team briefs even when Supabase is not configured', async () => {
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '')
    stubApi({ savedBriefs: [SUMMARY], role: null })

    await renderCreateAt(WITH_TOPIC)

    expect(await screen.findByRole('link', { name: /Evaluación de agentes de IA/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Borrar el brief/ })).toBeNull()
  })

  describe('signed in', () => {
    beforeEach(() => {
      auth.getSession.mockResolvedValue({ data: { session: SESSION }, error: null })
    })

    it('lists the saved briefs and opens one, keeping it in the URL', async () => {
      stubApi({ savedBriefs: [SUMMARY] })
      const router = await renderCreateAt(WITH_TOPIC)

      const item = await screen.findByRole('link', { name: /Evaluación de agentes de IA/ })
      expect(item.textContent).toContain('Carrusel · LinkedIn · 17/10')
      await fireEvent.click(item)

      await vi.waitFor(() => expect(router.currentRoute.value.query.brief).toBe('7'))
      expect(await screen.findByText(`«${BRIEF.hook}»`)).toBeTruthy()
      expect(screen.getByText('Versión 2 · guardada el 17/10, 19:00 UTC')).toBeTruthy()
    })

    it('never shows a sign-in invite while the session is still loading', async () => {
      let resolveSession: (value: unknown) => void = () => {}
      auth.getSession.mockReturnValue(new Promise((done) => (resolveSession = done)))
      stubApi({ savedBriefs: [SUMMARY] })
      await renderCreateAt(`/create?brief=${SUMMARY.id}`)

      expect(screen.queryByText(/Inicia sesión/)).toBeNull()

      resolveSession({ data: { session: SESSION }, error: null })

      expect(await screen.findByRole('link', { name: /Evaluación de agentes de IA/ })).toBeTruthy()
      expect(screen.queryByText(/Inicia sesión/)).toBeNull()
    })

    it('shows the version count only for chains with two or more versions', async () => {
      const single = { ...SUMMARY, id: 20, root_id: 20, version: 1, version_count: 1 }
      stubApi({ savedBriefs: [SUMMARY, { ...single, topic: 'Agentes en banca' }] })
      await renderCreateAt(WITH_TOPIC)

      const chain = await screen.findByRole('link', { name: /Evaluación de agentes de IA/ })
      const lone = screen.getByRole('link', { name: /Agentes en banca/ })
      expect(chain.textContent).toContain('2 versiones')
      expect(lone.textContent).not.toContain('versiones')
    })

    it('switches versions through ?brief', async () => {
      stubApi({ savedBriefs: [SUMMARY] })
      const router = await renderCreateAt(`/create?brief=${LATEST_VERSION.id}`)

      const switcher = await screen.findByLabelText('Versión')
      expect(screen.getByRole('option', { name: 'v1 · LinkedIn · Post · 17/10, 10:00 UTC' }))
      await fireEvent.update(switcher, String(FIRST_VERSION.id))

      await vi.waitFor(() => expect(router.currentRoute.value.query.brief).toBe('3'))
      expect(await screen.findByText('Versión 1 · guardada el 17/10, 10:00 UTC')).toBeTruthy()
    })

    it('regenerates from a saved brief as a new version and opens it', async () => {
      const fetchMock = stubApi({
        savedBriefs: [SUMMARY],
        postedBrief: { ...BRIEF, id: FIRST_VERSION.id, version: 1 },
      })
      const router = await renderCreateAt(`/create?brief=${LATEST_VERSION.id}`)

      await fireEvent.click(await screen.findByRole('button', { name: 'Cambiar enfoque' }))
      await fireEvent.click(await screen.findByRole('button', { name: /Generar brief/ }))

      await vi.waitFor(async () =>
        expect(await postedBodies(fetchMock)).toEqual([
          { ...REQUEST, parent_brief_id: LATEST_VERSION.id },
        ]),
      )
      await vi.waitFor(() =>
        expect(router.currentRoute.value.query).toEqual({ brief: String(FIRST_VERSION.id) }),
      )
    })

    it('deletes a saved brief and closes it when it was open', async () => {
      const fetchMock = stubApi({ savedBriefs: [{ ...SUMMARY, version_count: 3 }] })
      const router = await renderCreateAt(`/create?brief=${SUMMARY.id}`)

      await fireEvent.click(
        await screen.findByRole('button', { name: `Borrar el brief «${SUMMARY.topic}»` }),
      )
      expect(screen.getByText('Se borrarán las 3 versiones de este brief.')).toBeTruthy()
      await fireEvent.click(screen.getByRole('button', { name: 'Borrar' }))

      expect(await screen.findByText('Todavía no hay briefs del equipo.')).toBeTruthy()
      await vi.waitFor(() => expect(router.currentRoute.value.query.brief).toBeUndefined())
      const deletions = fetchMock.mock.calls.filter(
        ([input]) => input instanceof Request && input.method === 'DELETE',
      )
      expect(deletions).toHaveLength(1)
    })

    it('says there are no briefs yet when the list is empty', async () => {
      stubApi({ savedBriefs: [] })

      await renderCreateAt(WITH_TOPIC)

      expect(await screen.findByText('Todavía no hay briefs del equipo.')).toBeTruthy()
    })

    it('marks a new brief as saved when the API returns its id', async () => {
      const fetchMock = stubApi({ savedBriefs: [], postedBrief: { ...BRIEF, id: 12 } })

      await renderCreateAt(
        `/create?opportunity=${OPPORTUNITY.id}&platform=linkedin&goal=educate&format=carousel`,
      )

      expect(await screen.findByText('Guardado en Briefs del equipo')).toBeTruthy()
      // La lista se pide otra vez para que el brief nuevo aparezca sin recargar.
      await vi.waitFor(() =>
        expect(
          requestedPaths(fetchMock).filter((path) => path === '/api/v1/editorial/briefs'),
        ).toHaveLength(2),
      )
    })

    it('says which version a regenerated brief was saved as', async () => {
      stubApi({ savedBriefs: [], postedBrief: { ...BRIEF, id: 12, version: 3 } })

      await renderCreateAt(
        `/create?opportunity=${OPPORTUNITY.id}&platform=linkedin&goal=educate&format=carousel`,
      )

      expect(await screen.findByText('Guardado como versión 3')).toBeTruthy()
    })

    it('does not mark the brief as saved without an id', async () => {
      stubApi({ savedBriefs: [], postedBrief: { ...BRIEF, id: null } })

      await renderCreateAt(
        `/create?opportunity=${OPPORTUNITY.id}&platform=linkedin&goal=educate&format=carousel`,
      )

      expect(await screen.findByText(`«${BRIEF.hook}»`)).toBeTruthy()
      expect(screen.queryByText('Guardado en Briefs del equipo')).toBeNull()
    })
  })
})
