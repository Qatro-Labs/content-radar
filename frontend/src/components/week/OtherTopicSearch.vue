<script setup lang="ts">
import { Search } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useOpportunities } from '@/api/opportunities'
import { SECONDARY_BUTTON_CLASS } from '@/components/dossier/dossierClasses'
import RecommendationChip from '@/components/opportunities/RecommendationChip.vue'
import { otherTopics, WEEK_BRIEF_PARAM } from '@/lib/otherTopics'

const { weekIds } = defineProps<{ weekIds: readonly string[] }>()

const route = useRoute()
const router = useRouter()
const listQuery = useOpportunities()
const text = ref('')

const found = computed(() =>
  otherTopics(listQuery.data.value?.items ?? [], new Set(weekIds), text.value),
)

const resultsNote = computed(() => {
  if (listQuery.isPending.value) return ''
  const count = found.value.length
  if (count > 0) return count === 1 ? '1 tema' : `${count} temas`
  const search = text.value.trim()
  return search ? `Ningún otro tema coincide con «${search}».` : 'No hay otros temas esta semana.'
})

function openBrief(id: string) {
  void router.push({ query: { ...route.query, [WEEK_BRIEF_PARAM]: id } })
}
</script>

<template>
  <!-- D1 (28/11): escribir de otro tema sin salir de la semana. -->
  <section
    aria-labelledby="other-topic-title"
    class="flex flex-col gap-3 rounded-card border-[1.5px] border-dashed border-border px-5 py-4"
  >
    <h2 id="other-topic-title" class="text-[15px] font-semibold">
      ¿Prefieres escribir de otro tema?
    </h2>
    <label class="flex min-h-11 items-center gap-2.5 rounded-[10px] bg-card px-3.5">
      <Search class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span class="sr-only">Buscar otro tema</span>
      <input
        v-model="text"
        type="search"
        placeholder="Busca un tema: agentes, ventas, ciberseguridad…"
        class="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
      />
    </label>
    <p v-if="listQuery.isError.value" role="alert" class="text-sm text-ink-soft">
      No se pudieron cargar los temas.
    </p>
    <!-- Los resultados cambian al escribir: se anuncian sin mover el foco. -->
    <p v-else role="status" class="text-sm text-ink-soft" :class="{ 'sr-only': found.length > 0 }">
      {{ resultsNote }}
    </p>
    <ul v-if="found.length > 0" class="flex flex-col">
      <li
        v-for="topic in found"
        :key="topic.id"
        class="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border py-2.5 last:border-b-0"
      >
        <span class="min-w-0 flex-[1_1_220px] text-[15px] font-medium">{{ topic.topic }}</span>
        <RecommendationChip :recommendation="topic.recommendation" size="sm" />
        <button
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :aria-label="`Preparar brief: ${topic.topic}`"
          @click="openBrief(topic.id)"
        >
          Preparar brief
        </button>
      </li>
    </ul>
  </section>
</template>
