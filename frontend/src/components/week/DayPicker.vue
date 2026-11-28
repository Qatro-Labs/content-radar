<script setup lang="ts">
import type { Schemas } from '@/api/client'
import { dayButtonLabel } from '@/lib/weekView'

type Weekday = Schemas['Weekday']

const { slots, busyDays = [] } = defineProps<{
  slots: readonly Schemas['WeekSlot'][]
  // Días que se están eligiendo ahora y la API aún no devuelve como ocupados.
  busyDays?: readonly Weekday[]
}>()

const emit = defineEmits<{ pick: [day: Weekday] }>()

function isTaken(slot: Schemas['WeekSlot']): boolean {
  return slot.entry !== null || busyDays.includes(slot.day)
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2.5 rounded-tile bg-muted px-4 py-3.5">
    <span class="text-sm font-medium text-ink-soft">¿Qué día lo publicas?</span>
    <button
      v-for="slot in slots"
      :key="slot.day"
      type="button"
      :disabled="isTaken(slot)"
      class="min-h-11 min-w-[72px] rounded-lg bg-card px-3 text-[13px] font-semibold text-foreground transition-colors duration-150 ease-out hover:bg-signal disabled:cursor-not-allowed disabled:bg-transparent disabled:text-muted-foreground disabled:line-through"
      @click="emit('pick', slot.day)"
    >
      {{ dayButtonLabel(slot) }}
    </button>
    <span class="text-[13px] text-muted-foreground">Los días ocupados no se pueden elegir.</span>
  </div>
</template>
