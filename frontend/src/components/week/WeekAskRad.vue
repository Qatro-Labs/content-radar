<script setup lang="ts">
import RadMark, { type RadMarkState } from '@/components/agent/RadMark.vue'
import { WEEK_SUGGESTIONS } from '@/lib/agentRequest'

const emit = defineEmits<{ ask: [question: string] }>()

const RAD_SIZE_PX = 32
const RESTING: RadMarkState = { working: false, scanKey: 0, blinkKey: 0, lookAt: null }
</script>

<template>
  <!-- Propuesta B (29/11): Rad a la vista bajo el título, con preguntas ya escritas, para que se
       sepa que se le puede preguntar por la semana sin conocer el ojo de la esquina. -->
  <section
    aria-label="Pregúntale a Rad"
    class="flex flex-wrap items-center gap-x-2.5 gap-y-2 rounded-card bg-card px-4 py-3"
  >
    <span class="mr-1 flex items-center gap-2.5 text-sm font-semibold">
      <RadMark :state="RESTING" :size="RAD_SIZE_PX" />
      Pregúntale a Rad
    </span>
    <button
      v-for="question in WEEK_SUGGESTIONS"
      :key="question"
      type="button"
      class="min-h-10 rounded-[10px] bg-secondary px-3 py-2 text-left text-sm font-medium transition-[background-color,scale] duration-150 ease-out hover:bg-secondary-hover active:scale-[0.98]"
      @click="emit('ask', question)"
    >
      {{ question }}
    </button>
  </section>
</template>
