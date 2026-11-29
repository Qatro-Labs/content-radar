import { describe, expect, it } from 'vitest'

import fixture from '@fixtures/opportunities.json'
import type { components } from '@/types/api'

import { neutralBrandText, neutralizeOpportunity } from '../brandNeutral'

type Opportunity = components['schemas']['Opportunity']
type OpportunityList = components['schemas']['OpportunityList']

// TS lee los enums del JSON como `string`; el fixture cumple el contrato `OpportunityList`.
const base = (fixture.opportunities as OpportunityList).items[0]!

describe('neutralBrandText', () => {
  it.each([
    ['encaje alto con la audiencia de 30X (≥ 60).', 'encaje alto con tu audiencia (≥ 60).'],
    ['el encaje con la audiencia de 30X es alto', 'el encaje con tu audiencia es alto'],
    ['encaja con los pilares de 30X', 'encaja con los temas de tu marca'],
    ['según el perfil de 30X', 'según el perfil de tu marca'],
    ['aún no se cubre en LATAM', 'aún no se cubre en Latinoamérica'],
    ['un directivo de 30X', 'un directivo de tu marca'],
    ['lo mide 30X Signal', 'lo mide Signal'],
    ['sin cambios: 70 % de negocio, 3×', 'sin cambios: 70 % de negocio, 3×'],
  ])('%j', (input, expected) => {
    expect(neutralBrandText(input)).toBe(expected)
  })
})

describe('neutralizeOpportunity', () => {
  it('rewrites every server-written text field and nothing else', () => {
    const original: Opportunity = {
      ...base,
      why_it_matters: 'Importa a la audiencia de 30X.',
      recommendation_reason: 'Publicar ya: aún no se cubre en LATAM.',
      lifecycle_reason: 'Encaja con 30X, sin tendencia.',
      limitations: ['Poca evidencia en LATAM.'],
      audience_fit_criteria: [
        {
          ...base.audience_fit_criteria![0]!,
          justification: 'Encaja con los pilares de 30X.',
        },
      ],
    }

    const neutral = neutralizeOpportunity(original)

    expect(neutral.why_it_matters).toBe('Importa a tu audiencia.')
    expect(neutral.recommendation_reason).toBe('Publicar ya: aún no se cubre en Latinoamérica.')
    expect(neutral.lifecycle_reason).toBe('Encaja con tu marca, sin tendencia.')
    expect(neutral.limitations).toEqual(['Poca evidencia en Latinoamérica.'])
    expect(neutral.audience_fit_criteria![0]!.justification).toBe(
      'Encaja con los temas de tu marca.',
    )
    expect(neutral.opportunity_score).toBe(base.opportunity_score)
    expect(original.why_it_matters).toBe('Importa a la audiencia de 30X.')
  })

  it('rewrites the brand in the post idea and keeps a missing one', () => {
    expect(neutralizeOpportunity({ ...base, post_idea: 'Lo que 30X enseña' }).post_idea).toBe(
      'Lo que tu marca enseña',
    )
    expect(neutralizeOpportunity({ ...base, post_idea: null }).post_idea).toBeNull()
  })
})
