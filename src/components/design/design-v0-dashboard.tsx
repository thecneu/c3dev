import {
  type CSSProperties,
  type ChangeEvent,
  type MouseEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

type OwnerFilter = 'me' | 'wife' | 'both'
type AccountType = 'tax' | 'trad' | 'roth'
type ThemeId = 'all' | 'broad' | 'core-tech' | 'software' | 'semis' | 'dividend' | 'cash'
type FilterableThemeId = Exclude<ThemeId, 'all'>

type ThemeDefinition = {
  avatarClass: string
  barClass: string
  chipClass: string
  colorHex: string
  dotClass: string
  id: FilterableThemeId
  name: string
  targetPct: number
  textClass: string
}

type HoldingRecord = {
  account: AccountType
  cost: number
  dayChangePct: number
  name: string
  owner: Exclude<OwnerFilter, 'both'>
  price: number
  shares: number
  themeId: FilterableThemeId
  ticker: string
}

type ThemeMetrics = ThemeDefinition & {
  actualPct: number
  driftPct: number
  holdingsCount: number
  value: number
}

type RecommendationCardModel = {
  action: string
  accentClass: string
  description: string
  title: string
  value: string
}

type OwnerOption = {
  id: OwnerFilter
  label: string
}

type AccountOption = {
  badgeClass: string
  id: AccountType
  label: string
}

type DecoratedTableRow = {
  avatarStyle: CSSProperties
  gainDollar: number
  gainPct: number
  holding: HoldingRecord
  markerStyle: CSSProperties
  portfolioPct: number
  targetPerHolding: number
  theme: ThemeDefinition
  themeChipStyle: CSSProperties
  value: number
  widthStyle: CSSProperties
}

const THEMES: ThemeDefinition[] = [
  {
    id: 'broad',
    name: 'Broad ETFs',
    colorHex: '#4D8BF0',
    targetPct: 30,
    dotClass: 'bg-[#4D8BF0]',
    textClass: 'text-[#4D8BF0]',
    barClass: 'bg-[#4D8BF0]',
    avatarClass: 'bg-[#4D8BF0]/15 text-[#4D8BF0]',
    chipClass: 'bg-[#4D8BF0]/20 text-[#4D8BF0]',
  },
  {
    id: 'core-tech',
    name: 'Core Tech',
    colorHex: '#00D4A8',
    targetPct: 24,
    dotClass: 'bg-[#00D4A8]',
    textClass: 'text-[#00D4A8]',
    barClass: 'bg-[#00D4A8]',
    avatarClass: 'bg-[#00D4A8]/15 text-[#00D4A8]',
    chipClass: 'bg-[#00D4A8]/20 text-[#00D4A8]',
  },
  {
    id: 'software',
    name: 'Software',
    colorHex: '#F0A030',
    targetPct: 16,
    dotClass: 'bg-[#F0A030]',
    textClass: 'text-[#F0A030]',
    barClass: 'bg-[#F0A030]',
    avatarClass: 'bg-[#F0A030]/15 text-[#F0A030]',
    chipClass: 'bg-[#F0A030]/20 text-[#F0A030]',
  },
  {
    id: 'semis',
    name: 'Semiconductors',
    colorHex: '#B07CF8',
    targetPct: 20,
    dotClass: 'bg-[#B07CF8]',
    textClass: 'text-[#B07CF8]',
    barClass: 'bg-[#B07CF8]',
    avatarClass: 'bg-[#B07CF8]/15 text-[#B07CF8]',
    chipClass: 'bg-[#B07CF8]/20 text-[#B07CF8]',
  },
  {
    id: 'dividend',
    name: 'Dividend',
    colorHex: '#F07655',
    targetPct: 7,
    dotClass: 'bg-[#F07655]',
    textClass: 'text-[#F07655]',
    barClass: 'bg-[#F07655]',
    avatarClass: 'bg-[#F07655]/15 text-[#F07655]',
    chipClass: 'bg-[#F07655]/20 text-[#F07655]',
  },
  {
    id: 'cash',
    name: 'Cash',
    colorHex: '#6B7280',
    targetPct: 3,
    dotClass: 'bg-[#6B7280]',
    textClass: 'text-[#9CA3AF]',
    barClass: 'bg-[#6B7280]',
    avatarClass: 'bg-slate-700/70 text-slate-300',
    chipClass: 'bg-slate-700/70 text-slate-300',
  },
]

const THEME_BY_ID: Record<FilterableThemeId, ThemeDefinition> = THEMES.reduce(
  (accumulator, theme) => {
    accumulator[theme.id] = theme
    return accumulator
  },
  {} as Record<FilterableThemeId, ThemeDefinition>,
)

const HOLDINGS: HoldingRecord[] = [
  {
    ticker: 'VTI',
    name: 'Vanguard Total Stock Market ETF',
    price: 273.12,
    shares: 31,
    cost: 244.7,
    dayChangePct: 0.86,
    owner: 'me',
    account: 'tax',
    themeId: 'broad',
  },
  {
    ticker: 'VOO',
    name: 'Vanguard S&P 500 ETF',
    price: 524.41,
    shares: 20,
    cost: 476.8,
    dayChangePct: 0.73,
    owner: 'wife',
    account: 'roth',
    themeId: 'broad',
  },
  {
    ticker: 'QQQM',
    name: 'Invesco NASDAQ 100 ETF',
    price: 204.9,
    shares: 39,
    cost: 182.6,
    dayChangePct: 1.21,
    owner: 'me',
    account: 'trad',
    themeId: 'core-tech',
  },
  {
    ticker: 'MSFT',
    name: 'Microsoft Corporation',
    price: 486.2,
    shares: 17,
    cost: 418.45,
    dayChangePct: 1.47,
    owner: 'wife',
    account: 'trad',
    themeId: 'core-tech',
  },
  {
    ticker: 'AAPL',
    name: 'Apple Inc.',
    price: 232.18,
    shares: 26,
    cost: 199.2,
    dayChangePct: 0.94,
    owner: 'me',
    account: 'roth',
    themeId: 'software',
  },
  {
    ticker: 'ADBE',
    name: 'Adobe Inc.',
    price: 610.9,
    shares: 7,
    cost: 548.2,
    dayChangePct: 1.62,
    owner: 'wife',
    account: 'tax',
    themeId: 'software',
  },
  {
    ticker: 'NVDA',
    name: 'NVIDIA Corporation',
    price: 964.6,
    shares: 10,
    cost: 832.15,
    dayChangePct: 2.15,
    owner: 'me',
    account: 'tax',
    themeId: 'semis',
  },
  {
    ticker: 'AVGO',
    name: 'Broadcom Inc.',
    price: 1398.4,
    shares: 6,
    cost: 1160.0,
    dayChangePct: 1.91,
    owner: 'wife',
    account: 'trad',
    themeId: 'semis',
  },
  {
    ticker: 'SCHD',
    name: 'Schwab U.S. Dividend Equity ETF',
    price: 83.16,
    shares: 96,
    cost: 75.2,
    dayChangePct: 0.38,
    owner: 'me',
    account: 'roth',
    themeId: 'dividend',
  },
  {
    ticker: 'DGRO',
    name: 'iShares Core Dividend Growth ETF',
    price: 60.45,
    shares: 112,
    cost: 56.85,
    dayChangePct: 0.24,
    owner: 'wife',
    account: 'tax',
    themeId: 'dividend',
  },
  {
    ticker: 'SPAXX',
    name: 'Fidelity Government Money Market',
    price: 1,
    shares: 6400,
    cost: 1,
    dayChangePct: 0,
    owner: 'me',
    account: 'trad',
    themeId: 'cash',
  },
  {
    ticker: 'CASH',
    name: 'Settlement Cash',
    price: 1,
    shares: 5100,
    cost: 1,
    dayChangePct: 0,
    owner: 'wife',
    account: 'tax',
    themeId: 'cash',
  },
]

const OWNER_OPTIONS: OwnerOption[] = [
  { id: 'me', label: 'Me' },
  { id: 'wife', label: 'Wife' },
  { id: 'both', label: 'Both' },
]

const ACCOUNT_OPTIONS: AccountOption[] = [
  { id: 'trad', label: 'Trad', badgeClass: 'bg-blue-500/15 text-blue-200' },
  { id: 'roth', label: 'Roth', badgeClass: 'bg-emerald-500/15 text-emerald-200' },
  { id: 'tax', label: 'Tax', badgeClass: 'bg-rose-500/15 text-rose-200' },
]

const CURRENCY_FORMATTER = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 2,
  style: 'currency',
})

