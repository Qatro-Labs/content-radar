import { countLabel } from '@/lib/evidenceFormat'
import { isDescending } from '@/lib/lifecycle'
import type { components } from '@/types/api'

type Opportunity = components['schemas']['Opportunity']

// Lectura de un tema para quien no es de marketing (DESIGN.md §9, B3 · 28/11): una frase que dice
// qué hacer y una línea con lo medido. Todo sale de campos calculados en Python (CLAUDE.md §2.3).
export const ACTION_SENTENCES = {
  discard: 'Mejor elige otro tema: ya se ha contado mucho',
  waitForCase: 'Guárdalo para después: todavía no hay un caso real ni datos suficientes',
  publishUnproven: 'Publícalo esta semana, aunque es pronto para saber si durará',
  publishCovered: 'Publícalo esta semana con tu propio enfoque: en Latinoamérica ya se cuenta',
  publishGrowing: 'Publícalo esta semana: está creciendo',
  angleDescending: 'Dale tu enfoque: el tema empieza a bajar',
  anglePeaking: 'Dale tu enfoque: ya está en su punto más alto',
  angleCovered: 'Dale tu enfoque: en Latinoamérica ya se cuenta mucho',
  angle: 'Dale tu enfoque: interesa, pero encaja a medias con tu marca',
} as const

const SEPARATOR = ' · '
const PERCENT_SUFFIX = ' %'

function publishSentence(o: Opportunity): string {
  // `publish_now` con etapa `unknown`: la regla de §7 publica sin crecimiento demostrado.
  if (o.lifecycle === 'unknown') return ACTION_SENTENCES.publishUnproven
  if (o.latam_gap === false) return ACTION_SENTENCES.publishCovered
  return ACTION_SENTENCES.publishGrowing
}

function angleSentence(o: Opportunity): string {
  if (isDescending(o)) return ACTION_SENTENCES.angleDescending
  if (o.lifecycle === 'peaking') return ACTION_SENTENCES.anglePeaking
  if (o.latam_gap === false) return ACTION_SENTENCES.angleCovered
  return ACTION_SENTENCES.angle
}

export function actionSentence(o: Opportunity): string {
  switch (o.recommendation) {
    case 'discard':
      return ACTION_SENTENCES.discard
    case 'wait_for_case':
      return ACTION_SENTENCES.waitForCase
    case 'publish_now':
      return publishSentence(o)
    case 'find_angle':
      return angleSentence(o)
  }
}

// Sobre el porcentaje redondeado que se lee: −0,004 es «0 %» y no se cuenta como bajada.
function paceText(o: Opportunity): string | null {
  const percent = Math.round(o.acceleration * 100)
  if (isDescending(o) || percent < 0) return 'el ritmo baja'
  if (percent === 0) return null
  return `crece +${percent}${PERCENT_SUFFIX} frente a los 3 días anteriores`
}

function outliersText(count: number): string | null {
  if (count === 0) return null
  return count === 1
    ? '1 pieza rinde 3× más que lo normal'
    : `${count} piezas rinden 3× más que lo normal`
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
