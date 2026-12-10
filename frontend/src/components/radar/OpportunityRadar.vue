<script setup lang="ts">
import {
  useElementSize,
  useMediaQuery,
  useMutationObserver,
  usePreferredReducedMotion,
  useTimeoutFn,
} from '@vueuse/core'
import type { ECElementEvent } from 'echarts/core'
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'

import HoverHint from '@/components/layout/HoverHint.vue'
import InfoTip from '@/components/layout/InfoTip.vue'
import LifecycleChip from '@/components/opportunities/LifecycleChip.vue'
import { bubbleAnchor, stageAnchor } from '@/lib/agentTargets'
import { VChart } from '@/lib/echarts'
import { HELP } from '@/lib/helpText'
import {
  bubblePosition,
  buildRadarOption,
  PLOT_ASPECT,
  resolveRadarPalette,
  SWEEP,
  translateTo,
} from '@/lib/radarChart'
import { LIFECYCLES, type Lifecycle } from '@/lib/radarQuery'
import { RADAR_TOP, type RadarView } from '@/lib/radarView'

import RadarSelectionLayer from './RadarSelectionLayer.vue'
import RadarSweep from './RadarSweep.vue'

const {
  view,
  hoveredId,
  sweepKey,
  showsAll,
  showsHoverCard = true,
} = defineProps<{
  view: RadarView
  hoveredId: string | null
  // Cambia cuando Rad empieza a leer datos: remonta el gráfico y repite el barrido (DESIGN.md §7).
  sweepKey: string
  // Sin filtros, el radar enseña los primeros por oportunidad; `true`, todos.
  showsAll: boolean
  // Durante el vistazo de Rad la tarjeta flotante taparía sus chips, y el panel ya enseña el tema.
  showsHoverCard?: boolean
}>()

const emit = defineEmits<{
  select: [id: string]
  hover: [id: string | null]
  toggleAll: []
  filterStage: [stage: Lifecycle]
}>()

// DESIGN.md §6: en un área estrecha las etiquetas se pisan y queda la tarjeta flotante.
const LABELS_MIN_WIDTH_PX = 640
const DATA_LINE = 'absolute bg-data-line'
const QUADRANT_NOTE = 'absolute z-[1] cursor-help text-[13px] text-muted-foreground'
// La misma selección que los contadores (CounterFilter): activo, anillo de Tinta de 2 px.
const STAGE_FILTER_CLASS =
  'rounded-full transition-[box-shadow,scale] duration-150 ease-out hover:not-aria-pressed:ring-1 hover:not-aria-pressed:ring-foreground/25 active:scale-[0.98] aria-pressed:ring-2 aria-pressed:ring-foreground'
// Capas del área: nombres de cuadrante y mira (z-1) quedan bajo las burbujas; anillos, ping y
// tarjeta flotante (z-3 y z-4, RadarSelectionLayer) van encima.
const CHART_LAYER = 'relative z-[2]'
// D13: anillos y etiquetas esperan a que el haz termine de pasar.
const SWEEP_END_MS = SWEEP.delayMs + SWEEP.durationMs

const plot = useTemplateRef('plot')
const { width, height } = useElementSize(plot)
// En escritorio el Radar cabe en la ventana (App.vue): el área llena el alto que queda en vez de
// guardar su proporción. En móvil la página hace scroll y la proporción se mantiene.
const fillsHeight = useMediaQuery('(min-width: 1024px)')
const plotSize = computed(() => ({ width: width.value, height: height.value }))
// El gráfico se monta con el tamaño ya medido: las entradas se programan en su primer render, y
// una actualización a mitad del barrido (las etiquetas al conocer el ancho) las adelantaría.
const isMeasured = computed(() => width.value > 0)
const showLabels = computed(() => width.value >= LABELS_MIN_WIDTH_PX)
const motionPreference = usePreferredReducedMotion()
const reducedMotion = computed(() => motionPreference.value === 'reduce')
// Los colores viven en main.css (DESIGN.md §11) y el canvas no lee `var()`: se vuelven a leer
// cuando cambia la clase de <html>, que es como se cambia de tema (composables/useTheme.ts).
const readPalette = () => resolveRadarPalette(getComputedStyle(document.documentElement))
const palette = shallowRef(readPalette())
useMutationObserver(document.documentElement, () => (palette.value = readPalette()), {
  attributeFilter: ['class'],
})

