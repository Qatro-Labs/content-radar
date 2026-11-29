<script setup lang="ts">
import type { components } from '@/types/api'

import BriefResultBody from './BriefResultBody.vue'
import BriefResultHeader from './BriefResultHeader.vue'

const { brief, link = null } = defineProps<{
  brief: components['schemas']['EditorialBrief']
  link?: string | null
}>()

const emit = defineEmits<{ edit: [] }>()
</script>

<template>
  <!-- Sin `overflow` en la tarjeta: rompería la cabecera pegada. -->
  <section aria-label="Brief generado" class="flex min-w-0 flex-col rounded-card bg-card">
    <BriefResultHeader :brief :link @edit="emit('edit')" />
    <BriefResultBody :brief />
  </section>
</template>
