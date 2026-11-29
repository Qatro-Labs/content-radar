import { cleanup, render, screen } from '@testing-library/vue'
import { afterEach, describe, expect, it } from 'vitest'

import fixture from '@fixtures/opportunities.json'
import DossierHeader from '@/components/dossier/DossierHeader.vue'
import OpportunityPreview from '@/components/radar/OpportunityPreview.vue'
import WeekTopicCard from '@/components/week/WeekTopicCard.vue'
import type { components } from '@/types/api'

type Schemas = components['schemas']

const base = (fixture.opportunities as Schemas['OpportunityList']).items[0]!

// Lectura B3 (DESIGN.md §9, 28/11): primero qué hacer, luego el tema, lo medido y la idea.
const UNPROVEN = 'Publícalo esta semana, aunque es pronto para saber si durará'
const IDEA_LABEL = 'Idea de post · sugerida por IA'
const WHY = 'Texto largo de por qué importa que vive en el expediente.'

function topic(update: Partial<Schemas['Opportunity']> = {}): Schemas['Opportunity'] {
  return {
    ...base,
    recommendation: 'publish_now',
    lifecycle: 'unknown',
    growth_status: 'observed',
    acceleration: 0.5,
    why_it_matters: WHY,
    post_idea: 'Idea de prueba',
    ...update,
  }
}

const global = { stubs: { RouterLink: { template: '<a><slot /></a>' } } }

function renderWeek(o: Schemas['Opportunity']) {
  const pick: Schemas['WeekPick'] = {
    id: 1,
    position: 1,
    opportunity: o,
    evidence: [],
    entry_id: null,
  } as unknown as Schemas['WeekPick']
  return render(WeekTopicCard, {
    props: { pick, entry: null, slots: [], canEdit: true, busyDays: [], error: null },
    global,
  })
}

const VIEWS = {
  week: renderWeek,
  preview: (o: Schemas['Opportunity']) =>
    render(OpportunityPreview, { props: { opportunity: { ...o, rank: 1 }, total: 10 }, global }),
  dossier: (o: Schemas['Opportunity']) =>
    render(DossierHeader, { props: { opportunity: o }, global }),
}

afterEach(cleanup)

describe.each(Object.entries(VIEWS))('%s', (_, show) => {
  it('leads with the action sentence and shows the post idea', () => {
    show(topic())
    expect(screen.getByText(UNPROVEN)).toBeTruthy()
    expect(screen.getByText(IDEA_LABEL)).toBeTruthy()
    expect(screen.getByText('Idea de prueba')).toBeTruthy()
  })

  it('hides the idea box without an idea', () => {
    show(topic({ post_idea: null }))
    expect(screen.queryByText(IDEA_LABEL)).toBeNull()
  })
})

describe('week card', () => {
  // Propuesta A (29/11): el tema es el titular, porque la acción se repite de una tarjeta a otra.
  it('uses the topic as its heading so three cards can be told apart', () => {
    renderWeek(topic())
    expect(screen.getByRole('heading', { level: 2 }).textContent?.trim()).toBe(topic().topic)
  })

  it('says «publish now» once, in the sentence, without a chip repeating it', () => {
    renderWeek(topic())
    expect(screen.getByText(UNPROVEN)).toBeTruthy()
    expect(screen.queryByText('Publicar ya')).toBeNull()
  })

  it('reads the measured why-now instead of the long explanation', () => {
    renderWeek(topic())
    expect(screen.queryByText(WHY)).toBeNull()
    expect(document.body.textContent).toContain(
      'sube +50\u00a0% frente a los 3 días anteriores, sin crecimiento demostrado',
    )
  })
})
