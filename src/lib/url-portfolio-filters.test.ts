import { describe, expect, it } from 'vitest'

import {
  mergePortfolioFilterQuery,
  readPortfolioFilterQuery,
  writePortfolioFilterQuery,
} from '@/lib/url-portfolio-filters'

describe('url portfolio filters', () => {
  it('falls back to all owners and accounts when params are missing', () => {
    expect(readPortfolioFilterQuery('')).toEqual({
      owners: ['me'],
      accounts: ['tax', 'trad', 'roth'],
      sidebarFilter: null,
      sort: { key: 'totalDollar', direction: 'desc' },
    })
  })

  it('parses valid comma-separated filters and canonicalizes ordering', () => {
    expect(readPortfolioFilterQuery('?owners=wife,me&accounts=roth,tax&sort=ticker&direction=asc')).toEqual({
      owners: ['me', 'wife'],
      accounts: ['tax', 'roth'],
      sidebarFilter: null,
      sort: { key: 'ticker', direction: 'asc' },
    })
  })

  it('keeps valid values and defaults only invalid-empty dimensions, with owner defaulting to me', () => {
    expect(readPortfolioFilterQuery('?owners=wife,unknown&accounts=bad&sort=invalid&direction=up')).toEqual({
      owners: ['wife'],
      accounts: ['tax', 'trad', 'roth'],
      sidebarFilter: null,
      sort: { key: 'totalDollar', direction: 'desc' },
    })

    expect(readPortfolioFilterQuery('?owners=unknown&accounts=bad&sort=invalid&direction=up')).toEqual({
      owners: ['me'],
      accounts: ['tax', 'trad', 'roth'],
      sidebarFilter: null,
      sort: { key: 'totalDollar', direction: 'desc' },
    })
  })

  it('handles repeated params and empty values safely', () => {
    expect(
      readPortfolioFilterQuery('?owners=&owners=wife&accounts=tax&accounts=,roth&sort=day&sort=ticker'),
    ).toEqual({
      owners: ['wife'],
      accounts: ['tax', 'roth'],
      sidebarFilter: null,
      sort: { key: 'ticker', direction: 'asc' },
    })
  })

  it('parses context sort token for % Theme/ETF sorting', () => {
    expect(readPortfolioFilterQuery('?owners=me&accounts=tax&sort=context&direction=desc')).toEqual({
      owners: ['me'],
      accounts: ['tax'],
      sidebarFilter: null,
      sort: { key: 'themeEtfPercent', direction: 'desc' },
    })
  })

  it('parses type sort token for holdings type sorting', () => {
    expect(readPortfolioFilterQuery('?owners=me&accounts=tax&sort=type&direction=asc')).toEqual({
      owners: ['me'],
      accounts: ['tax'],
      sidebarFilter: null,
      sort: { key: 'type', direction: 'asc' },
    })
  })

  it('parses sidebar filter token when valid', () => {
    expect(readPortfolioFilterQuery('?owners=me&accounts=tax&sidebar=strategy%3Acore')).toEqual({
      owners: ['me'],
      accounts: ['tax'],
      sidebarFilter: 'strategy:core',
      sort: { key: 'totalDollar', direction: 'desc' },
    })
  })

  it('drops invalid sidebar filter token', () => {
    expect(readPortfolioFilterQuery('?owners=me&accounts=tax&sidebar=unknown')).toEqual({
      owners: ['me'],
      accounts: ['tax'],
      sidebarFilter: null,
      sort: { key: 'totalDollar', direction: 'desc' },
    })
  })

  it('writes canonical readable query params', () => {
    expect(
      writePortfolioFilterQuery({
        owners: ['wife', 'me'],
        accounts: ['roth', 'tax'],
        sidebarFilter: null,
        sort: { key: 'dayChangePercent', direction: 'desc' },
      }),
    ).toBe('owners=me,wife&accounts=tax,roth&sort=day&direction=desc')
  })

  it('writes context sort token for % Theme/ETF sort key', () => {
    expect(
      writePortfolioFilterQuery({
        owners: ['me'],
        accounts: ['tax'],
        sidebarFilter: null,
        sort: { key: 'themeEtfPercent', direction: 'desc' },
      }),
    ).toBe('owners=me&accounts=tax&sort=context&direction=desc')
  })

  it('writes type sort token for holdings type sort key', () => {
    expect(
      writePortfolioFilterQuery({
        owners: ['me'],
        accounts: ['tax'],
        sidebarFilter: null,
        sort: { key: 'type', direction: 'asc' },
      }),
    ).toBe('owners=me&accounts=tax&sort=type&direction=asc')
  })

  it('writes sidebar filter token when set', () => {
    expect(
      writePortfolioFilterQuery({
        owners: ['me'],
        accounts: ['tax'],
        sidebarFilter: 'strategy:core',
        sort: { key: 'totalDollar', direction: 'desc' },
      }),
    ).toBe('owners=me&accounts=tax&sort=total&direction=desc&sidebar=strategy%3Acore')
  })

  it('writes explicit empty owner selection when owner list is empty', () => {
    expect(
      writePortfolioFilterQuery({
        owners: [],
        accounts: ['tax', 'trad', 'roth'],
        sidebarFilter: null,
        sort: { key: 'totalDollar', direction: 'desc' },
      }),
    ).toBe('owners=&accounts=tax,trad,roth&sort=total&direction=desc')
  })

  it('preserves explicit empty owners/accounts in query state', () => {
    expect(readPortfolioFilterQuery('?owners=&accounts=&sort=total&direction=desc')).toEqual({
      owners: [],
      accounts: [],
      sidebarFilter: null,
      sort: { key: 'totalDollar', direction: 'desc' },
    })
  })

  it('merges filter params while preserving unrelated query params', () => {
    expect(
      mergePortfolioFilterQuery('?view=compact&owners=wife&accounts=roth&sort=ticker&theme=ocean', {
        owners: ['me'],
        accounts: ['tax', 'trad'],
        sidebarFilter: null,
        sort: { key: 'percentOfSelectedTotal', direction: 'desc' },
      }),
    ).toBe('?view=compact&theme=ocean&owners=me&accounts=tax,trad&sort=percent&direction=desc')
  })
})