const WHOLE_CURRENCY_FORMATTER = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 0,
  style: 'currency',
})

const NUMBER_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
})

const SPARKLINES = {
  drift: [11, 9, 12, 10, 13, 11, 14, 12, 15, 13],
  momentum: [6, 8, 7, 10, 9, 12, 11, 13, 12, 14],
  value: [18, 20, 19, 23, 22, 25, 24, 27, 28, 29],
} as const

const ALLOCATION_SCALE_MAX = 30
const EMPTY_RING_STYLE: CSSProperties = {
  background: 'conic-gradient(#1f2937 0deg 360deg)',
}
const ROOT_FONT_STYLE: CSSProperties = {
  fontFamily: '"Manrope", "Segoe UI", sans-serif',
}
const DISPLAY_FONT_STYLE: CSSProperties = {
  fontFamily: '"Sora", "Segoe UI", sans-serif',
}
const ALL_ACCOUNT_TYPES: AccountType[] = ACCOUNT_OPTIONS.map((option) => option.id)

export function DesignV0Dashboard() {
  const [ownerFilter, setOwnerFilter] = useState<OwnerFilter>('both')
  const [selectedAccounts, setSelectedAccounts] = useState<AccountType[]>(ALL_ACCOUNT_TYPES)
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false)
  const [activeThemeId, setActiveThemeId] = useState<ThemeId>('all')
  const accountMenuRef = useRef<HTMLDivElement | null>(null)

  const ownerScopedHoldings = useMemo(() => {
    if (ownerFilter === 'both') {
      return HOLDINGS
    }
    return HOLDINGS.filter((holding) => holding.owner === ownerFilter)
  }, [ownerFilter])

  const holdingsForStats = useMemo(() => {
    const selectedSet = new Set(selectedAccounts)
    return ownerScopedHoldings.filter((holding) => selectedSet.has(holding.account))
  }, [ownerScopedHoldings, selectedAccounts])

  const totalValue = useMemo(
    () => holdingsForStats.reduce((sum, holding) => sum + marketValue(holding), 0),
    [holdingsForStats],
  )

  const totalCost = useMemo(
    () => holdingsForStats.reduce((sum, holding) => sum + holding.cost * holding.shares, 0),
    [holdingsForStats],
  )

  const totalDayGain = useMemo(
    () => holdingsForStats.reduce((sum, holding) => sum + (marketValue(holding) * holding.dayChangePct) / 100, 0),
    [holdingsForStats],
  )

  const totalGain = totalValue - totalCost
  const totalDayPct = totalValue > 0 ? (totalDayGain / totalValue) * 100 : 0
  const totalGainPct = totalCost > 0 ? (totalGain / totalCost) * 100 : 0

  const topMover = useMemo(
    () =>
      holdingsForStats.reduce<HoldingRecord | null>((currentBest, holding) => {
        if (currentBest === null || holding.dayChangePct > currentBest.dayChangePct) {
          return holding
        }
        return currentBest
      }, null),
    [holdingsForStats],
  )

  const laggard = useMemo(
    () =>
      holdingsForStats.reduce<HoldingRecord | null>((currentWorst, holding) => {
        const gainPct = gainPercent(holding)
        if (currentWorst === null || gainPct < gainPercent(currentWorst)) {
          return holding
        }
        return currentWorst
      }, null),
    [holdingsForStats],
  )

  const themeMetrics = useMemo(() => {
    return THEMES.map((theme) => {
      const themedHoldings = holdingsForStats.filter((holding) => holding.themeId === theme.id)
      const value = themedHoldings.reduce((sum, holding) => sum + marketValue(holding), 0)
      const actualPct = totalValue > 0 ? (value / totalValue) * 100 : 0
      return {
        actualPct,
        avatarClass: theme.avatarClass,
        barClass: theme.barClass,
        chipClass: theme.chipClass,
        colorHex: theme.colorHex,
        dotClass: theme.dotClass,
        driftPct: actualPct - theme.targetPct,
        holdingsCount: themedHoldings.length,
        id: theme.id,
        name: theme.name,
        targetPct: theme.targetPct,
        textClass: theme.textClass,
        value,
      } satisfies ThemeMetrics
    }).sort((left, right) => right.actualPct - left.actualPct)
  }, [holdingsForStats, totalValue])

  const allocationByTheme = useMemo(
    () =>
      themeMetrics.reduce(
        (accumulator, theme) => {
          accumulator[theme.id] = theme
          return accumulator
        },
        {} as Record<FilterableThemeId, ThemeMetrics>,
      ),
    [themeMetrics],
  )

  const largestDriftTheme = useMemo(
    () =>
      themeMetrics.reduce<ThemeMetrics | null>((currentLargest, theme) => {
        if (currentLargest === null || Math.abs(theme.driftPct) > Math.abs(currentLargest.driftPct)) {
          return theme
        }
        return currentLargest
      }, null),
    [themeMetrics],
  )

  const overweightTheme = useMemo(
    () =>
      themeMetrics.reduce<ThemeMetrics | null>((currentMostOver, theme) => {
        if (currentMostOver === null || theme.driftPct > currentMostOver.driftPct) {
          return theme
        }
        return currentMostOver
      }, null),
    [themeMetrics],
  )

  const underweightTheme = useMemo(
    () =>
      themeMetrics.reduce<ThemeMetrics | null>((currentMostUnder, theme) => {
        if (currentMostUnder === null || theme.driftPct < currentMostUnder.driftPct) {
          return theme
        }
        return currentMostUnder
      }, null),
    [themeMetrics],
  )

  const recommendations = useMemo<RecommendationCardModel[]>(() => {
    const models: RecommendationCardModel[] = []

    if (overweightTheme && overweightTheme.driftPct > 0.5) {
      models.push({
        action: 'Trim',
        accentClass: 'text-rose-300',
        description: `${formatSignedPercent(overweightTheme.driftPct)} over target`,
        title: overweightTheme.name,
        value: `-${WHOLE_CURRENCY_FORMATTER.format((overweightTheme.driftPct / 100) * totalValue)}`,
      })
    }

    if (underweightTheme && underweightTheme.driftPct < -0.5) {
      models.push({
        action: 'Build',
        accentClass: 'text-emerald-300',
        description: `${formatSignedPercent(underweightTheme.driftPct)} under target`,
        title: underweightTheme.name,
        value: `+${WHOLE_CURRENCY_FORMATTER.format(Math.abs((underweightTheme.driftPct / 100) * totalValue))}`,
      })
    }

    if (topMover) {
      models.push({
        action: 'Momentum',
        accentClass: 'text-sky-300',
        description: `${topMover.name} is leading today`,
        title: topMover.ticker,
        value: `${formatSignedPercent(topMover.dayChangePct)} day`,
      })
    }

    if (laggard) {
      const laggardGainPct = gainPercent(laggard)
      models.push({
        action: 'Review',
        accentClass: 'text-amber-300',
        description: `${laggard.name} remains below cost`,
        title: laggard.ticker,
        value: `${formatSignedPercent(laggardGainPct)} since entry`,
      })
    }

    return models.slice(0, 4)
  }, [laggard, overweightTheme, topMover, totalValue, underweightTheme])

  const tableRows = useMemo(() => {
    const rows =
      activeThemeId === 'all'
        ? holdingsForStats
        : holdingsForStats.filter((holding) => holding.themeId === activeThemeId)

    return [...rows].sort((left, right) => marketValue(right) - marketValue(left))
  }, [activeThemeId, holdingsForStats])

  const decoratedTableRows = useMemo<DecoratedTableRow[]>(() => {
    return tableRows.map((holding) => {
      const theme = THEME_BY_ID[holding.themeId]
      const { holdingsCount } = allocationByTheme[holding.themeId] ?? {
        holdingsCount: 1,
      }
      const value = marketValue(holding)
      const portfolioPct = totalValue > 0 ? (value / totalValue) * 100 : 0
      const targetPerHolding = theme.targetPct / Math.max(holdingsCount, 1)
      const gainDollar = (holding.price - holding.cost) * holding.shares
      const gainPct = gainPercent(holding)

      return {
        avatarStyle: toAvatarStyle(theme.colorHex),
        gainDollar,
        gainPct,
        holding,
        markerStyle: leftPercentStyle((targetPerHolding / ALLOCATION_SCALE_MAX) * 100),
        portfolioPct,
        targetPerHolding,
        theme,
        themeChipStyle: toChipStyle(theme.colorHex),
        value,
        widthStyle: widthPercentStyle((portfolioPct / ALLOCATION_SCALE_MAX) * 100),
      }
    })
  }, [allocationByTheme, tableRows, totalValue])

  const selectedAccountOptions = useMemo(() => {
    return ACCOUNT_OPTIONS.filter((option) => selectedAccounts.includes(option.id))
  }, [selectedAccounts])

  const accountSummary = useMemo(() => {
    if (selectedAccountOptions.length === ACCOUNT_OPTIONS.length) {
      return 'All Account Types'
    }
    if (selectedAccountOptions.length === 0) {
      return 'None Selected'
    }
    return selectedAccountOptions.map((option) => option.label).join(', ')
  }, [selectedAccountOptions])

  const ringThemes = useMemo(() => {
    return themeMetrics.filter((theme) => theme.value > 0.05)
  }, [themeMetrics])

  const ringStyle = useMemo<CSSProperties>(() => {
    if (ringThemes.length === 0) {
      return EMPTY_RING_STYLE
    }
    return gradientStyle(buildConicGradient(ringThemes))
  }, [ringThemes])

  const topbarDate = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        dateStyle: 'medium',
      }).format(new Date()),
    [],
  )

  const handleOwnerSelectChange = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const nextOwner = parseOwnerFilter(event.target.value)
    if (nextOwner) {
      setOwnerFilter(nextOwner)
    }
  }, [])

  const handleAccountMenuToggle = useCallback(() => {
    setIsAccountMenuOpen((current) => !current)
  }, [])

  const handleAccountOptionToggle = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    const { accountId } = event.currentTarget.dataset
    const accountType = parseAccountType(accountId)
    if (!accountType) {
      return
    }

    setSelectedAccounts((current) => {
      if (current.includes(accountType)) {
        if (current.length === 1) {
          return current
        }
        return current.filter((entry) => entry !== accountType)
      }
      return [...current, accountType]
    })
  }, [])

  const handleSelectAllAccounts = useCallback(() => {
    setSelectedAccounts(ALL_ACCOUNT_TYPES)
  }, [])

  const handleClearAccountSelection = useCallback(() => {
    setSelectedAccounts((current) => {
      if (current.length === 1) {
        return current
      }
      return [current[0] ?? 'trad']
    })
  }, [])

  const handleAccountMenuContainerKeyDown = useCallback((event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      setIsAccountMenuOpen(false)
    }
  }, [])

  useEffect(() => {
    if (!isAccountMenuOpen) {
      return
    }

    const handleDocumentMouseDown = (event: globalThis.MouseEvent) => {
      if (!accountMenuRef.current) {
        return
      }
      if (!(event.target instanceof Node)) {
        return
      }
      if (!accountMenuRef.current.contains(event.target)) {
        setIsAccountMenuOpen(false)
      }
    }

    const handleDocumentEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAccountMenuOpen(false)
      }
    }

    window.addEventListener('mousedown', handleDocumentMouseDown)
    window.addEventListener('keydown', handleDocumentEscape)

    return () => {
      window.removeEventListener('mousedown', handleDocumentMouseDown)
      window.removeEventListener('keydown', handleDocumentEscape)
    }
  }, [isAccountMenuOpen])

  const handleAccountChipRemove = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    const { accountId } = event.currentTarget.dataset
    const accountType = parseAccountType(accountId)
    if (!accountType) {
      return
    }

    setSelectedAccounts((current) => {
      if (!current.includes(accountType)) {
        return current
      }
      if (current.length === 1) {
        return current
      }
      return current.filter((entry) => entry !== accountType)
    })
  }, [])

  const handleThemeButtonClick = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    const { themeId } = event.currentTarget.dataset
    const nextTheme = parseThemeId(themeId)
    if (nextTheme) {
      setActiveThemeId(nextTheme)
    }
  }, [])

  return (
    <section
      className='relative overflow-hidden rounded-[28px] border border-slate-800/80 bg-slate-950 px-4 py-5 text-slate-100 shadow-[0_40px_120px_-56px_rgba(0,0,0,0.95)] md:px-6 md:py-6'
      style={ROOT_FONT_STYLE}
    >
      <div className='pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(77,139,240,0.18),_transparent_45%),radial-gradient(circle_at_90%_10%,_rgba(176,124,248,0.12),_transparent_35%)]' />
      <div className='relative space-y-4'>
        <header className='flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 px-4 py-3'>
          <div className='space-y-2'>
            <div className='inline-flex items-center gap-3 rounded-md border border-slate-700 bg-slate-900 px-3 py-2'>
              <div className='inline-flex size-7 items-center justify-center rounded-md bg-gradient-to-br from-blue-400 to-violet-400 text-xs font-bold text-slate-950'>
                C3
              </div>
              <div>
                <p
                  className='text-[0.8rem] leading-none tracking-[0.16em] text-slate-100 uppercase'
                  style={DISPLAY_FONT_STYLE}
                >
                  Portfolio Intelligence
                </p>
                <p className='text-[0.68rem] text-slate-500'>Phase 0 visual baseline</p>
              </div>
            </div>
            <p className='text-xs tracking-[0.16em] text-slate-500 uppercase'>Home / Portfolio / Overview</p>
          </div>
          <div className='flex items-center gap-2'>
            <Badge className='border-slate-700 bg-slate-900/90 px-3 py-1 text-slate-300'>{topbarDate}</Badge>
            <Button className='h-8 rounded-md border border-sky-300/20 bg-sky-500 px-3 text-xs text-slate-950 hover:bg-sky-400'>
              Add Position
            </Button>
          </div>
        </header>

        <div className='grid gap-3 xl:grid-cols-3'>
          <Card className='min-h-[182px] border-slate-800 bg-slate-900/80 text-slate-100'>
            <CardContent className='space-y-3 p-4'>
              <p className='text-[0.64rem] tracking-[0.2em] text-slate-400 uppercase'>Portfolio Snapshot</p>
              <p className='text-3xl leading-none font-semibold tracking-tight'>{WHOLE_CURRENCY_FORMATTER.format(totalValue)}</p>
              <p className={cn('text-sm', totalDayPct >= 0 ? 'text-emerald-300' : 'text-rose-300')}>
                {formatSignedPercent(totalDayPct)} today · {formatSignedCurrency(totalDayGain)}
              </p>
              <div className='grid grid-cols-2 gap-2 border-t border-slate-800 pt-2'>
                <div>
                  <p className='text-[0.62rem] tracking-[0.16em] text-slate-500 uppercase'>Cost Basis</p>
                  <p className='text-sm text-slate-200'>{WHOLE_CURRENCY_FORMATTER.format(totalCost)}</p>
                </div>
                <div>
                  <p className='text-[0.62rem] tracking-[0.16em] text-slate-500 uppercase'>All-Time P&L</p>
                  <p className={cn('text-sm', totalGain >= 0 ? 'text-emerald-300' : 'text-rose-300')}>
                    {formatSignedCurrency(totalGain)}
                  </p>
                </div>
              </div>
              <MiniSparkline color='#4D8BF0' values={SPARKLINES.value} />
            </CardContent>
          </Card>

          <Card className='min-h-[182px] border-slate-800 bg-slate-900/80 text-slate-100'>
            <CardContent className='space-y-2 p-4'>
              <p className='text-[0.64rem] tracking-[0.2em] text-slate-400 uppercase'>Top Mover</p>
              <p className='text-2xl font-semibold tracking-tight'>{topMover?.ticker ?? '--'}</p>
              <p className='text-xs text-slate-400'>{topMover?.name ?? 'No filtered holdings'}</p>
              <p className='text-sm text-emerald-300'>{topMover ? `${formatSignedPercent(topMover.dayChangePct)} day` : 'n/a'}</p>
              <p className='text-[0.7rem] text-slate-500'>Allocation momentum signal</p>
              <MiniSparkline color='#00D4A8' values={SPARKLINES.momentum} />
            </CardContent>
          </Card>

          <Card className='min-h-[182px] border-slate-800 bg-slate-900/80 text-slate-100'>
            <CardContent className='space-y-2 p-4'>
              <p className='text-[0.64rem] tracking-[0.2em] text-slate-400 uppercase'>Largest Drift</p>
              <p
                className={cn(
                  'text-2xl font-semibold tracking-tight',
                  (largestDriftTheme?.driftPct ?? 0) >= 0 ? 'text-amber-300' : 'text-sky-300',
                )}
              >
                {largestDriftTheme ? formatSignedPercent(largestDriftTheme.driftPct) : '--'}
              </p>
              <p className='text-xs text-slate-400'>{largestDriftTheme?.name ?? 'No active theme data'}</p>
              <p className='text-sm text-amber-200'>
                {largestDriftTheme ? `${largestDriftTheme.actualPct.toFixed(1)}% actual vs ${largestDriftTheme.targetPct}% target` : 'n/a'}
              </p>
              <p className={cn('text-[0.7rem]', totalGainPct >= 0 ? 'text-emerald-200/80' : 'text-rose-200/80')}>
                Portfolio all-time return {formatSignedPercent(totalGainPct)}
              </p>
              <MiniSparkline color='#F0A030' values={SPARKLINES.drift} />
            </CardContent>
          </Card>
        </div>

        <div className='grid gap-3 lg:grid-cols-4'>
          {recommendations.map((recommendation) => (
            <Card
              key={`${recommendation.action}-${recommendation.title}`}
              className='border-slate-800 bg-slate-900/75 text-slate-100 transition-colors hover:bg-slate-900'
            >
              <CardContent className='space-y-1 p-4'>
                <p className={cn('text-[0.62rem] font-semibold tracking-[0.2em] uppercase', recommendation.accentClass)}>
                  {recommendation.action}
                </p>
                <p className='text-sm font-semibold'>{recommendation.title}</p>
                <p className='text-xs text-slate-400'>{recommendation.description}</p>
                <p className={cn('text-xs font-semibold', recommendation.accentClass)}>{recommendation.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className='grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]'>
          <Card className='overflow-hidden border-slate-800 bg-slate-900/80 text-slate-100'>
            <CardHeader className='space-y-3 border-b border-slate-800 bg-slate-900 px-4 py-3'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <CardTitle className='text-sm tracking-[0.18em] uppercase'>Holdings</CardTitle>
                <Badge className='border-slate-700 bg-slate-800 px-2 py-0 text-[0.68rem] text-slate-300'>
                  {decoratedTableRows.length} positions
                </Badge>
              </div>
              <div className='grid gap-2 sm:grid-cols-2'>
                <label className='space-y-1 text-xs'>
                  <span className='tracking-[0.16em] text-slate-500 uppercase'>Owner</span>
                  <select
                    className='h-8 w-full rounded-md border border-slate-700 bg-slate-900 px-2 text-sm text-slate-100 outline-none focus:border-slate-500'
                    onChange={handleOwnerSelectChange}
                    value={ownerFilter}
                  >
                    {OWNER_OPTIONS.map((ownerOption) => (
                      <option key={ownerOption.id} value={ownerOption.id}>
                        {ownerOption.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div
                  className='relative space-y-1 text-xs'
                  onKeyDown={handleAccountMenuContainerKeyDown}
                  ref={accountMenuRef}
                >
                  <span className='tracking-[0.16em] text-slate-500 uppercase'>Account Types</span>
                  <Button
                    className='h-8 w-full justify-between rounded-md border border-slate-700 bg-slate-900 px-2 text-left text-sm text-slate-200 hover:bg-slate-800'
                    onClick={handleAccountMenuToggle}
                    size='sm'
                    type='button'
                    variant='ghost'
                  >
                    <span className='truncate'>{accountSummary}</span>
                    <span className='text-[0.62rem] text-slate-500'>{isAccountMenuOpen ? '▲' : '▼'}</span>
                  </Button>
                  {isAccountMenuOpen ? (
                    <Card className='absolute z-30 mt-1 w-full border-slate-700 bg-slate-900 text-slate-100 shadow-lg'>
                      <CardContent className='space-y-2 p-2'>
                        <div className='grid gap-1'>
                          {ACCOUNT_OPTIONS.map((accountOption) => {
                            const isSelected = selectedAccounts.includes(accountOption.id)
                            return (
                              <button
                                key={accountOption.id}
                                className={cn(
                                  'flex items-center justify-between rounded-md border px-2 py-1.5 text-left text-xs transition-colors',
                                  isSelected
                                    ? 'border-slate-500 bg-slate-800 text-slate-100'
                                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800',
                                )}
                                data-account-id={accountOption.id}
                                onClick={handleAccountOptionToggle}
                                type='button'
                              >
                                <span className='inline-flex items-center gap-2'>
                                  <span className={cn('rounded px-1.5 py-0.5 text-[0.58rem]', accountOption.badgeClass)}>
                                    {accountOption.label}
                                  </span>
                                </span>
                                <span className={cn('text-[0.65rem]', isSelected ? 'text-emerald-300' : 'text-slate-600')}>
                                  {isSelected ? '✓' : '○'}
                                </span>
                              </button>
                            )
                          })}
                        </div>
                        <div className='grid grid-cols-2 gap-1 pt-1'>
                          <Button
                            className='h-7 rounded-md border border-slate-700 bg-slate-900 text-[0.65rem] text-slate-300 hover:bg-slate-800'
                            onClick={handleSelectAllAccounts}
                            size='sm'
                            type='button'
                            variant='ghost'
                          >
                            Select All
                          </Button>
                          <Button
                            className='h-7 rounded-md border border-slate-700 bg-slate-900 text-[0.65rem] text-slate-300 hover:bg-slate-800'
                            onClick={handleClearAccountSelection}
                            size='sm'
                            type='button'
                            variant='ghost'
                          >
                            Keep One
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ) : null}
                </div>
              </div>
              <div className='flex flex-wrap gap-1'>
                {selectedAccountOptions.map((accountOption) => (
                  <button
                    key={accountOption.id}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[0.62rem] text-slate-200',
                      accountOption.badgeClass,
                    )}
                    data-account-id={accountOption.id}
                    onClick={handleAccountChipRemove}
                    type='button'
                  >
                    {accountOption.label}
                    <span className='text-[0.6rem]'>×</span>
                  </button>
                ))}
              </div>
            </CardHeader>

            <div className='border-b border-slate-800 bg-slate-900/70'>
              <div className='flex gap-1 overflow-x-auto px-2 py-1.5'>
                <Button
                  className={cn(
                    'h-8 rounded-md border border-transparent bg-transparent px-3 text-xs text-slate-400',
                    activeThemeId === 'all' && 'border-slate-700 bg-slate-800 text-slate-100',
                  )}
                  data-theme-id='all'
                  onClick={handleThemeButtonClick}
                  size='sm'
                  type='button'
                  variant='ghost'
                >
                  <span className='inline-flex items-center gap-1.5 leading-none'>
                    <span className='inline-block size-1.5 rounded-full bg-slate-500/60' />
                    <span className='leading-none'>All</span>
                  </span>
                </Button>
                {themeMetrics.map((theme) => (
                  <Button
                    key={theme.id}
                    className={cn(
                      'h-8 rounded-md border border-transparent bg-transparent px-3 text-xs text-slate-400',
                      activeThemeId === theme.id && 'border-slate-700 bg-slate-800 text-slate-100',
                    )}
                    data-theme-id={theme.id}
                    onClick={handleThemeButtonClick}
                    size='sm'
                    type='button'
                    variant='ghost'
                  >
                    <span className='inline-flex items-center gap-1.5 leading-none'>
                      <span className={cn('inline-block size-1.5 rounded-full', theme.dotClass)} />
                      <span className='leading-none'>{theme.name}</span>
                      <span className='text-[0.65rem] leading-none text-slate-500'>{theme.actualPct.toFixed(1)}%</span>
                    </span>
                  </Button>
                ))}
              </div>
            </div>

            <Table className='min-w-[820px]'>
              <TableHeader>
                <TableRow className='border-slate-800 hover:bg-slate-900/80'>
                  <TableHead className='px-4 py-2 text-[0.62rem] tracking-[0.16em] text-slate-500 uppercase'>Asset</TableHead>
                  <TableHead className='px-3 py-2 text-right text-[0.62rem] tracking-[0.16em] text-slate-500 uppercase'>Price</TableHead>
                  <TableHead className='px-3 py-2 text-right text-[0.62rem] tracking-[0.16em] text-slate-500 uppercase'>Shares</TableHead>
                  <TableHead className='px-3 py-2 text-right text-[0.62rem] tracking-[0.16em] text-slate-500 uppercase'>
                    Market Value
                  </TableHead>
                  <TableHead className='px-3 py-2 text-right text-[0.62rem] tracking-[0.16em] text-slate-500 uppercase'>Day</TableHead>
                  <TableHead className='px-3 py-2 text-right text-[0.62rem] tracking-[0.16em] text-slate-500 uppercase'>
                    Gain / Loss
                  </TableHead>
                  <TableHead className='px-4 py-2 text-right text-[0.62rem] tracking-[0.16em] text-slate-500 uppercase'>
                    Alloc / Target
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {decoratedTableRows.map((row) => {
                  const { gainDollar, gainPct, holding, markerStyle, portfolioPct, targetPerHolding, theme, themeChipStyle, value, widthStyle, avatarStyle } =
                    row

                  return (
                    <TableRow key={`${holding.ticker}-${holding.owner}-${holding.account}`} className='border-slate-800 hover:bg-slate-800/35'>
                      <TableCell className='px-4 py-2.5'>
                        <div className='flex items-center gap-3'>
                          <div
                            className={cn(
                              'inline-flex size-8 items-center justify-center rounded-md text-[0.66rem] font-semibold',
                              theme.avatarClass,
                            )}
                            style={avatarStyle}
                          >
                            {holding.ticker.slice(0, 2)}
                          </div>
                          <div className='space-y-0.5'>
                            <p className='text-sm font-semibold'>{holding.ticker}</p>
                            <p className='text-xs text-slate-400'>{holding.name}</p>
                            <div className='flex items-center gap-1'>
                              <span
                                className={cn(
                                  'rounded px-1.5 py-0.5 text-[0.55rem] tracking-[0.08em] uppercase',
                                  theme.chipClass,
                                )}
                                style={themeChipStyle}
                              >
                                {theme.name}
                              </span>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className='px-3 py-2.5 text-right text-sm'>{CURRENCY_FORMATTER.format(holding.price)}</TableCell>
                      <TableCell className='px-3 py-2.5 text-right text-sm'>{NUMBER_FORMATTER.format(holding.shares)}</TableCell>
                      <TableCell className='px-3 py-2.5 text-right text-sm'>{WHOLE_CURRENCY_FORMATTER.format(value)}</TableCell>
                      <TableCell
                        className={cn(
                          'px-3 py-2.5 text-right text-sm font-semibold',
                          holding.dayChangePct >= 0 ? 'text-emerald-300' : 'text-rose-300',
                        )}
                      >
                        {formatSignedPercent(holding.dayChangePct)}
                      </TableCell>
                      <TableCell className='px-3 py-2.5 text-right'>
                        <p className={cn('text-sm font-semibold', gainDollar >= 0 ? 'text-emerald-300' : 'text-rose-300')}>
                          {formatSignedCurrency(gainDollar)}
                        </p>
                        <p className={cn('text-xs', gainPct >= 0 ? 'text-emerald-200/80' : 'text-rose-200/80')}>
                          {formatSignedPercent(gainPct)}
                        </p>
                      </TableCell>
                      <TableCell className='px-4 py-2.5 text-right'>
                        <div className='space-y-1'>
                          <p className='text-xs text-slate-300'>
                            {portfolioPct.toFixed(1)}% / <span className='text-slate-500'>{targetPerHolding.toFixed(1)}%</span>
                          </p>
                          <div className='relative ml-auto h-1.5 w-[86px] rounded bg-slate-700/80'>
                            <div className={cn('absolute top-0 left-0 h-full rounded', theme.barClass)} style={widthStyle} />
                            <div className='absolute top-[-2px] h-[7px] w-[2px] rounded bg-amber-300' style={markerStyle} />
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Card>

          <Card className='overflow-hidden border-slate-800 bg-slate-900/80 text-slate-100'>
            <CardHeader className='border-b border-slate-800 bg-slate-900 px-4 py-3'>
              <CardTitle className='text-sm tracking-[0.18em] uppercase'>Theme Split</CardTitle>
            </CardHeader>
            <CardContent className='space-y-3 p-4'>
              <div className='flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900 px-3 py-3'>
                <div className='relative size-24 shrink-0 rounded-full border border-slate-800 p-2'>
                  <div className='size-full rounded-full' style={ringStyle} />
                  <div className='absolute inset-3 flex flex-col items-center justify-center rounded-full bg-slate-950 text-center'>
                    <p className='text-lg leading-none font-semibold'>{ringThemes.length}</p>
                    <p className='mt-0.5 text-[0.55rem] leading-none tracking-[0.16em] text-slate-500 uppercase'>
                      Themes
                    </p>
                  </div>
                </div>
                <div className='min-w-0 flex-1 space-y-1'>
                  {ringThemes.map((theme) => (
                    <button
                      key={theme.id}
                      className='flex w-full items-center justify-between rounded px-2 py-1 text-left hover:bg-slate-800/80'
                      data-theme-id={theme.id}
                      onClick={handleThemeButtonClick}
                      type='button'
                    >
                      <span className='inline-flex items-center gap-2 text-xs text-slate-300'>
                        <span className={cn('inline-block size-2 rounded-sm', theme.dotClass)} />
                        {theme.name}
                      </span>
                      <span className={cn('text-xs font-semibold', theme.textClass)}>{theme.actualPct.toFixed(1)}%</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className='overflow-hidden rounded-lg border border-slate-800'>
                {themeMetrics.map((theme) => {
                  const driftDollar = (theme.driftPct / 100) * totalValue
                  const driftDollarLabel = driftDollarSummaryLabel(driftDollar)
                  const driftDollarClass = driftDollarSummaryClass(driftDollar)
                  return (
                    <button
                      key={theme.id}
                      className='block w-full border-b border-slate-800 px-3 py-2.5 text-left last:border-b-0 hover:bg-slate-800/65'
                      data-theme-id={theme.id}
                      onClick={handleThemeButtonClick}
                      type='button'
                    >
                      <div className='mb-1 flex items-center justify-between gap-2'>
                        <span className={cn('text-xs font-semibold', theme.textClass)}>{theme.name}</span>
                        <span className='text-[0.7rem] text-slate-400'>
                          {theme.actualPct.toFixed(1)}% / {theme.targetPct}%
                        </span>
                      </div>
                      <div className='mb-1 h-1.5 rounded bg-slate-700'>
                        <div
                          className={cn('h-full rounded', theme.barClass)}
                          style={widthPercentStyle((theme.actualPct / ALLOCATION_SCALE_MAX) * 100)}
                        />
                      </div>
                      <div className='mb-1 h-1 rounded bg-slate-800'>
                        <div
                          className='h-full rounded bg-amber-300/65'
                          style={widthPercentStyle((theme.targetPct / ALLOCATION_SCALE_MAX) * 100)}
                        />
                      </div>
                      <div className='flex items-center justify-between text-[0.68rem]'>
                        <span className={cn(driftDollarClass)}>
                          {driftDollarLabel}
                        </span>
                        <span className={cn(theme.driftPct >= 0 ? 'text-rose-300' : 'text-sky-300')}>
                          {theme.driftPct >= 0 ? '▲ ' : '▼ '}
                          {Math.abs(theme.driftPct).toFixed(1)}%
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  )
}

type MiniSparklineProps = {
  color: string
  values: readonly number[]
}

function MiniSparkline({ color, values }: MiniSparklineProps) {
  if (values.length < 2) {
    return null
  }

  const width = 90
  const height = 30
  const minimum = Math.min(...values)
  const maximum = Math.max(...values)
  const range = maximum - minimum || 1

  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width
    const y = height - ((value - minimum) / range) * (height - 6) - 3
    return [x, y] as const
  })

  const path = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
  const [lastX, lastY] = points[points.length - 1]

  return (
    <svg aria-hidden='true' className='block' height={height} viewBox={`0 0 ${width} ${height}`} width={width}>
      <polyline fill='none' points={path} stroke={color} strokeLinecap='round' strokeLinejoin='round' strokeWidth='1.5' />
      <circle cx={lastX} cy={lastY} fill={color} r='2.3' />
    </svg>
  )
}

function parseOwnerFilter(value: string | undefined): OwnerFilter | null {
  if (value === 'me' || value === 'wife' || value === 'both') {
    return value
  }
  return null
}

function parseAccountType(value: string | undefined): AccountType | null {
  if (value === 'tax' || value === 'trad' || value === 'roth') {
    return value
  }
  return null
}

function parseThemeId(value: string | undefined): ThemeId | null {
  if (value === 'all' || value === 'broad' || value === 'core-tech' || value === 'software' || value === 'semis' || value === 'dividend' || value === 'cash') {
    return value
  }
  return null
}

function marketValue(holding: HoldingRecord): number {
  return holding.price * holding.shares
}

function gainPercent(holding: HoldingRecord): number {
  if (holding.cost <= 0) {
    return 0
  }
  return ((holding.price - holding.cost) / holding.cost) * 100
}

function buildConicGradient(themes: ThemeMetrics[]): string {
  let degreesCursor = 0
  const segments: string[] = []

  for (const theme of themes) {
    const segmentDegrees = (theme.actualPct / 100) * 360
    const nextDegrees = degreesCursor + segmentDegrees
    segments.push(`${theme.colorHex} ${degreesCursor.toFixed(2)}deg ${nextDegrees.toFixed(2)}deg`)
    degreesCursor = nextDegrees
  }

  if (degreesCursor < 360) {
    segments.push(`#1f2937 ${degreesCursor.toFixed(2)}deg 360deg`)
  }

  return `conic-gradient(${segments.join(', ')})`
}

function gradientStyle(background: string): CSSProperties {
  return { background }
}

function widthPercentStyle(value: number): CSSProperties {
  return { width: `${Math.min(value, 100)}%` }
}

function leftPercentStyle(value: number): CSSProperties {
  return { left: `${Math.min(value, 100)}%` }
}

function toAvatarStyle(colorHex: string): CSSProperties {
  return {
    backgroundColor: `${colorHex}24`,
    color: colorHex,
  }
}

function toChipStyle(colorHex: string): CSSProperties {
  return {
    backgroundColor: `${colorHex}20`,
    color: colorHex,
  }
}

function formatSignedCurrency(value: number): string {
  const absolute = CURRENCY_FORMATTER.format(Math.abs(value))
  if (value > 0) {
    return `+${absolute}`
  }
  if (value < 0) {
    return `-${absolute}`
  }
  return absolute
}

function formatSignedPercent(value: number): string {
  const absolute = Math.abs(value).toFixed(2)
  if (value > 0) {
    return `+${absolute}%`
  }
  if (value < 0) {
    return `-${absolute}%`
  }
  return `${absolute}%`
}

function driftDollarSummaryClass(driftDollar: number): string {
  if (Math.abs(driftDollar) <= 25) {
    return 'text-slate-500'
  }
  if (driftDollar >= 0) {
    return 'text-rose-300'
  }
  return 'text-sky-300'
}

function driftDollarSummaryLabel(driftDollar: number): string {
  if (Math.abs(driftDollar) <= 25) {
    return 'On target'
  }
  return formatSignedCurrency(driftDollar)
}
