<script setup lang="ts">
import { briefSummary } from '@/lib/briefView'
import type { components } from '@/types/api'

import BriefRadMark from './BriefRadMark.vue'

const { brief } = defineProps<{ brief: components['schemas']['EditorialBrief'] }>()
</script>

<template>
  <div class="flex min-w-0 items-center gap-2.5">
    <BriefRadMark />
    <div class="flex min-w-0 flex-col">
      <h2 class="text-[15px] font-semibold">Brief listo</h2>
      <p class="text-[13px] text-muted-foreground">{{ briefSummary(brief) }}</p>
    </div>
  </div>
</template>
