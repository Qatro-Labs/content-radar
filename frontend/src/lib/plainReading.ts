import { countLabel } from '@/lib/evidenceFormat'
import { isDescending } from '@/lib/lifecycle'
import type { components } from '@/types/api'

type Opportunity = components['schemas']['Opportunity']

// Lectura de un tema para quien no es de marketing (DESIGN.md §9, B3 · 28/11): una frase que dice
// qué hacer y una línea con lo medido. Todo sale de campos calculados en Python (CLAUDE.md §2.3).
export const ACTION_SENTENCES = {
  discard: 'Mejor elige otro tema: ya se ha contado mucho',
  waitFewData: 'Guárdalo para después: todavía hay pocos datos',
  waitWeakEvidence: 'Guárdalo para después: la evidencia todavía es débil',
  waitNoCase: 'Guárdalo para después: todavía no hay un caso real',
  publishUnproven: 'Publícalo esta semana, aunque es pronto para saber si durará',
  publishCovered: 'Publícalo esta semana con tu propio enfoque: en Latinoamérica ya se cuenta',
  publishGrowing: 'Publícalo esta semana: está creciendo',
  publishEmerging: 'Publícalo esta semana: empieza a crecer',
  anglePeaking: 'Dale tu enfoque: ya está en su punto más alto',
  angleDescending: 'Dale tu enfoque: el tema empieza a bajar',
  angleNoStage: 'Dale tu enfoque: interesa, pero aún no tiene una tendencia clara',
  angleCovered: 'Dale tu enfoque: en Latinoamérica ya se cuenta mucho',
  angleNoFit: 'Dale tu enfoque: aún no se ha evaluado si encaja con tu marca',
  angleLowFit: 'Dale tu enfoque: interesa, pero encaja a medias con tu marca',
} as const

const SEPARATOR = ' · '
const PERCENT_SUFFIX = ' %'

// Cada frase sigue la regla de `recommend()` (backend/app/intelligence/ranking.py, CLAUDE.md §7)
// que da esa recomendación, en el mismo orden: la frase nunca afirma más que la regla.
function waitSentence(o: Opportunity): string {
  if (o.growth_status === 'preliminary') return ACTION_SENTENCES.waitFewData
  if (o.confidence === 'low') return ACTION_SENTENCES.waitWeakEvidence
  return ACTION_SENTENCES.waitNoCase
}

function publishSentence(o: Opportunity): string {
  // `publish_now` con etapa `unknown`: la regla de §7 publica sin crecimiento demostrado.
  if (o.lifecycle === 'unknown') return ACTION_SENTENCES.publishUnproven
  if (o.latam_gap === false) return ACTION_SENTENCES.publishCovered
  // `emerging` no pasa la puerta del p-valor (§7): se dice que empieza, no que crece.
  if (o.lifecycle === 'emerging') return ACTION_SENTENCES.publishEmerging
  return ACTION_SENTENCES.publishGrowing
}

function angleSentence(o: Opportunity): string {
  if (o.lifecycle === 'peaking') return ACTION_SENTENCES.anglePeaking
  if (o.lifecycle === 'unknown') {
    return isDescending(o) ? ACTION_SENTENCES.angleDescending : ACTION_SENTENCES.angleNoStage
  }
  if (o.latam_gap === false) return ACTION_SENTENCES.angleCovered
  if (o.audience_fit_score == null) return ACTION_SENTENCES.angleNoFit
  return ACTION_SENTENCES.angleLowFit
}

export function actionSentence(o: Opportunity): string {
  switch (o.recommendation) {
    case 'discard':
      return ACTION_SENTENCES.discard
    case 'wait_for_case':
      return waitSentence(o)
    case 'publish_now':
      return publishSentence(o)
    case 'find_angle':
      return angleSentence(o)
  }
}

// Lo que se dice del ritmo depende del tipo de evidencia (CLAUDE.md §2.5): con pocos datos no se
// habla de crecimiento, y sin etapa la subida se dice sin demostrar. Sobre el porcentaje redondeado
// que se lee: −0,004 es «0 %» y no se cuenta como bajada.
function paceText(o: Opportunity): string | null {
  if (o.growth_status === 'preliminary') return 'todavía hay pocos datos para medir su ritmo'
  const percent = Math.round(o.acceleration * 100)
  if (isDescending(o) || percent < 0) return 'el ritmo baja'
  if (o.growth_status === 'estimated') {
    return 'aparece ahora: en los 3 días anteriores no había piezas'
  }
  if (percent === 0) return null
  const growth = `+${percent}${PERCENT_SUFFIX} frente a los 3 días anteriores`
  if (o.lifecycle === 'unknown') return `sube ${growth}, sin crecimiento demostrado`
  return `crece ${growth}`
}

function outliersText(count: number): string | null {
  if (count === 0) return null
  return count === 1
    ? '1 pieza rinde 3× o más de lo normal'
    : `${count} piezas rinden 3× o más de lo normal`
}

const LATAM_TEXT = new Map<boolean | null, string | null>([
  [true, 'casi nadie lo cuenta en Latinoamérica'],
  [false, 'ya se cuenta en Latinoamérica'],
  [null, null],
])

export function whyNowLine(o: Opportunity): string | null {
  const parts = [
    paceText(o),
    o.source_count > 0 ? countLabel(o.source_count, 'fuente distinta', 'fuentes distintas') : null,
    outliersText(o.outlier_count),
    LATAM_TEXT.get(o.latam_gap) ?? null,
  ].filter((p): p is string => p !== null)
  return parts.length > 0 ? parts.join(SEPARATOR) : null
}

export function postIdea(o: Pick<Opportunity, 'post_idea'>): string | null {
  const idea = o.post_idea?.trim()
  return idea ? idea : null
}
