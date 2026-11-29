import { cleanup, render, screen } from '@testing-library/vue'
import { afterEach, describe, expect, it } from 'vitest'

import CollapsePanel from '../CollapsePanel.vue'

afterEach(cleanup)

describe('CollapsePanel', () => {
  it('leaves its content out of the page while closed', () => {
    render(CollapsePanel, { props: { open: false }, slots: { default: 'Ángulo del brief' } })

    expect(screen.queryByText('Ángulo del brief')).toBeNull()
  })

  it('shows its content when open', () => {
    render(CollapsePanel, { props: { open: true }, slots: { default: 'Ángulo del brief' } })

    expect(screen.getByText('Ángulo del brief')).toBeTruthy()
  })
})
