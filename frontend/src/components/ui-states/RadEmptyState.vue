<script setup lang="ts">
import { useTimeoutFn } from '@vueuse/core'
import { computed, ref, useTemplateRef } from 'vue'

import RadMark, { type RadMarkState } from '@/components/agent/RadMark.vue'
import { AGENT_ROOT_SELECTOR } from '@/lib/agentTargets'
import { LIST_ENTER_CLASS, staggerDelay } from '@/lib/motion'

defineProps<{ title: string; steps: readonly string[] }>()

const RAD_SIZE_PX = 64
// Rad mira al frente al aparecer y después baja la vista hacia el botón.
const LOOK_DOWN_AFTER_MS = 400
const LOOK_DOWN_DISTANCE_PX = 400

const rad = useTemplateRef<HTMLElement>('rad')
const lookAt = ref<RadMarkState['lookAt']>(null)

useTimeoutFn(() => {
  const element = rad.value
  const agentRoot = element?.closest(AGENT_ROOT_SELECTOR)
  if (!element || !agentRoot) return
  const own = element.getBoundingClientRect()
  const origin = agentRoot.getBoundingClientRect()
  lookAt.value = {
    x: own.left - origin.left + own.width / 2,
    y: own.bottom - origin.top + LOOK_DOWN_DISTANCE_PX,
  }
}, LOOK_DOWN_AFTER_MS)

const mark = computed<RadMarkState>(() => ({
  working: false,
  scanKey: 0,
  blinkKey: 0,
  lookAt: lookAt.value,
}))
</script>

<template>
  <!-- Propuesta B (29/11): un estado vacío dice qué falta y enseña el camino en pocos pasos, con
       Rad mirando hacia la acción. -->
  <div class="flex flex-col items-center gap-3 rounded-card bg-card px-6 py-10 text-center">
    <span ref="rad" class="flex">
      <RadMark :state="mark" :size="RAD_SIZE_PX" />
    </span>
    <h2 class="text-[19px] leading-snug font-semibold text-balance">{{ title }}</h2>
    <p class="max-w-[46ch] text-[15px] text-ink-soft"><slot /></p>
    <ol class="my-1.5 flex flex-wrap justify-center gap-2">
      <li
        v-for="(step, index) in steps"
        :key="step"
        :class="LIST_ENTER_CLASS"
        :style="{ animationDelay: staggerDelay(index + 2) }"
        class="flex items-center gap-2 rounded-xl bg-sunken px-3 py-2 text-left text-sm font-medium"
      >
        <span
          aria-hidden="true"
          class="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background"
        >
          {{ index + 1 }}
        </span>
        {{ step }}
      </li>
    </ol>
    <slot name="action" />
  </div>
</template>
