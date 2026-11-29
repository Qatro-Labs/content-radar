import { useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'

import { useAuth } from '@/composables/useAuth'
import { neutralizeOpportunity } from '@/lib/brandNeutral'

import { api, type Schemas } from './client'

type WeekView = Schemas['WeekView']

export const WEEK_KEY = ['week'] as const

async function fetchWeek(): Promise<WeekView> {
  const { data, error } = await api.GET('/api/v1/week')
  if (error !== undefined || data === undefined) throw new Error('GET /week falló')
  return {
    ...data,
    picks: data.picks.map((pick) => ({
      ...pick,
      opportunity: neutralizeOpportunity(pick.opportunity),
    })),
  }
}

// `can_edit` depende de quién está dentro: la clave lleva el correo, como `useProfile`.
export function useWeek() {
  const { email, isReady } = useAuth()
  return useQuery({
    queryKey: computed(() => [...WEEK_KEY, email.value]),
    queryFn: fetchWeek,
    enabled: isReady,
  })
}
