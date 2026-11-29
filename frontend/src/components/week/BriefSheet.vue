<script setup lang="ts">
import { Check } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { useBrief } from '@/api/editorial'
import { useOpportunity, useOpportunityEvidence } from '@/api/opportunities'
import BriefComposer from '@/components/editorial/BriefComposer.vue'
import BriefErrorCard from '@/components/editorial/BriefErrorCard.vue'
import BriefGenerating from '@/components/editorial/BriefGenerating.vue'
import BriefActions from '@/components/editorial/BriefActions.vue'
import BriefResultBody from '@/components/editorial/BriefResultBody.vue'
import BriefSummary from '@/components/editorial/BriefSummary.vue'
import RecommendationChip from '@/components/opportunities/RecommendationChip.vue'
import SkeletonBone from '@/components/ui-states/SkeletonBone.vue'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import {
  type BriefOptions,
  DEFAULT_BRIEF_OPTIONS,
  featuredPieces,
  sameRequest,
  serializeBriefQuery,
} from '@/lib/briefView'
import { actionSentence } from '@/lib/plainReading'
import { SAVED_BRIEF_PARAM, savedBriefNote } from '@/lib/savedBriefs'
import { RouteName } from '@/router'
import type { components } from '@/types/api'

type BriefCreate = components['schemas']['BriefCreate']
type WeekPick = components['schemas']['WeekPick']

const {
  opportunityId,
  pick = null,
  open = true,
} = defineProps<{
  opportunityId: string
  open?: boolean
  // Un tema de la semana se congeló con su ejecución y los ids cambian entre ejecuciones: se lee de
  // su copia y el brief se escribe con su ejecución (`week_pick_id`), como en el calendario.
  pick?: WeekPick | null
}>()
const emit = defineEmits<{ close: [] }>()

const router = useRouter()

const opportunityQuery = useOpportunity(() => opportunityId)
const evidenceQuery = useOpportunityEvidence(() => opportunityId)
const brief = useBrief()

const opportunity = computed(() => pick?.opportunity ?? opportunityQuery.data.value ?? null)
const evidence = computed(() =>
  pick
    ? { data: pick.evidence, isPending: false, isError: false }
    : {
        data: evidenceQuery.data.value,
        isPending: evidenceQuery.isPending.value,
        isError: evidenceQuery.isError.value,
      },
)

// En el panel las opciones no van a la URL: la URL solo dice qué tema está abierto (D1).
const options = ref<BriefOptions>({ ...DEFAULT_BRIEF_OPTIONS })
const request = computed<BriefCreate>(() => ({
  opportunity_id: opportunityId,
  ...options.value,
  ...(pick ? { week_pick_id: pick.id } : {}),
}))

// Mismo comportamiento que el estudio (CreateStudio): con otras opciones vuelve la frase, y Rad
// solo aparece si la espera pasa del umbral (DESIGN.md §7).
const isCurrent = computed(() => sameRequest(brief.variables.value, request.value))
const hasCurrentBrief = computed(() => brief.isSuccess.value && isCurrent.value)
const editing = ref(false)
const showsResult = computed(() => hasCurrentBrief.value && !editing.value)
const showsError = computed(() => brief.isError.value && isCurrent.value)
const savedNote = computed(() => (brief.data.value ? savedBriefNote(brief.data.value) : null))
const savedId = computed(() => brief.data.value?.id ?? null)
// Un brief guardado se reabre por su id. Sin guardar, las cuatro opciones lo abren en el estudio
// desde la caché; un tema de la semana sin guardar se reabre en este panel (la URL de la página).
const studioLink = computed(() => {
  if (savedId.value === null && pick) return null
  const query =
    savedId.value === null
      ? serializeBriefQuery(request.value)
      : { [SAVED_BRIEF_PARAM]: String(savedId.value) }
  return new URL(router.resolve({ name: RouteName.Create, query }).href, window.location.origin)
    .href
})
const featured = computed(() => featuredPieces(evidence.value.data ?? []))

