<script setup lang="ts">
import { useResizeObserver } from '@vueuse/core'
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'

import { USING_FIXTURES } from '@/api/opportunities'
import { useSlidingPill } from '@/composables/useSlidingPill'
import { HELP } from '@/lib/helpText'
import { currentNavEntry, NAV_SHORTCUTS, NAV_VIEWS } from '@/lib/navigation'
import { centeredScrollLeft, edgeFades } from '@/lib/navScroll'
import { RouteName } from '@/router'

import AuthControl from './AuthControl.vue'
import DataStatus from './DataStatus.vue'
import HoverHint from './HoverHint.vue'
import SearchButton from './SearchButton.vue'
import ThemeToggle from './ThemeToggle.vue'

const route = useRoute()

function isCurrent(name: string): boolean {
  return currentNavEntry(route.name)?.name === name
}

// Propuesta B (28/11): en pantallas estrechas la nav se desliza en una fila, con la vista actual
// centrada y un degradado en el borde que todavía esconde entradas. Desde 768 px cabe y no cambia.
const FADE_WIDTH = '24px'
const nav = useTemplateRef<HTMLElement>('nav')
const fades = ref({ start: false, end: false })

function updateFades() {
  if (nav.value) fades.value = edgeFades(nav.value)
}

function centerCurrent() {
  const bar = nav.value
  const link = bar?.querySelector<HTMLElement>('[aria-current="page"]')
  if (!bar || !link) return
  bar.scrollLeft = centeredScrollLeft(bar, { left: link.offsetLeft, width: link.offsetWidth })
  updateFades()
}

onMounted(centerCurrent)
watch(
  () => route.name,
  () => void nextTick(centerCurrent),
)
useResizeObserver(nav, updateFades)

const { pillStyle } = useSlidingPill({
  group: nav,
  pill: useTemplateRef<HTMLElement>('pill'),
  activeSelector: '[aria-current="page"]',
  active: () => route.name,
})

const navMask = computed(() => {
  const { start, end } = fades.value
  if (!start && !end) return undefined
  const edge = (faded: boolean) => (faded ? 'transparent' : '#000')
  return {
    maskImage: `linear-gradient(to right, ${edge(start)}, #000 ${FADE_WIDTH}, #000 calc(100% - ${FADE_WIDTH}), ${edge(end)})`,
  }
})
</script>

<template>
  <!-- Una sola fila desde 768px, en el orden del DOM. Por debajo, el orden visual cambia: arriba
       el logo con la búsqueda y la cuenta a la derecha, y la nav ocupa sola la segunda fila. El
       estado de los datos solo cabe desde 1280px; por debajo se oculta. -->
  <header class="flex flex-wrap items-center gap-x-2 gap-y-3 md:flex-nowrap md:gap-x-6">
    <RouterLink
      :to="{ name: RouteName.Topics }"
      class="order-1 flex h-11 shrink-0 items-center gap-2 rounded-[10px] font-display text-xl font-bold tracking-[-0.03em] whitespace-nowrap md:order-none"
    >
      <span class="size-3.5 rounded-[4px] bg-signal" aria-hidden="true" />
      Signal
    </RouterLink>

    <nav
      ref="nav"
      aria-label="Vistas"
      class="relative order-4 -my-0.5 flex w-full items-center gap-1 overflow-x-auto py-0.5 [scrollbar-width:none] md:order-none md:w-auto md:shrink-0 md:overflow-visible [&::-webkit-scrollbar]:hidden"
      :style="navMask"
      @scroll.passive="updateFades"
    >
      <span
        ref="pill"
        aria-hidden="true"
        class="absolute origin-top-left rounded-[10px] bg-card"
        :style="pillStyle"
      />
      <HoverHint v-for="view in NAV_VIEWS" :key="view.name" :text="view.help">
        <RouterLink
          :to="{ name: view.name }"
          :data-agent="view.agentTarget"
          :aria-current="isCurrent(view.name) ? 'page' : undefined"
          class="relative flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] px-3.5 text-sm font-medium whitespace-nowrap text-ink-soft transition-colors duration-150 ease-out hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground md:flex-none"
        >
          <component :is="view.icon" class="size-4 shrink-0" :stroke-width="2" aria-hidden="true" />
          {{ view.label }}
        </RouterLink>
      </HoverHint>
    </nav>

    <div class="order-2 ml-auto flex min-w-0 md:order-none md:ml-0 lg:flex-1">
      <SearchButton />
    </div>

    <!-- Atajos aparte de las cinco vistas (DESIGN.md §9). Solo el icono, con el nombre en el tooltip: con texto, la cabecera no cabe en 1440 px. -->
    <div role="group" aria-label="Atajos" class="order-3 flex shrink-0 gap-2 md:order-none">
      <HoverHint v-for="shortcut in NAV_SHORTCUTS" :key="shortcut.name" :text="shortcut.help">
        <RouterLink
          :to="{ name: shortcut.name }"
          :data-agent="shortcut.agentTarget"
          :aria-current="isCurrent(shortcut.name) ? 'page' : undefined"
          :aria-label="shortcut.label"
          class="flex size-11 items-center justify-center rounded-[10px] bg-card text-sm font-semibold whitespace-nowrap text-foreground transition-colors duration-150 ease-out hover:bg-secondary-hover aria-[current=page]:bg-foreground aria-[current=page]:text-background"
        >
          <component
            :is="shortcut.icon"
            class="size-4 shrink-0"
            :stroke-width="2"
            aria-hidden="true"
          />
          <span class="sr-only">{{ shortcut.label }}</span>
        </RouterLink>
      </HoverHint>
    </div>

    <div class="hidden shrink-0 items-center gap-x-4 xl:flex">
      <HoverHint :text="HELP.lastCollection"><DataStatus /></HoverHint>
      <HoverHint v-if="route.name === RouteName.Topics" :text="HELP.period">
        <span class="text-[13px] font-medium whitespace-nowrap text-ink-soft">Últimos 7 días</span>
      </HoverHint>
    </div>
    <span
      v-if="USING_FIXTURES"
      class="order-3 shrink-0 rounded-full bg-sample px-3 py-1.5 text-[13px] font-medium whitespace-nowrap text-notice-foreground md:order-none"
    >
      Datos de ejemplo
    </span>

    <ThemeToggle class="order-3 shrink-0 md:order-none md:ml-auto lg:ml-0" />
    <AuthControl class="order-3 shrink-0 md:order-none" />
  </header>
</template>
