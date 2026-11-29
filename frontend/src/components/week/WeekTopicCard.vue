<script setup lang="ts">
import { computed, ref } from 'vue'

import type { Schemas } from '@/api/client'
import {
  CARD_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
} from '@/components/dossier/dossierClasses'
import LifecycleChip from '@/components/opportunities/LifecycleChip.vue'
import PostIdeaBox from '@/components/opportunities/PostIdeaBox.vue'
import RecommendationChip from '@/components/opportunities/RecommendationChip.vue'
import CollapsePanel from '@/components/ui-states/CollapsePanel.vue'
import { isDescending } from '@/lib/lifecycle'
import { actionSentence, postIdea, whyNowLine } from '@/lib/plainReading'
import { SAVED_BRIEF_PARAM } from '@/lib/savedBriefs'
import { cn } from '@/lib/utils'
import { evidenceLine, scheduledLabel } from '@/lib/weekView'
import { RouteName } from '@/router'

import DayPicker from './DayPicker.vue'

type Weekday = Schemas['Weekday']

const { pick, entry, slots, canEdit, busyDays, error } = defineProps<{
  pick: Schemas['WeekPick']
  entry: Schemas['CalendarEntry'] | null
  slots: readonly Schemas['WeekSlot'][]
  canEdit: boolean
  busyDays: readonly Weekday[]
  // Por qué no se pudo elegir el día (día ocupado, cupo…), tal como lo explica la API.
  error: string | null
}>()

const emit = defineEmits<{ plan: [day: Weekday]; brief: [] }>()

const isPickerOpen = ref(false)
const isEvidenceOpen = ref(false)
const opportunity = computed(() => pick.opportunity)
const evidenceId = computed(() => `week-evidence-${pick.id}`)
const action = computed(() => actionSentence(opportunity.value))
const whyNow = computed(() => whyNowLine(opportunity.value))
const idea = computed(() => postIdea(opportunity.value))
// Mientras se escribe un brief no se elige otro día: la API atiende uno a la vez.
const isScheduling = computed(() => busyDays.length > 0)

function choose(day: Weekday) {
  isPickerOpen.value = false
  emit('plan', day)
}
</script>

<template>
  <article :class="cn(CARD_CLASS, 'flex-col gap-3.5 px-6 py-5')">
    <div class="flex flex-wrap items-start gap-5">
      <span class="w-9 font-display text-[40px] leading-none font-bold">{{ pick.position }}</span>

      <div class="flex min-w-0 flex-[999_1_420px] flex-col gap-1.5">
        <div class="flex flex-wrap items-center gap-2">
          <RecommendationChip :recommendation="opportunity.recommendation" size="sm" />
          <LifecycleChip
            :lifecycle="opportunity.lifecycle"
            :descending="isDescending(opportunity)"
          />
        </div>
        <!-- B3: primero qué hacer; el tema y lo medido debajo. «Por qué importa» completo vive
             en el expediente. El tema va oculto en el encabezado para que, al navegar por
             encabezados, las tres tarjetas no se lean iguales. -->
        <h2 class="font-display text-[24px] leading-[1.15] font-semibold tracking-[-0.02em]">
          <span>{{ action }}</span
          ><span class="sr-only">: {{ opportunity.topic }}</span>
        </h2>
        <RouterLink
          :to="{ name: RouteName.Dossier, params: { id: opportunity.id } }"
          class="text-[17px] font-semibold"
        >
          {{ opportunity.topic }}
        </RouterLink>
        <p v-if="whyNow" class="text-[15px] text-ink-read">{{ whyNow }}</p>
        <PostIdeaBox v-if="idea" :idea="idea" class="mt-1" />
      </div>

      <div class="flex flex-[1_1_200px] flex-col items-stretch gap-2">
        <template v-if="entry !== null">
          <span
            class="inline-flex min-h-11 items-center justify-center rounded-[10px] bg-signal text-sm font-semibold text-signal-foreground"
          >
            {{ scheduledLabel(entry) }}
          </span>
          <RouterLink
            v-if="entry.brief_id !== null"
            :to="{ name: RouteName.Create, query: { [SAVED_BRIEF_PARAM]: String(entry.brief_id) } }"
            :class="PRIMARY_BUTTON_CLASS"
          >
            Abrir brief
          </RouterLink>
        </template>
        <!-- D1: la semana es la puerta para escribir; el brief se prepara al lado. -->
        <button v-else type="button" :class="PRIMARY_BUTTON_CLASS" @click="emit('brief')">
          Preparar brief
        </button>
        <button
          v-if="entry === null && canEdit"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :aria-expanded="isPickerOpen"
          :disabled="isScheduling"
          @click="isPickerOpen = !isPickerOpen"
        >
          + Calendario
        </button>
        <button
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :aria-expanded="isEvidenceOpen"
          :aria-controls="evidenceId"
          @click="isEvidenceOpen = !isEvidenceOpen"
        >
          {{ isEvidenceOpen ? 'Ocultar evidencia' : 'Ver evidencia' }}
        </button>
      </div>
    </div>

    <CollapsePanel :open="isPickerOpen">
      <DayPicker :slots="slots" :busy-days="busyDays" @pick="choose" />
    </CollapsePanel>
    <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>

    <CollapsePanel :open="isEvidenceOpen">
      <div :id="evidenceId" class="flex flex-col gap-1 border-t border-border pt-3">
        <span class="text-[13px] font-semibold text-ink-soft">Piezas que lo respaldan</span>
        <p v-if="pick.evidence.length === 0" class="text-sm text-muted-foreground">
          Este tema no guardó piezas al empezar la semana.
        </p>
        <a
          v-for="piece in pick.evidence"
          :key="piece.url"
          :href="piece.url"
          target="_blank"
          rel="noopener noreferrer"
          class="flex flex-wrap justify-between gap-2 rounded-[10px] bg-muted px-3 py-2.5 hover:bg-secondary-hover"
        >
          <span class="text-sm font-medium">{{ piece.title }}</span>
          <span class="text-[13px] text-muted-foreground">{{ evidenceLine(piece) }}</span>
        </a>
      </div>
    </CollapsePanel>
  </article>
</template>
