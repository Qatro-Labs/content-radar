import { cleanup, fireEvent, render, screen } from '@testing-library/vue'
import { afterEach, describe, expect, it } from 'vitest'

import { WEEK_SUGGESTIONS } from '@/lib/agentRequest'

import WeekAskRad from '../WeekAskRad.vue'

afterEach(cleanup)

describe('WeekAskRad', () => {
  it('offers the questions about the week and asks the one that is pressed', async () => {
    const { emitted } = render(WeekAskRad)

    expect(screen.getAllByRole('button')).toHaveLength(WEEK_SUGGESTIONS.length)
    await fireEvent.click(
      screen.getByRole('button', { name: '¿Cuál de estos temas publico primero?' }),
    )

    expect(emitted().ask).toEqual([['¿Cuál de estos temas publico primero?']])
  })
})
