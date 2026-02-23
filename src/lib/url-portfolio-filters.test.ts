import { describe, expect, it } from 'vitest'

import {
  mergePortfolioFilterQuery,
  readPortfolioFilterQuery,
  writePortfolioFilterQuery,
} from '@/lib/url-portfolio-filters'

describe('url portfolio filters', () => {
  it('falls back to all owners and accounts when params are missing', () => {
    expect(readPortfolioFilterQuery('')).toEqual({
      owners: ['me', 'wife'],
      accounts: ['tax', 'trad', 'roth'],
    })
  })

  it('parses valid comma-separated filters and canonicalizes ordering', () => {
    expect(readPortfolioFilterQuery('?owners=wife,me&accounts=roth,tax')).toEqual({
      owners: ['me', 'wife'],
      accounts: ['tax', 'roth'],
    })
  })

  it('keeps valid values and defaults only invalid-empty dimensions', () => {
    expect(readPortfolioFilterQuery('?owners=wife,unknown&accounts=bad')).toEqual({
      owners: ['wife'],
      accounts: ['tax', 'trad', 'roth'],
    })
  })

  it('handles repeated params and empty values safely', () => {
    expect(readPortfolioFilterQuery('?owners=&owners=wife&accounts=tax&accounts=,roth')).toEqual({
      owners: ['wife'],
      accounts: ['tax', 'roth'],
    })
  })

  it('writes canonical readable query params', () => {
    expect(
      writePortfolioFilterQuery({
        owners: ['wife', 'me'],
        accounts: ['roth', 'tax'],
      }),
    ).toBe('owners=me,wife&accounts=tax,roth')
  })

  it('merges filter params while preserving unrelated query params', () => {
    expect(
      mergePortfolioFilterQuery('?view=compact&owners=wife&accounts=roth&theme=ocean', {
        owners: ['me'],
        accounts: ['tax', 'trad'],
      }),
    ).toBe('?view=compact&theme=ocean&owners=me&accounts=tax,trad')
  })
})
