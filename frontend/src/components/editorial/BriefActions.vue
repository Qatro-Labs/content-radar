<script setup lang="ts">
import { Check, Copy, Link } from '@lucide/vue'
import { useClipboard } from '@vueuse/core'
import { computed, ref } from 'vue'

import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '@/components/dossier/dossierClasses'
import { briefPlainText } from '@/lib/briefView'
import type { components } from '@/types/api'

const { brief, link = null } = defineProps<{
  brief: components['schemas']['EditorialBrief']
  // Fuera del estudio (el panel de la semana), la URL de la página no abre este brief.
  link?: string | null
}>()

const emit = defineEmits<{ edit: [] }>()

// Como en «Siguiente paso»: el aviso dura lo justo para leerlo.
const COPIED_FEEDBACK_MS = 2000
const BRIEF_COPIED = 'Brief copiado, con las URLs de cada punto'
const LINK_COPIED = 'Enlace copiado: abre este mismo brief'

// `legacy`: sin API de portapapeles (HTTP sin TLS, navegadores viejos) copia como siempre.
const briefClipboard = useClipboard({ copiedDuring: COPIED_FEEDBACK_MS, legacy: true })
const linkClipboard = useClipboard({ copiedDuring: COPIED_FEEDBACK_MS, legacy: true })
// El aviso dice la última copia; dura mientras alguna de las dos siga reciente.
const lastCopied = ref<string | null>(null)
const toast = computed(() =>
  briefClipboard.copied.value || linkClipboard.copied.value ? lastCopied.value : null,
)

function copyBrief() {
  lastCopied.value = BRIEF_COPIED
  void briefClipboard.copy(briefPlainText(brief))
}

// Con las cuatro opciones en la URL, el enlace abre este mismo brief sin volver a gastar LLM.
function copyLink() {
  lastCopied.value = LINK_COPIED
  void linkClipboard.copy(link ?? window.location.href)
}
</script>

<template>
  <!-- Las tres acciones del brief. En la página van en su cabecera pegada; en el panel de la
       semana, en una barra al pie (propuesta B, 29/11). Quien la monta decide el ancho; los botones
       crecen para repartirse la fila cuando hay sitio. -->
  <div role="group" aria-label="Acciones del brief" class="flex flex-wrap gap-2">
    <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'grow']" @click="emit('edit')">
      Cambiar enfoque
    </button>
    <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'grow']" @click="copyLink">
      <Link class="size-4" aria-hidden="true" />
      {{ linkClipboard.copied.value ? 'Enlace copiado' : 'Copiar enlace' }}
    </button>
    <button type="button" :class="[PRIMARY_BUTTON_CLASS, 'grow']" @click="copyBrief">
      <Copy class="size-4" aria-hidden="true" />
      {{ briefClipboard.copied.value ? 'Brief copiado' : 'Copiar brief' }}
    </button>

    <!-- Flota sobre la página, así que lleva la sombra flotante (DESIGN.md §5). La región `status`
         existe siempre para que el lector de pantalla anuncie cada aviso al aparecer. -->
    <Teleport to="body">
      <div
        role="status"
        class="pointer-events-none fixed inset-x-0 bottom-7 z-50 flex justify-center px-4"
      >
        <Transition
          enter-active-class="transition-[opacity,translate] duration-[240ms] ease-out motion-reduce:transition-none"
          enter-from-class="translate-y-1 opacity-0"
          leave-active-class="transition-opacity duration-150 ease-out motion-reduce:transition-none"
          leave-to-class="opacity-0"
        >
          <p
            v-if="toast"
            class="ink-panel flex items-center gap-2.5 rounded-xl bg-primary px-[18px] py-3 text-sm font-semibold text-primary-foreground shadow-float"
          >
            <Check class="size-4 shrink-0 text-signal" :stroke-width="3" aria-hidden="true" />
            {{ toast }}
          </p>
        </Transition>
      </div>
    </Teleport>
  </div>
</template>
