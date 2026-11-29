// Aparte del router: el router importa las vistas, y lo que las vistas usan (el agente, sus
// objetivos) necesita los nombres de ruta sin crear un ciclo de imports.
export const RouteName = {
  Week: 'week',
  Topics: 'topics',
  Explore: 'explore',
  Dossier: 'dossier',
  Calendar: 'calendar',
  Briefs: 'briefs',
  Create: 'create',
  Brand: 'brand',
  Login: 'login',
} as const