const GENERATING_DELAY_MS = 800
const showsGenerating = ref(false)
let generatingTimer: ReturnType<typeof setTimeout> | undefined
watch(
  () => brief.isPending.value,
  (pending) => {
    clearTimeout(generatingTimer)
    if (pending)
      generatingTimer = setTimeout(() => (showsGenerating.value = true), GENERATING_DELAY_MS)
  },
)
watch(
  () => brief.isError.value,
  (failed) => {
    if (failed) showsGenerating.value = false
  },
)
onBeforeUnmount(() => clearTimeout(generatingTimer))

function generate() {
  editing.value = false
  if (hasCurrentBrief.value) return
  brief.mutate(request.value)
}

function onOpenChange(open: boolean) {
  if (!open) emit('close')
}
</script>

<template>
  <Sheet :open @update:open="onOpenChange">
    <!-- Sin tema cargado aún no hay descripción; con tema, Reka enlaza SheetDescription. -->
    <!-- Propuesta B (29/11): solo el contenido se desplaza; las acciones del brief van en una
         barra fija al pie, sin tapar el texto ni partirse en dos filas. -->
    <SheetContent
      v-bind="opportunity ? {} : { 'aria-describedby': undefined }"
      class="gap-0 overflow-hidden p-0 sm:p-0"
    >
      <div class="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6 sm:p-8">
        <template v-if="opportunity">
          <div class="flex flex-col gap-3 pr-8">
            <SheetTitle
              class="font-display text-[26px] leading-[1.1] font-semibold tracking-[-0.03em]"
            >
              {{ opportunity.topic }}
            </SheetTitle>
            <RecommendationChip
              :recommendation="opportunity.recommendation"
              size="sm"
              class="self-start"
            />
            <SheetDescription class="text-[15px] text-ink-read">
              {{ actionSentence(opportunity) }}
            </SheetDescription>
          </div>

          <BriefGenerating
            v-if="showsGenerating"
            :pieces="featured"
            :piece-count="evidence.data?.length ?? null"
            :options
            :done="brief.isSuccess.value"
            @finished="showsGenerating = false"
          />
          <template v-else-if="showsResult && brief.data.value">
            <p
              v-if="savedNote"
              class="flex items-center gap-1.5 text-[13.5px] text-muted-foreground"
            >
              <Check class="size-3.5" :stroke-width="2.5" aria-hidden="true" />
              {{ savedNote }}
              <RouterLink
                v-if="savedId !== null"
                :to="{ name: RouteName.Create, query: { [SAVED_BRIEF_PARAM]: String(savedId) } }"
                class="font-semibold text-foreground"
              >
                Abrir en Briefs
              </RouterLink>
            </p>
            <section aria-label="Brief generado" class="flex flex-col gap-5">
              <BriefSummary :brief="brief.data.value" />
              <BriefResultBody :brief="brief.data.value" class="p-0!" />
            </section>
          </template>
          <template v-else>
            <BriefErrorCard
              v-if="showsError && brief.error.value"
              :error="brief.error.value"
              @retry="generate"
            />
            <BriefComposer
              v-model:options="options"
              :opportunity
              :evidence
              :pending="brief.isPending.value"
              @generate="generate"
            />
          </template>
        </template>

        <template v-else>
          <SheetTitle class="sr-only">Preparar brief</SheetTitle>
          <p v-if="opportunityQuery.isError.value" role="alert" class="text-[15px] text-ink-soft">
            No se pudo cargar el tema.
          </p>
          <div v-else class="flex flex-col gap-3" aria-busy="true">
            <SkeletonBone class="h-8 w-3/4 rounded-lg" />
            <SkeletonBone class="h-[320px] rounded-card" />
          </div>
        </template>
      </div>

      <div
        v-if="opportunity && showsResult && brief.data.value"
        class="border-t border-border bg-popover px-6 py-4"
      >
        <BriefActions
          :brief="brief.data.value"
          :link="studioLink"
          class="w-full"
          @edit="editing = true"
        />
      </div>
    </SheetContent>
  </Sheet>
</template>
