import type { LocationQuery } from 'vue-router'

import { BRIEF_PARAM } from '@/lib/briefView'
import { foldForSearch } from '@/lib/exploreView'
import { SAVED_BRIEF_PARAM } from '@/lib/savedBriefs'
import type { components } from '@/types/api'

type Opportunity = components['schemas']['Opportunity']

// La semana es la única puerta para escribir (DESIGN.md §9, D1 · 28/11): el brief de un tema se
// abre en un panel lateral de la semana con `?brief_topic=<id>`.
export const WEEK_BRIEF_PARAM = 'brief_topic'
export const OTHER_TOPICS_LIMIT = 5

export function otherTopics(
  items: readonly Opportunity[],
  excludeIds: ReadonlySet<string>,
  text: string,
  limit: number = OTHER_TOPICS_LIMIT,
): Opportunity[] {
  const folded = foldForSearch(text.trim())
  return items
    .filter((o) => !excludeIds.has(o.id) && foldForSearch(o.topic).includes(folded))
    .slice(0, limit)
}

// `/create` sigue abriendo briefs guardados y enlaces a un tema (calendario, Briefs, la paleta);
// sin nada que abrir, ya no es una entrada: lleva a la semana. `parent` solo no basta: la versión
// nueva de un brief se escribe sobre su tema.
const STUDIO_PARAMS = [SAVED_BRIEF_PARAM, BRIEF_PARAM.opportunity]

export function isBareCreate(query: LocationQuery): boolean {
  return STUDIO_PARAMS.every((param) => !query[param])
}
