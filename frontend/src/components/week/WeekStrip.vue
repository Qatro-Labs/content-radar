<script setup lang="ts">
import { Lock, X } from '@lucide/vue'

import { CARD_CLASS, PRIMARY_BUTTON_CLASS } from '@/components/dossier/dossierClasses'
import { SAVED_BRIEF_PARAM } from '@/lib/savedBriefs'
import { cn } from '@/lib/utils'
import { SIGN_IN_TO_PLAN, type SlotState } from '@/lib/weekView'
import { RouteName } from '@/router'

defineProps<{ states: SlotState[]; summary: string; canEdit: boolean }>()

const emit = defineEmits<{ retry: [entryId: number]; remove: [entryId: number]; undo: [] }>()

const SLOT_CLASS = 'flex min-h-[108px] flex-col gap-2 rounded-tile px-3.5 py-3'
const SMALL_BUTTON_CLASS =
  'inline-flex min-h-11 items-center rounded-lg px-3 text-[13px] font-semibold transition-colors duration-150 ease-out'
const SMALL_PRIMARY_CLASS = `${SMALL_BUTTON_CLASS} bg-primary text-primary-foreground hover:bg-primary-hover`
const SMALL_SECONDARY_CLASS = `${SMALL_BUTTON_CLASS} bg-card text-foreground hover:bg-secondary-hover`

function briefLink(briefId: number) {
  return { name: RouteName.Create, query: { [SAVED_BRIEF_PARAM]: String(briefId) } }
}
</script>

<template>
  <!-- Sin permiso, la franja se cambia por el aviso: elegir días es del equipo (DESIGN.md §9). -->
  <section
    v-if="!canEdit"
    aria-label="Tu semana"
    :class="cn(CARD_CLASS, 'flex-wrap items-center gap-4')"
  >
    <Lock class="size-7 shrink-0" :stroke-width="2" aria-hidden="true" />
    <div class="flex min-w-[260px] flex-[999_1_360px] flex-col gap-0.5">
      <span class="text-[17px] font-semibold">{{ SIGN_IN_TO_PLAN }}</span>
      <span class="text-sm text-ink-soft">
        Los temas y su evidencia se ven sin sesión. Elegir días y preparar briefs es del equipo.
      </span>
    </div>
    <RouterLink :to="{ name: RouteName.Login }" :class="PRIMARY_BUTTON_CLASS">
      Iniciar sesión
    </RouterLink>
  </section>

  <section v-else aria-label="Tu semana" :class="cn(CARD_CLASS, 'flex-col gap-3 p-4')">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <span class="text-sm font-semibold text-ink-soft">Tu semana · {{ summary }}</span>
      <RouterLink :to="{ name: RouteName.Calendar }" class="text-sm font-semibold">
        Ver calendario completo →
      </RouterLink>
    </div>

    <ul class="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
      <li v-for="state in states" :key="state.slot.day" class="flex flex-col gap-1.5">
        <span class="text-[13px] font-semibold">{{ state.label }}</span>

        <div
          v-if="(state.kind === 'ready' || state.kind === 'published') && state.entry"
          :class="cn(SLOT_CLASS, 'flex-row bg-signal py-2.5 pr-1.5')"
        >
          <div class="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
            <span class="text-[15px] font-semibold text-signal-foreground">{{ state.topic }}</span>
            <RouterLink
              v-if="state.entry.brief_id !== null"
              :to="briefLink(state.entry.brief_id)"
              class="text-[13px] font-semibold text-signal-foreground"
            >
              {{ state.kind === 'published' ? 'Publicada · ver brief' : 'Brief listo · abrir' }}
            </RouterLink>
          </div>
          <button
            type="button"
            :aria-label="`Quitar «${state.topic}» de este día`"
            class="flex size-11 shrink-0 items-center justify-center rounded-[10px] text-signal-foreground transition-colors duration-150 ease-out hover:bg-foreground/10"
            @click="emit('remove', state.entry.id)"
          >
            <X class="size-4" :stroke-width="2.25" aria-hidden="true" />
          </button>
        </div>

        <div
          v-else-if="state.kind === 'preparing'"
          role="status"
          :class="cn(SLOT_CLASS, 'bg-signal/30')"
        >
          <span class="text-[15px] font-semibold">{{ state.topic }}</span>
          <div class="relative h-1.5 overflow-hidden rounded-full bg-signal" aria-hidden="true">
            <div class="week-progress absolute inset-y-0 w-[35%] rounded-full bg-foreground" />
          </div>
          <span class="text-[13px] text-ink-soft">Preparando brief · suele tardar 10–20 s</span>
        </div>

        <div
          v-else-if="state.kind === 'error' && state.entry"
          role="alert"
          :class="cn(SLOT_CLASS, 'bg-negative-bg')"
        >
          <span class="text-[15px] font-semibold">{{ state.topic }}</span>
          <span class="text-[13px] text-destructive">{{ state.message }}</span>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              :class="SMALL_PRIMARY_CLASS"
              @click="emit('retry', state.entry.id)"
            >
              Reintentar
            </button>
            <button
              type="button"
              :class="SMALL_SECONDARY_CLASS"
              @click="emit('remove', state.entry.id)"
            >
              Quitar del día
            </button>
          </div>
        </div>

        <div
          v-else-if="state.kind === 'undo'"
          role="status"
          :class="cn(SLOT_CLASS, 'justify-center bg-muted')"
        >
          <span class="text-sm">
            Quitaste «{{ state.topic }}».<template v-if="state.entry?.brief_id">
              El brief sigue en Briefs.</template
            >
          </span>
          <button
            v-if="state.canUndo"
            type="button"
            :class="cn(SMALL_PRIMARY_CLASS, 'self-start')"
            @click="emit('undo')"
          >
            Deshacer
          </button>
        </div>

        <div
          v-else
          :class="
            cn(
              SLOT_CLASS,
              'items-center justify-center border-[1.5px] border-dashed border-muted-foreground/45 text-center text-sm text-muted-foreground',
            )
          "
        >
          <span>{{ state.message }}</span>
          <RouterLink
            v-if="state.offersAllTopics"
            :to="{ name: RouteName.Topics }"
            class="text-sm font-semibold text-foreground"
          >
            Elegir de Todos los temas
          </RouterLink>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
/* La barra solo se mueve mientras se prepara el brief: codifica que hay trabajo en curso. */
.week-progress {
  animation: week-progress 1.6s ease-in-out infinite;
}

@keyframes week-progress {
  from {
    left: -35%;
  }
  to {
    left: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .week-progress {
    animation: none;
    left: 0;
  }
}
</style>