const hovered = computed(
  () => view.plotted.find((opportunity) => opportunity.id === hoveredId) ?? null,
)

// El gráfico se remonta al medir el área y con cada `sweepKey`, y cada montaje repite el barrido.
const isSweeping = ref(false)
const { start: startSweepTimer } = useTimeoutFn(() => (isSweeping.value = false), SWEEP_END_MS, {
  immediate: false,
})
watch([isMeasured, () => sweepKey], ([measured]) => {
  if (!measured) return
  isSweeping.value = true
  startSweepTimer()
})

const option = computed(() =>
  buildRadarOption({
    plotted: view.plotted,
    dimmedIds: view.dimmedIds,
    selectedId: view.selected?.id ?? null,
    hoveredId,
    palette: palette.value,
    reducedMotion: reducedMotion.value,
    showLabels: showLabels.value,
    entering: isSweeping.value && !reducedMotion.value,
  }),
)

// D3 del plan fe-radar-view: sin encaje no hay burbuja, y la nota dice cuántas faltan.
const unevaluatedNote = computed(() => {
  const count = view.unevaluatedCount
  if (count === 0) return null
  if (count === 1) return '1 tema sin evaluar no aparece en el radar'
  return `${count} temas sin evaluar no aparecen en el radar`
})

// Con un filtro el radar ya enseña todo lo que lo cumple: el límite solo se nombra sin filtros.
const limitNote = computed(() => {
  if (view.isFiltered || view.plottableCount <= RADAR_TOP) return null
  return showsAll
    ? { text: `Los ${view.plottableCount} temas.`, action: `Ver solo los ${RADAR_TOP} primeros` }
    : {
        text: `Los ${RADAR_TOP} primeros por oportunidad.`,
        action: `Ver los ${view.plottableCount}`,
      }
})

// Cada burbuja lleva el id de su oportunidad como `name` (radarChart.ts).
const selectBubble = (event: ECElementEvent) => emit('select', event.name)
const hoverBubble = (event: ECElementEvent) => emit('hover', event.name)
const leaveBubble = () => emit('hover', null)
</script>

