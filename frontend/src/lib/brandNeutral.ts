import type { components } from '@/types/api'

type Opportunity = components['schemas']['Opportunity']

// Los textos que escribe el servidor (el LLM y las reglas de ranking) nombran a 30X y a LATAM, y la
// ejecución que se sirve está congelada (`DEMO_RUN_ID`): aunque cambie el backend, sus textos no.
// Hasta que cada marca tenga su análisis (etapa 4 del plan de usabilidad), se neutralizan al leerlos.
// Solo cambian palabras, nunca cifras. El orden importa: primero las frases largas, después «30X»
// suelto, para no dejar «la tu audiencia».
const REPLACEMENTS: readonly (readonly [RegExp, string])[] = [
  [/\bLa audiencia de 30X\b/g, 'Tu audiencia'],
  [/\bla audiencia de 30X\b/g, 'tu audiencia'],
  [/\blos pilares de 30X\b/g, 'los temas de tu marca'],
  // El producto se llama Signal: «30X Signal» pierde la marca, no se vuelve «tu marca Signal».
  [/\b30X Signal\b/g, 'Signal'],
  [/\b30X\b/g, 'tu marca'],
  [/\bLATAM\b/g, 'Latinoamérica'],
]

export function neutralBrandText(text: string): string {
  return REPLACEMENTS.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    text,
  )
}

export function neutralizeOpportunity<T extends Opportunity>(opportunity: T): T {
  return {
    ...opportunity,
    why_it_matters: neutralBrandText(opportunity.why_it_matters),
    recommendation_reason:
      opportunity.recommendation_reason == null
        ? opportunity.recommendation_reason
        : neutralBrandText(opportunity.recommendation_reason),
    lifecycle_reason: neutralBrandText(opportunity.lifecycle_reason),
    limitations: opportunity.limitations.map(neutralBrandText),
    post_idea:
      opportunity.post_idea == null
        ? opportunity.post_idea
        : neutralBrandText(opportunity.post_idea),
    audience_fit_criteria:
      opportunity.audience_fit_criteria == null
        ? opportunity.audience_fit_criteria
        : opportunity.audience_fit_criteria.map((criterion) => ({
            ...criterion,
            justification: neutralBrandText(criterion.justification),
          })),
  }
}
