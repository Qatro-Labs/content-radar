<script setup lang="ts">
import type { DialogContentEmits, DialogContentProps } from 'reka-ui'

import type { HTMLAttributes } from 'vue'
import { XIcon } from '@lucide/vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { DialogClose, DialogContent, DialogPortal, useForwardPropsEmits } from 'reka-ui'
import { Button } from '@/components/ui/button'
import DialogOverlay from '@/components/ui/dialog/DialogOverlay.vue'

defineOptions({
  inheritAttrs: false,
})

const props = defineProps<DialogContentProps & { class?: HTMLAttributes['class'] }>()
const emits = defineEmits<DialogContentEmits>()

const delegatedProps = reactiveOmit(props, 'class')

const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
  <!-- Panel lateral derecho (shadcn-vue «Sheet», lado derecho), sobre el Dialog de Reka: foco
       atrapado, Escape y vuelta del foco al disparador. A todo el ancho en móvil. -->
  <DialogPortal>
    <DialogOverlay />
    <DialogContent
      data-slot="sheet-content"
      v-bind="{ ...$attrs, ...forwarded }"
      :class="
        cn(
          'bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right fixed inset-y-0 right-0 z-50 flex h-full w-full flex-col gap-5 overflow-y-auto p-6 shadow-float duration-200 outline-none sm:max-w-[520px] sm:p-8',
          props.class,
        )
      "
    >
      <slot />

      <DialogClose data-slot="sheet-close" as-child>
        <Button variant="ghost" class="absolute top-4 right-4" size="icon-sm">
          <XIcon />
          <span class="sr-only">Cerrar</span>
        </Button>
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</template>
