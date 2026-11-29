import { describe, expect, it } from 'vitest'

import { pillInversion, staggerDelay } from '../motion'

describe('staggerDelay', () => {
  it('delays each item 40 ms more than the one before', () => {
    expect(staggerDelay(0)).toBe('0ms')
    expect(staggerDelay(3)).toBe('120ms')
  })

  it('stops growing so a long list never waits', () => {
    expect(staggerDelay(50)).toBe('320ms')
  })
})

describe('pillInversion', () => {
  const from = { left: 0, top: 4, width: 100, height: 40 }

  it('starts the pill where it was, stretched to its old width', () => {
    const to = { left: 120, top: 4, width: 50, height: 40 }

    expect(pillInversion(from, to)).toBe('translate(-120px, 0px) scaleX(2)')
  })

  it('has nothing to animate when the pill did not move', () => {
    expect(pillInversion(from, { ...from })).toBeNull()
  })

  it('has nothing to animate from or to a pill without size', () => {
    expect(pillInversion(from, { left: 0, top: 0, width: 0, height: 0 })).toBeNull()
  })
})
