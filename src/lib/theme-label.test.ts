import { describe, expect, it } from 'vitest'

import { formatGroupDisplayName, formatThemeDisplayName } from './theme-label'

describe('formatThemeDisplayName', () => {
  it('capitalizes simple theme names', () => {
    expect(formatThemeDisplayName('broad')).toBe('Broad')
    expect(formatThemeDisplayName('ai')).toBe('Ai')
  })

  it('adds spaces around slash separators', () => {
    expect(formatThemeDisplayName('drone/defense')).toBe('Drone / Defense')
  })

  it('normalizes extra whitespace while formatting', () => {
    expect(formatThemeDisplayName('  ai   infrastructure  ')).toBe('Ai Infrastructure')
  })
})

describe('formatGroupDisplayName', () => {
  it('matches theme capitalization while normalizing separators and spacing', () => {
    expect(formatGroupDisplayName('networking')).toBe('Networking')
    expect(formatGroupDisplayName('  liquid   cooling ')).toBe('Liquid Cooling')
    expect(formatGroupDisplayName('drone/defense')).toBe('Drone / Defense')
  })
})
