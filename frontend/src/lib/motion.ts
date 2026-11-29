// DESIGN.md §7: los textos del panel y del bento entran con fundido y 4 px de subida al cambiar
// de selección. Con movimiento reducido, aparecen sin animación.
export const TEXT_ENTER_CLASS =
  'animate-in fade-in slide-in-from-bottom-1 duration-300 ease-out motion-reduce:animate-none'

// Propuesta A (29/11): al cambiar de página, la vista nueva se funde. La anterior se va sin
// animación, para que la nueva se monte en el mismo instante que antes (Rad mide sus objetivos
// nada más navegar).
export const PAGE_ENTER_CLASS =
  'animate-in fade-in animation-duration-[220ms] ease-out motion-reduce:animate-none'

// Tarjetas y filas entran como las del ranking: 6 px de subida, 40 ms entre una y la siguiente.
export const LIST_ENTER_CLASS =
  'animate-in fade-in slide-in-from-bottom-[6px] animation-duration-[420ms] ease-out fill-mode-backwards motion-reduce:animate-none'

const LIST_STAGGER_MS = 40
// A partir de aquí todas entran a la vez: en una lista larga, la última no espera medio segundo.
const LIST_STAGGER_MAX_ITEMS = 8

export function staggerDelay(index: number): string {
  return `${Math.min(index, LIST_STAGGER_MAX_ITEMS) * LIST_STAGGER_MS}ms`
}

export const PILL_SLIDE_MS = 240
export const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)'

export interface PillBox {
  left: number
  top: number
  width: number
  height: number
}

// La píldora ya está en su sitio nuevo; esta transformación la devuelve al anterior para animar
// desde ahí solo con `transform` (DESIGN.md §7: nada de animar `left` ni `width`).
export function pillInversion(from: PillBox, to: PillBox): string | null {
  if (from.width === 0 || to.width === 0) return null
  const dx = from.left - to.left
  const dy = from.top - to.top
  const stretch = from.width / to.width
  if (dx === 0 && dy === 0 && stretch === 1) return null
  return `translate(${dx}px, ${dy}px) scaleX(${stretch})`
}
