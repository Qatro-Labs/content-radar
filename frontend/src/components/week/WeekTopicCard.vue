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
const isPublishNow = computed(() => opportunity.value.recommendation === 'publish_now')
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
        <!-- Propuesta A (29/11): el tema es el titular, porque la acción se repite de una
             tarjeta a otra. La acción va debajo como un marcador: lima solo en «Publicar ya»
             (DESIGN.md §2, el lima es relleno bajo tinta), y por eso ya no lleva chip.
             «Por qué importa» completo vive en el expediente. -->
        <h2
          class="font-display text-[26px] leading-[1.12] font-semibold tracking-[-0.02em] text-balance"
        >
          <RouterLink :to="{ name: RouteName.Dossier, params: { id: opportunity.id } }">
            {{ opportunity.topic }}
          </RouterLink>
        </h2>
        <!-- `-ml-1.5`: el marcador sobresale para que su texto quede alineado con el titular. -->
        <p class="mt-0.5 -ml-1.5 text-base leading-[1.6] font-semibold">
          <span
            :class="
              cn(
                'rounded-[4px] px-1.5 py-0.5 box-decoration-clone',
                isPublishNow ? 'bg-signal text-signal-foreground' : 'bg-muted text-foreground',
              )
            "
            >{{ action }}</span
          >
        </p>
        <div class="flex flex-wrap items-center gap-2">
          <LifecycleChip
            :lifecycle="opportunity.lifecycle"
            :descending="isDescending(opportunity)"
          />
        </div>
        <!-- La línea de datos empieza en minúscula porque también se usa a media frase. -->
        <p v-if="whyNow" class="text-[15px] text-ink-read first-letter:uppercase">{{ whyNow }}</p>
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
