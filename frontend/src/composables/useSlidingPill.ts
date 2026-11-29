import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import {
  computed,
  onMounted,
  ref,
  watch,
  type CSSProperties,
  type Ref,
  type WatchSource,
} from 'vue'

import { EASE_OUT, PILL_SLIDE_MS, pillInversion, type PillBox } from '@/lib/motion'

// Propuesta A (29/11): el fondo de la pestaña activa es una sola píldora que se desliza de una a
// otra. Se coloca sobre la pestaña activa sin animar y después se anima con `transform` desde
// donde estaba.
export function useSlidingPill(options: {
  group: Ref<HTMLElement | null>
  pill: Ref<HTMLElement | null>
  activeSelector: string
  active: WatchSource
}) {
  const { group, pill, activeSelector, active } = options
  const box = ref<PillBox | null>(null)
  const motion = usePreferredReducedMotion()

  function measure(): PillBox | null {
    const target = group.value?.querySelector<HTMLElement>(activeSelector)
    if (!target) return null
    return {
      left: target.offsetLeft,
      top: target.offsetTop,
      width: target.offsetWidth,
      height: target.offsetHeight,
    }
  }

  function place() {
    box.value = measure()
  }

  function slide() {
    const from = box.value
    place()
    const element = pill.value
    if (!from || !box.value || !element || motion.value === 'reduce') return
    const start = pillInversion(from, box.value)
    // jsdom no implementa la Web Animations API.
    if (start === null || typeof element.animate !== 'function') return
    element.animate([{ transform: start }, { transform: 'none' }], {
      duration: PILL_SLIDE_MS,
      easing: EASE_OUT,
    })
  }

  onMounted(place)
  watch(active, slide, { flush: 'post' })
  useResizeObserver(group, place)

  const pillStyle = computed<CSSProperties>(() => {
    if (box.value === null) return { opacity: 0 }
    const { left, top, width, height } = box.value
    return { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` }
  })

  return { pillStyle }
}
