<script setup lang="ts">
import { Check, Copy, PenLine, RefreshCw } from '@lucide/vue'
import { useClipboard } from '@vueuse/core'
import { computed } from 'vue'

import { BriefError, NO_RESPONSE, useBriefPiece } from '@/api/editorial'
import {
  CARD_CLASS,
  CARD_TITLE_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
} from '@/components/dossier/dossierClasses'
import SkeletonBone from '@/components/ui-states/SkeletonBone.vue'
import {
  CAPTION_LABEL,
  hashtagLine,
  ON_SCREEN_LABEL,
  PIECE_NAME,
  PIECE_TITLE_LABEL,
  piecePlainText,
  sourcesPhrase,
  writeButtonLabel,
} from '@/lib/pieceView'
import type { components } from '@/types/api'

const { briefId, format } = defineProps<{
  briefId: number
  format: components['schemas']['BriefFormat']
}>()

// 502 (el LLM o la comprobación) y la red caída se pueden reintentar; 429 y 503 no cambian al momento.
const BAD_GATEWAY = 502
const RETRYABLE = [BAD_GATEWAY, NO_RESPONSE]
const COPIED_FEEDBACK_MS = 2000
const SECTION_LABEL_CLASS = 'text-sm font-semibold text-label'
const SKELETON_BLOCKS = 3

const piece = useBriefPiece()
const clipboard = useClipboard({ copiedDuring: COPIED_FEEDBACK_MS, legacy: true })
const attempt = computed(() => piece.data.value?.attempt ?? -1)
const errorStatus = computed(() =>
  piece.error.value instanceof BriefError ? piece.error.value.status : NO_RESPONSE,
)

function write(next: number) {
  piece.mutate({ briefId, attempt: next })
}

function copyPiece() {
  if (piece.data.value) void clipboard.copy(piecePlainText(piece.data.value))
}
</script>

<template>
  <section
    aria-label="Pieza"
    :class="[CARD_CLASS, 'flex-col gap-5']"
    :aria-busy="piece.isPending.value"
  >
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="flex min-w-0 flex-col gap-1">
        <h2 :class="CARD_TITLE_CLASS">La pieza, lista para revisar</h2>
        <p class="max-w-[620px] text-[15px] leading-[1.5] text-ink-soft">
          Rad escribe {{ PIECE_NAME[format] }} a partir de este brief, con el tono de tu marca. Es
          un borrador: revísalo antes de publicar.
        </p>
      </div>
      <div
        v-if="piece.data.value"
        role="group"
        aria-label="Acciones de la pieza"
        class="flex flex-wrap gap-2"
      >
        <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="write(attempt + 1)">
          <RefreshCw class="size-4" aria-hidden="true" />
          Otra versión
        </button>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="copyPiece">
          <component
            :is="clipboard.copied.value ? Check : Copy"
            class="size-4"
            aria-hidden="true"
          />
          {{ clipboard.copied.value ? 'Copiada' : 'Copiar pieza' }}
        </button>
      </div>
    </div>

    <div v-if="piece.isPending.value" class="flex flex-col gap-2.5">
      <p role="status" class="text-[15px] text-muted-foreground">
        Escribiendo {{ PIECE_NAME[format] }} · suele tardar 20–40 s
      </p>
      <SkeletonBone v-for="block in SKELETON_BLOCKS" :key="block" class="h-24 rounded-tile" />
    </div>

    <div v-else-if="piece.isError.value" class="flex flex-col items-start gap-3">
      <p role="alert" class="text-[15px] leading-[1.5] text-ink-soft">
        {{ piece.error.value?.message }}
      </p>
      <button
        v-if="RETRYABLE.includes(errorStatus)"
        type="button"
        :class="SECONDARY_BUTTON_CLASS"
        @click="write(Math.max(attempt, 0))"
      >
        Reintentar
      </button>
    </div>

    <template v-else-if="piece.data.value">
      <ul v-if="piece.data.value.notes.length > 0" class="flex flex-col gap-1.5">
        <li
          v-for="note in piece.data.value.notes"
          :key="note"
          class="rounded-tile bg-notice px-[18px] py-3 text-[15px] leading-[1.5] text-notice-foreground"
        >
          {{ note }}
        </li>
      </ul>

      <div v-if="piece.data.value.title" class="flex flex-col gap-1.5">
        <h3 :class="SECTION_LABEL_CLASS">{{ PIECE_TITLE_LABEL[format] }}</h3>
        <p class="font-display text-xl leading-snug font-semibold text-foreground">
          {{ piece.data.value.title }}
        </p>
      </div>

      <div class="flex flex-col gap-2.5">
        <article
          v-for="(block, index) in piece.data.value.blocks"
          :key="index"
          class="flex flex-col gap-2 rounded-tile bg-sunken px-[18px] py-4"
        >
          <h3 :class="SECTION_LABEL_CLASS">{{ block.label }}</h3>
          <p class="max-w-[72ch] text-base leading-[1.6] whitespace-pre-line text-ink-read">
            {{ block.text }}
          </p>
          <p v-if="block.on_screen" class="text-[14px] leading-[1.5] text-ink-soft">
            <span class="font-semibold text-label">{{ ON_SCREEN_LABEL[format] }}:</span>
            {{ block.on_screen }}
          </p>
        </article>
      </div>

      <div v-if="piece.data.value.caption" class="flex flex-col gap-1.5">
        <h3 :class="SECTION_LABEL_CLASS">{{ CAPTION_LABEL }}</h3>
        <p class="max-w-[72ch] text-base leading-[1.6] whitespace-pre-line text-ink-read">
          {{ piece.data.value.caption }}
        </p>
      </div>

      <p
        v-if="piece.data.value.hashtags.length > 0"
        class="text-[15px] font-semibold text-ink-read"
      >
        {{ hashtagLine(piece.data.value.hashtags) }}
      </p>

      <!-- DESIGN.md §9: el texto del LLM se rotula como tal, con su modelo. -->
      <p class="text-[13.5px] text-muted-foreground">
        Borrador escrito por IA ({{ piece.data.value.model }}) a partir del brief y
        {{ sourcesPhrase(piece.data.value.sources.length) }} · versión
        {{ piece.data.value.attempt + 1 }}
      </p>
    </template>

    <button v-else type="button" :class="[PRIMARY_BUTTON_CLASS, 'self-start']" @click="write(0)">
      <PenLine class="size-4" aria-hidden="true" />
      {{ writeButtonLabel(format) }}
    </button>
  </section>
</template>
