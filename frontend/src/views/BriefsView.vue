<script setup lang="ts">
import MyBriefs from '@/components/editorial/MyBriefs.vue'
import ViewHeader from '@/components/layout/ViewHeader.vue'
</script>

<template>
  <div class="flex flex-col gap-6 pt-5">
    <ViewHeader title="Briefs">
      Todos los briefs del equipo: los que salen del calendario y los que se crean a mano.
    </ViewHeader>
    <MyBriefs />
  </div>
</template>
