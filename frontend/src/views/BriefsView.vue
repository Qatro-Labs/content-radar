<script setup lang="ts">
import { PRIMARY_BUTTON_CLASS } from '@/components/dossier/dossierClasses'
import MyBriefs from '@/components/editorial/MyBriefs.vue'
import ViewHeader from '@/components/layout/ViewHeader.vue'
import RadEmptyState from '@/components/ui-states/RadEmptyState.vue'
import { RouteName } from '@/router'

const FIRST_BRIEF_STEPS = [
  'Elige un tema de la semana',
  'Dile para qué red y con qué objetivo',
  'Copia el brief o ponle día',
]
</script>

<template>
  <div class="flex flex-col gap-6 pt-5">
    <ViewHeader title="Briefs">
      Todos los briefs del equipo: los que salen del calendario y los que se crean a mano.
    </ViewHeader>
    <MyBriefs>
      <template #empty>
        <RadEmptyState title="Todavía no hay briefs" :steps="FIRST_BRIEF_STEPS">
          Un brief te dice qué contar, con qué gancho y en qué formato.
          <template #action>
            <RouterLink :to="{ name: RouteName.Week }" :class="PRIMARY_BUTTON_CLASS">
              Elegir un tema
            </RouterLink>
          </template>
        </RadEmptyState>
      </template>
    </MyBriefs>
  </div>
</template>
