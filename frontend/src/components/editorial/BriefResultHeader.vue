<script setup lang="ts">
import type { components } from '@/types/api'

import BriefActions from './BriefActions.vue'
import BriefSummary from './BriefSummary.vue'

const { brief, link = null } = defineProps<{
  brief: components['schemas']['EditorialBrief']
  // Fuera del estudio (el panel de la semana), la URL de la página no abre este brief.
  link?: string | null
}>()

const emit = defineEmits<{ edit: [] }>()
</script>

<template>
  <!-- Las acciones del brief, siempre a mano mientras se lee: la cabecera se queda pegada arriba.
       En móvil no, porque con los botones en dos filas taparía media pantalla. -->
  <div
    class="z-10 flex flex-wrap items-center gap-3 rounded-t-card bg-card py-4 pr-5 pl-6 shadow-[0_1px_0_var(--table-line)] sm:sticky sm:top-3"
  >
    <BriefSummary :brief class="flex-[1_1_220px]" />
    <BriefActions :brief :link class="max-sm:w-full" @edit="emit('edit')" />
  </div>
</template>
