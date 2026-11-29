<script setup lang="ts">
const { idea } = defineProps<{ idea: string }>()
</script>

<template>
  <!-- La idea la escribe el LLM: se rotula siempre como sugerencia (DESIGN.md §9, B3). -->
  <div class="flex flex-wrap items-center gap-3 rounded-tile bg-signal-wash px-4 py-3">
    <div class="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
      <span class="text-[13px] font-semibold text-(--lc-accelerating-fg)">
        Idea de post · sugerida por IA
      </span>
      <span class="text-base font-semibold text-foreground">{{ idea }}</span>
    </div>
    <slot />
  </div>
</template>
