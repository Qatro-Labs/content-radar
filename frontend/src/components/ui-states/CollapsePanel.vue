<script setup lang="ts">
defineProps<{ open: boolean }>()
</script>

<template>
  <!-- Un desplegable que crece hasta el alto de su contenido. Es la única animación de alto de la
       app (DESIGN.md §7): va con `grid-template-rows`, que no necesita medir el contenido. -->
  <Transition
    enter-active-class="collapse-active"
    leave-active-class="collapse-active"
    enter-from-class="collapse-closed"
    leave-to-class="collapse-closed"
  >
    <div v-if="open" class="grid grid-rows-[1fr]">
      <div class="min-h-0"><slot /></div>
    </div>
  </Transition>
</template>

<style scoped>
.collapse-active {
  transition:
    grid-template-rows 240ms var(--ease-out),
    opacity 200ms ease-out;
}

/* Solo mientras se mueve: en reposo, recortar taparía el anillo de foco de lo que hay dentro. */
.collapse-active > div {
  overflow: hidden;
}

.collapse-closed {
  grid-template-rows: 0fr;
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .collapse-active {
    transition: none;
  }
}
</style>
