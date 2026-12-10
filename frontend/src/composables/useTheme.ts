import { useDark } from '@vueuse/core'

// La misma clave la lee el script de index.html antes de pintar, para no abrir en claro y
// saltar a oscuro. Sin elección guardada, sigue el modo del sistema.
export const THEME_STORAGE_KEY = 'signal-theme'

// Una sola instancia para toda la app: el radar y el botón leen el mismo estado.
const isDark = useDark({ storageKey: THEME_STORAGE_KEY, disableTransition: true })

export function useTheme() {
  function toggleTheme() {
    isDark.value = !isDark.value
  }

  return { isDark, toggleTheme }
}
