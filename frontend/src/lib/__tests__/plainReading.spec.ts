import { describe, expect, it } from 'vitest'

import fixture from '@fixtures/opportunities.json'
import type { components } from '@/types/api'

import { ACTION_SENTENCES, actionSentence, postIdea, whyNowLine } from '../plainReading'

type Opportunity = components['schemas']['Opportunity']
type OpportunityList = components['schemas']['OpportunityList']

const base = (fixture.opportunities as OpportunityList).items[0]!

function topic(update: Partial<Opportunity>): Opportunity {
  return {
    ...base,
    lifecycle: 'accelerating',
    growth_status: 'observed',
    acceleration: 0.8,
    latam_gap: true,
    ...update,
  }
}

describe('actionSentence', () => {
  it.each<[string, Partial<Opportunity>, string]>([
    ['discard', { recommendation: 'discard' }, 'Mejor elige otro tema: ya se ha contado mucho'],
    [
      'wait_for_case sin datos suficientes',
      { recommendation: 'wait_for_case', growth_status: 'preliminary', lifecycle: 'unknown' },
      'Guárdalo para después: todavía hay pocos datos',
    ],
    [
      'wait_for_case con confianza baja',
      { recommendation: 'wait_for_case', confidence: 'low' },
      'Guárdalo para después: la evidencia todavía es débil',
    ],
    [
      'wait_for_case sin caso real',
      { recommendation: 'wait_for_case', confidence: 'medium' },
      'Guárdalo para después: todavía no hay un caso real',
    ],
    [
      'publish_now sin etapa',
      { recommendation: 'publish_now', lifecycle: 'unknown' },
      'Publícalo esta semana, aunque es pronto para saber si durará',
    ],
    [
      'publish_now ya cubierto',
      { recommendation: 'publish_now', latam_gap: false },
      'Publícalo esta semana con tu propio enfoque: en Latinoamérica ya se cuenta',
    ],
    ['publish_now', { recommendation: 'publish_now' }, 'Publícalo esta semana: está creciendo'],
    [
      'publish_now emergente',
      { recommendation: 'publish_now', lifecycle: 'emerging' },
      'Publícalo esta semana: empieza a crecer',
    ],
    [
      'find_angle en su pico',
      { recommendation: 'find_angle', lifecycle: 'peaking' },
      'Dale tu enfoque: ya está en su punto más alto',
    ],
    [
      'find_angle en descenso',
      { recommendation: 'find_angle', lifecycle: 'unknown', acceleration: -0.4 },
      'Dale tu enfoque: el tema empieza a bajar',
    ],
    [
      'find_angle sin etapa clara',
      { recommendation: 'find_angle', lifecycle: 'unknown', latam_gap: false },
      'Dale tu enfoque: interesa, pero aún no tiene una tendencia clara',
    ],
    [
      'find_angle ya cubierto',
      { recommendation: 'find_angle', latam_gap: false },
      'Dale tu enfoque: en Latinoamérica ya se cuenta mucho',
    ],
    [
      'find_angle sin encaje evaluado',
      { recommendation: 'find_angle', audience_fit_score: null },
      'Dale tu enfoque: aún no se ha evaluado si encaja con tu marca',
    ],
    [
      'find_angle con encaje bajo',
      { recommendation: 'find_angle', audience_fit_score: 45 },
      'Dale tu enfoque: interesa, pero encaja a medias con tu marca',
    ],
  ])('%s', (_, update, expected) => {
    expect(actionSentence(topic(update))).toBe(expected)
  })

  it('exposes every sentence so the copy tests can scan them', () => {
    expect(Object.values(ACTION_SENTENCES)).toHaveLength(14)
  })
})

describe('whyNowLine', () => {
  it('joins growth, sources, outliers and Latin American coverage', () => {
    expect(whyNowLine(topic({ source_count: 5, outlier_count: 0, latam_gap: true }))).toBe(
      'crece +80 % frente a los 3 días anteriores · 5 fuentes distintas · casi nadie lo cuenta en Latinoamérica',
    )
  })

  it('counts outliers in singular and plural', () => {
    expect(whyNowLine(topic({ source_count: 1, outlier_count: 1, latam_gap: false }))).toBe(
      'crece +80 % frente a los 3 días anteriores · 1 fuente distinta · 1 pieza rinde 3× o más de lo normal · ya se cuenta en Latinoamérica',
    )
    expect(whyNowLine(topic({ source_count: 0, outlier_count: 2, latam_gap: null }))).toBe(
      'crece +80 % frente a los 3 días anteriores · 2 piezas rinden 3× o más de lo normal',
    )
  })

  it('never says it grows when the topic is going down', () => {
    const line = whyNowLine(topic({ lifecycle: 'unknown', acceleration: -0.4, source_count: 3 }))
    expect(line).toMatch(/^el ritmo baja/)
    expect(line).not.toContain('crece')
  })

  it('says growth is not proven when the topic has no stage', () => {
    expect(
      whyNowLine(
        topic({ lifecycle: 'unknown', source_count: 0, outlier_count: 0, latam_gap: null }),
      ),
    ).toBe('sube +80\u00a0% frente a los 3 días anteriores, sin crecimiento demostrado')
  })

  it('does not claim growth with too little data', () => {
    const line = whyNowLine(
      topic({ growth_status: 'preliminary', source_count: 0, outlier_count: 0, latam_gap: null }),
    )
    expect(line).toBe('todavía hay pocos datos para medir su ritmo')
  })

  it('says the topic just appeared when the previous window was empty', () => {
    const line = whyNowLine(
      topic({ growth_status: 'estimated', source_count: 0, outlier_count: 0, latam_gap: null }),
    )
    expect(line).toBe('aparece ahora: en los 3 días anteriores no había piezas')
  })

  it('does not mention Latin America without a decided gap', () => {
    expect(whyNowLine(topic({ latam_gap: null }))).not.toContain('Latinoamérica')
  })

  it('is null when nothing was measured', () => {
    expect(
      whyNowLine(topic({ acceleration: 0, source_count: 0, outlier_count: 0, latam_gap: null })),
    ).toBeNull()
  })
})

describe('postIdea', () => {
  it('trims the idea and drops a blank one', () => {
    expect(postIdea(topic({ post_idea: '  Una idea  ' }))).toBe('Una idea')
    expect(postIdea(topic({ post_idea: '  ' }))).toBeNull()
    expect(postIdea(topic({ post_idea: null }))).toBeNull()
  })
})
