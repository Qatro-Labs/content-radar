import { CalendarDays, ChartLine, FileText, Palette, Plus, Radar, Sun } from '@lucide/vue'
import type { Component } from 'vue'

import { AGENT_ANCHOR } from '@/lib/agentTargets'
import { HELP } from '@/lib/helpText'
import { RouteName } from '@/router/routeNames'

type RouteNameValue = (typeof RouteName)[keyof typeof RouteName]

export interface NavEntry {
  name: RouteNameValue
  label: string
  icon: Component
  // Una entrada puede abarcar varias rutas: el Radar incluye el expediente de cada tema.
  routes: readonly RouteNameValue[]
  agentTarget: string | undefined
  help: string
}

// Las cinco vistas de la herramienta de contenido (spec §6.1), con el Radar primero: es lo
// principal (28/11, DESIGN.md §9).
export const NAV_VIEWS: readonly NavEntry[] = [
  {
    name: RouteName.Topics,
    label: 'Radar',
    icon: Radar,
    routes: [RouteName.Topics, RouteName.Dossier],
    agentTarget: AGENT_ANCHOR.navRadar,
    help: HELP.navTopics,
  },
  {
    name: RouteName.Week,
    label: 'Esta semana',
    icon: Sun,
    routes: [RouteName.Week],
    agentTarget: undefined,
    help: HELP.navWeek,
  },
  {
    name: RouteName.Calendar,
    label: 'Calendario',
    icon: CalendarDays,
    routes: [RouteName.Calendar],
    agentTarget: undefined,
    help: HELP.navCalendar,
  },
  {
    name: RouteName.Briefs,
    label: 'Briefs',
    icon: FileText,
    routes: [RouteName.Briefs],
    agentTarget: undefined,
    help: HELP.navBriefs,
  },
  {
    name: RouteName.Brand,
    label: 'Tu marca',
    icon: Palette,
    routes: [RouteName.Brand],
    agentTarget: undefined,
    help: HELP.navBrand,
  },
]

// Explorar y Crear no están entre las cinco vistas: quedan como atajos aparte (`DESIGN.md` §9,
// propuesta C). Rad entra a Explorar y a los expedientes por «Lo que funciona».
export const NAV_SHORTCUTS: readonly NavEntry[] = [
  {
    name: RouteName.Explore,
    label: 'Lo que funciona',
    icon: ChartLine,
    routes: [RouteName.Explore],
    agentTarget: AGENT_ANCHOR.navExplore,
    help: HELP.navExplore,
  },
  {
    name: RouteName.Create,
    label: 'Crear brief',
    icon: Plus,
    routes: [RouteName.Create],
    agentTarget: undefined,
    help: HELP.navCreate,
  },
]

export function currentNavEntry(routeName: unknown): NavEntry | null {
  if (typeof routeName !== 'string') return null
  const entries = [...NAV_VIEWS, ...NAV_SHORTCUTS]
  return entries.find((e) => (e.routes as readonly string[]).includes(routeName)) ?? null
}
