import { cleanup, fireEvent, render, screen, within } from '@testing-library/vue'
import { afterEach, describe, expect, it } from 'vitest'

import type { components } from '@/types/api'

import BrandDays from '../BrandDays.vue'

type PublishingDay = components['schemas']['PublishingDay']

const MONDAY: PublishingDay = { day: 'mon', channel: 'instagram', format: 'short_video' }

afterEach(cleanup)

function renderDays(days: PublishingDay[] = [MONDAY]) {
  return render(BrandDays, {
    props: {
      editable: true,
      days,
      'onUpdate:days': () => {},
      goal: 'educate',
      'onUpdate:goal': () => {},
    },
  })
}

describe('BrandDays', () => {
  it('lists the seven days, each with a switch that says whether you publish', () => {
    renderDays()

    const switches = screen.getAllByRole('switch')
    expect(switches).toHaveLength(7)
    expect(screen.getByRole<HTMLInputElement>('switch', { name: 'Lunes' }).checked).toBe(true)
    expect(screen.getByRole<HTMLInputElement>('switch', { name: 'Martes' }).checked).toBe(false)
  })

  it('a day you publish shows where and the format; one you do not says so', () => {
    renderDays()

    const monday = screen.getByRole('row', { name: /Lunes/ })
    expect(
      within(monday).getByRole<HTMLSelectElement>('combobox', { name: 'Dónde publicas el lunes' })
        .value,
    ).toBe('instagram')
    expect(
      within(monday).getByRole<HTMLSelectElement>('combobox', { name: 'Formato del lunes' }).value,
    ).toBe('short_video')
    const tuesday = screen.getByRole('row', { name: /Martes/ })
    expect(within(tuesday).queryByRole('combobox')).toBeNull()
    within(tuesday).getByText('No publicas')
  })

  it('turning a day on adds it with the channel and format of your first day', async () => {
    const { emitted } = renderDays()

    await fireEvent.click(screen.getByRole('switch', { name: 'Miércoles' }))

    expect(emitted()['update:days']).toEqual([
      [[MONDAY, { day: 'wed', channel: 'instagram', format: 'short_video' }]],
    ])
  })

  it('turning a day off removes it', async () => {
    const { emitted } = renderDays()

    await fireEvent.click(screen.getByRole('switch', { name: 'Lunes' }))

    expect(emitted()['update:days']).toEqual([[[]]])
  })
})
