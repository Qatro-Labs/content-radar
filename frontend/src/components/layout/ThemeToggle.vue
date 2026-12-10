<script setup lang="ts">
import { Moon, Sun } from '@lucide/vue'
import { computed } from 'vue'

import { useTheme } from '@/composables/useTheme'

import HoverHint from './HoverHint.vue'

// La raíz es el tooltip, que no pinta elemento propio: el `class` de la cabecera va al botón.
defineOptions({ inheritAttrs: false })

const { isDark, toggleTheme } = useTheme()

// El icono y el nombre dicen a qué tema se cambia, no en cuál se está.
const target = computed(() =>
  isDark.value ? { label: 'Tema claro', icon: Sun } : { label: 'Tema oscuro', icon: Moon },
)
</script>

<template>
  <HoverHint :text="target.label">
    <button
      type="button"
      v-bind="$attrs"
      :aria-label="target.label"
      class="flex size-11 items-center justify-center rounded-[10px] bg-card text-foreground transition-colors duration-150 ease-out hover:bg-secondary-hover"
      @click="toggleTheme"
    >
      <component :is="target.icon" class="size-4 shrink-0" :stroke-width="2" aria-hidden="true" />
    </button>
  </HoverHint>
</template>
