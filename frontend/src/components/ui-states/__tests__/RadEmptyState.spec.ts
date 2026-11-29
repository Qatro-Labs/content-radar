import { cleanup, render, screen, within } from '@testing-library/vue'
import { afterEach, describe, expect, it } from 'vitest'

import RadEmptyState from '../RadEmptyState.vue'

afterEach(cleanup)

describe('RadEmptyState', () => {
  it('says what is missing and lists the steps to fill it, in order', () => {
    render(RadEmptyState, {
      props: { title: 'Todavía no hay briefs', steps: ['Elige un tema', 'Copia el brief'] },
      slots: {
        default: 'Un brief te dice qué contar.',
        action: '<a href="/semana">Elegir un tema</a>',
      },
    })

    expect(screen.getByRole('heading', { name: 'Todavía no hay briefs' })).toBeTruthy()
    expect(screen.getByText('Un brief te dice qué contar.')).toBeTruthy()
    const steps = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(steps).toHaveLength(2)
    expect(steps[0]?.textContent).toContain('Elige un tema')
    expect(steps[1]?.textContent).toContain('Copia el brief')
    expect(screen.getByRole('link', { name: 'Elegir un tema' })).toBeTruthy()
  })
})
