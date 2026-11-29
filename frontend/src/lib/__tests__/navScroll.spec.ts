import { describe, expect, it } from 'vitest'

import { centeredScrollLeft, edgeFades } from '../navScroll'

describe('centeredScrollLeft', () => {
  it('centres the current entry in the bar', () => {
    // Barra de 300 px; la entrada empieza en 400 y mide 100: su centro (450) queda en 150.
    expect(
      centeredScrollLeft({ clientWidth: 300, scrollWidth: 900 }, { left: 400, width: 100 }),
    ).toBe(300)
  })

  it('never scrolls before the start', () => {
    expect(
      centeredScrollLeft({ clientWidth: 300, scrollWidth: 900 }, { left: 20, width: 100 }),
    ).toBe(0)
  })

  it('never scrolls past the end', () => {
    expect(
      centeredScrollLeft({ clientWidth: 300, scrollWidth: 900 }, { left: 820, width: 80 }),
    ).toBe(600)
  })
})

describe('edgeFades', () => {
  it('fades nothing when everything fits', () => {
    expect(edgeFades({ scrollLeft: 0, clientWidth: 600, scrollWidth: 600 })).toEqual({
      start: false,
      end: false,
    })
  })

  it('fades the end while there are entries to the right', () => {
    expect(edgeFades({ scrollLeft: 0, clientWidth: 300, scrollWidth: 900 })).toEqual({
      start: false,
      end: true,
    })
  })

  it('fades both edges in the middle', () => {
    expect(edgeFades({ scrollLeft: 200, clientWidth: 300, scrollWidth: 900 })).toEqual({
      start: true,
      end: true,
    })
  })

  it('fades only the start at the end, allowing for subpixel rounding', () => {
    expect(edgeFades({ scrollLeft: 599.5, clientWidth: 300, scrollWidth: 900 })).toEqual({
      start: true,
      end: false,
    })
  })
})
