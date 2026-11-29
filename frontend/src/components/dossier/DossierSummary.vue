<script setup lang="ts">
import InfoTip from '@/components/layout/InfoTip.vue'
import { HELP } from '@/lib/helpText'
import { computed, ref } from 'vue'

import type { QueryState } from '@/api/opportunities'
import { countLabel } from '@/lib/evidenceFormat'
import { formatFit, NOT_AVAILABLE, windowTotals } from '@/lib/opportunityFormat'
import type { components } from '@/types/api'

import { CARD_CLASS, CARD_TITLE_CLASS } from './dossierClasses'

type Schemas = components['schemas']

const { opportunity, timeline } = defineProps<{
  opportunity: Schemas['Opportunity']
  timeline: QueryState<Schemas['OpportunityTimeline'] | null>
}>()

const isWhyOpen = ref(false)

const totals = computed(() => windowTotals(timeline.data?.points ?? []))
const newPieces = computed(() => {
  if (timeline.isPending) return '…'
  return totals.value ? countLabel(totals.value.current, 'pieza', 'piezas') : NOT_AVAILABLE
})
const newPiecesNote = computed(() =>
  totals.value ? `en los últimos 3 días · antes ${totals.value.previous}` : 'nuevas en 3 días',
)

const TILE_CLASS = 'flex min-w-0 flex-[1_1_180px] flex-col gap-0.5 rounded-tile bg-card px-5 py-4'
const TILE_VALUE_CLASS =
  'font-display text-[26px] leading-[1.1] font-semibold tracking-[-0.02em] whitespace-nowrap'
</script>

<template>
  <div class="flex flex-col gap-4">
    <!-- Resumen en tres cifras: crecimiento, encaje y fuentes. El detalle de cada una sigue abajo. -->
    <div class="flex flex-wrap gap-2">
      <div :class="TILE_CLASS">
        <span :class="TILE_VALUE_CLASS">{{ newPieces }}</span>
        <span class="flex items-center gap-0.5 text-sm text-ink-soft">
          {{ newPiecesNote }}
          <InfoTip label="las piezas nuevas" :text="HELP.tileNewPieces" />
        </span>
      </div>
      <div :class="TILE_CLASS">
        <span :class="TILE_VALUE_CLASS">{{ formatFit(opportunity.audience_fit_score) }}</span>
        <span class="flex items-center gap-0.5 text-sm text-ink-soft">
          encaje con tu marca · evaluación editorial
          <InfoTip label="el encaje con tu marca" :text="HELP.tileFit" />
        </span>
      </div>
      <div :class="TILE_CLASS">
        <span :class="TILE_VALUE_CLASS">
          {{ countLabel(opportunity.source_count, 'fuente', 'fuentes') }}
        </span>
        <span class="flex items-center gap-0.5 text-sm text-ink-soft">
          un medio o canal cuenta una vez
          <InfoTip label="las fuentes" :text="HELP.tileSources" />
        </span>
      </div>
    </div>

    <section
      data-agent="dossier-why"
      aria-label="Por qué importa"
      :class="[CARD_CLASS, 'flex-col gap-2.5']"
    >
      <h2 :class="[CARD_TITLE_CLASS, 'flex items-center gap-1.5']">
        Por qué importa
        <InfoTip label="Por qué importa" :text="HELP.whyItMatters" />
      </h2>
      <p class="text-[17px] leading-[1.55] text-ink-read" :class="{ 'line-clamp-3': !isWhyOpen }">
        {{ opportunity.why_it_matters }}
      </p>
      <button
        type="button"
        :aria-expanded="isWhyOpen"
        class="self-start text-sm font-semibold underline underline-offset-4"
        @click="isWhyOpen = !isWhyOpen"
      >
        {{ isWhyOpen ? 'Ver menos' : 'Leer completo' }}
      </button>
    </section>
  </div>
</template>