<template>
  <!-- `overflow-x-clip`: en un área estrecha la tarjeta flotante se sale del radar, y sin recorte
       la página haría scroll horizontal (DESIGN.md §6). -->
  <section
    aria-label="Radar de oportunidades"
    class="flex min-w-0 flex-col gap-3 overflow-x-clip rounded-card bg-card px-5 pt-5 pb-4 lg:min-h-0 lg:flex-1"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <slot name="title">
        <h2
          class="flex items-center gap-1.5 font-display text-[22px] leading-tight font-semibold tracking-[-0.02em]"
        >
          Radar
          <InfoTip label="el radar" :text="HELP.radar" />
        </h2>
      </slot>
      <!-- La leyenda es HTML para que sea accesible (DESIGN.md §8) y filtra por etapa, como los
           contadores de la cabecera; el chip explica la etapa al pasar el cursor. -->
      <div role="group" aria-label="Filtrar por etapa" class="flex flex-wrap gap-1.5">
        <button
          v-for="lifecycle in LIFECYCLES"
          :key="lifecycle"
          type="button"
          :data-agent="stageAnchor(lifecycle)"
          :aria-pressed="view.activeStage === lifecycle"
          :class="STAGE_FILTER_CLASS"
          @click="emit('filterStage', lifecycle)"
        >
          <LifecycleChip :lifecycle size="sm" />
        </button>
      </div>
    </div>
    <div class="relative flex flex-col pt-1 pb-[30px] pl-[30px] lg:min-h-0 lg:flex-1">
      <HoverHint :text="HELP.axisGrowth">
        <span
          class="absolute top-1/2 left-0 -translate-y-1/2 rotate-180 cursor-help text-[13px] whitespace-nowrap text-muted-foreground [writing-mode:vertical-rl]"
        >
          Crecimiento ↑
        </span>
      </HoverHint>
      <div
        class="absolute right-0 bottom-0 left-[30px] flex justify-between text-[13px] text-muted-foreground"
      >
        <span>0</span>
        <HoverHint :text="HELP.axisFit">
          <span class="cursor-help">Encaje con tu marca →</span>
        </HoverHint>
        <span>100</span>
      </div>
      <!-- `max-w-full`: con `aspect-ratio`, el alto mínimo ensancharía el área a 533 px; así, en
           un área estrecha el radar solo crece en alto. -->
      <div
        ref="plot"
        class="relative isolate min-h-[240px] max-w-full rounded-tile bg-plot lg:flex-1"
        :style="fillsHeight ? undefined : { aspectRatio: PLOT_ASPECT }"
      >
        <div
          class="absolute top-0 right-0 bottom-1/2 left-1/2 rounded-tr-tile bg-signal-wash"
          aria-hidden="true"
        />
        <div :class="[DATA_LINE, 'inset-y-0 left-1/2 w-px']" aria-hidden="true" />
        <div :class="[DATA_LINE, 'inset-x-0 top-1/2 h-px']" aria-hidden="true" />
        <HoverHint :text="HELP.quadrantPriority">
          <span class="absolute top-3 right-4 z-[1] cursor-help text-sm font-semibold"
            >Prioridad</span
          >
        </HoverHint>
        <HoverHint :text="HELP.quadrantGrowthOnly">
          <span :class="[QUADRANT_NOTE, 'top-3 left-4']">Crece, pero no es para tu marca</span>
        </HoverHint>
        <HoverHint :text="HELP.quadrantFitOnly">
          <span :class="[QUADRANT_NOTE, 'right-4 bottom-3']">Es para tu marca, pero no crece</span>
        </HoverHint>
        <HoverHint :text="HELP.quadrantWeak">
          <span :class="[QUADRANT_NOTE, 'bottom-3 left-4']">Poca señal</span>
        </HoverHint>
        <div v-if="isMeasured" :key="sweepKey" class="absolute inset-0">
          <RadarSweep />
          <VChart
            :class="CHART_LAYER"
            autoresize
            :option="option"
            @click="selectBubble"
            @mouseover="hoverBubble"
            @mouseout="leaveBubble"
          />
          <RadarSelectionLayer
            :selected="view.selected"
            :hovered="hovered"
            :hover-card="showsHoverCard"
            :size="plotSize"
            :sweeping="isSweeping"
          />
          <!-- Las burbujas son canvas: la presencia de Rad apunta a estas anclas invisibles, una
               en el centro de cada burbuja (plan fe-radar-agent, D8). -->
          <span
            v-for="opportunity in view.plotted"
            :key="opportunity.id"
            :data-agent="bubbleAnchor(opportunity.id)"
            class="pointer-events-none absolute top-0 left-0 size-0"
            :style="{ transform: translateTo(bubblePosition(opportunity, plotSize)) }"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
    <!-- DESIGN.md §7: el latido codifica la aceleración, y la nota lo dice. -->
    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[13px]">
      <p class="text-muted-foreground">
        Laten las que crecen: más rápido, más aceleran. El tamaño es la fuerza de la evidencia.
      </p>
      <p v-if="limitNote" class="flex items-baseline gap-1.5 text-muted-foreground">
        {{ limitNote.text }}
        <button
          type="button"
          class="font-semibold text-foreground underline underline-offset-4 transition-colors duration-150 ease-out hover:decoration-signal"
          @click="emit('toggleAll')"
        >
          {{ limitNote.action }}
        </button>
      </p>
    </div>
    <p v-if="unevaluatedNote" class="text-[13.5px] text-muted-foreground">{{ unevaluatedNote }}</p>
  </section>
</template>
