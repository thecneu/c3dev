import { type MouseEvent, useCallback, useMemo, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type LayoutId =
  | 'layout-01'
  | 'layout-02'
  | 'layout-03'
  | 'layout-04'
  | 'layout-05'
  | 'layout-06'
  | 'layout-07'
  | 'layout-08'
  | 'layout-09'
  | 'layout-10'

interface LayoutOption {
  id: LayoutId
  label: string
  description: string
}

interface HoldingRow {
  ticker: string
  owner: string
  accountType: string
  sector: string
  amount: number
  totalDollar: number
  change1w: number
  driftPercent: number
}

const LAYOUT_OPTIONS: LayoutOption[] = [
  { id: 'layout-01', label: 'Desk Prime', description: 'Single giant command table.' },
  { id: 'layout-02', label: 'Owner Split', description: 'Two full owner tables stacked.' },
  { id: 'layout-03', label: 'Account Stack', description: 'Three account tables in one viewport.' },
  { id: 'layout-04', label: 'Drift Radar', description: 'Allocation drift first, actions second.' },
  { id: 'layout-05', label: 'Cash Lens', description: 'Cash and runway anchored above rows.' },
  { id: 'layout-06', label: 'Sector Board', description: 'Grouped by sector with table sections.' },
  { id: 'layout-07', label: 'DCA Queue', description: 'Ranked buy queue with conviction columns.' },
  { id: 'layout-08', label: 'Compact Dense', description: 'High-density trading-screen style.' },
  { id: 'layout-09', label: 'Weekly Ops', description: 'Plan + execution table in one page.' },
  { id: 'layout-10', label: 'Audit View', description: 'Validation-heavy reconciliation table.' },
]

const SAMPLE_ROWS: HoldingRow[] = [
  {
    ticker: 'VOO',
    owner: 'Me',
    accountType: 'Tax',
    sector: 'Broad',
    amount: 34.12,
    totalDollar: 18340,
    change1w: 1.2,
    driftPercent: -0.8,
  },
  {
    ticker: 'VTI',
    owner: 'Wife',
    accountType: 'Roth',
    sector: 'Broad',
    amount: 58.0,
    totalDollar: 15310,
    change1w: 0.9,
    driftPercent: -1.4,
  },
  {
    ticker: 'MSFT',
    owner: 'Me',
    accountType: 'Trad',
    sector: 'Tech',
    amount: 18.4,
    totalDollar: 8920,
    change1w: 3.8,
    driftPercent: 2.1,
  },
  {
    ticker: 'QQQ',
    owner: 'Wife',
    accountType: 'Tax',
    sector: 'Tech',
    amount: 23.7,
    totalDollar: 11420,
    change1w: 2.7,
    driftPercent: 1.9,
  },
  {
    ticker: 'CASH',
    owner: 'Me',
    accountType: 'Tax',
    sector: 'Cash',
    amount: 0,
    totalDollar: 4200,
    change1w: 0,
    driftPercent: 0,
  },
  {
    ticker: 'XLK',
    owner: 'Wife',
    accountType: 'Trad',
    sector: 'Tech',
    amount: 11.1,
    totalDollar: 2460,
    change1w: 2.2,
    driftPercent: 1.1,
  },
  {
    ticker: 'SCHD',
    owner: 'Me',
    accountType: 'Roth',
    sector: 'Dividend',
    amount: 29.6,
    totalDollar: 3830,
    change1w: -0.4,
    driftPercent: -0.6,
  },
]

const TOTAL_PORTFOLIO_DOLLAR = SAMPLE_ROWS.reduce((sum, row) => sum + row.totalDollar, 0)
const ME_ROWS = SAMPLE_ROWS.filter((row) => row.owner === 'Me')
const WIFE_ROWS = SAMPLE_ROWS.filter((row) => row.owner === 'Wife')
const TAX_ROWS = SAMPLE_ROWS.filter((row) => row.accountType === 'Tax')
const TRAD_ROWS = SAMPLE_ROWS.filter((row) => row.accountType === 'Trad')
const ROTH_ROWS = SAMPLE_ROWS.filter((row) => row.accountType === 'Roth')
const CASH_ROWS = SAMPLE_ROWS.filter((row) => row.ticker === 'CASH')
const NON_CASH_ROWS = SAMPLE_ROWS.filter((row) => row.ticker !== 'CASH')
const BROAD_ROWS = SAMPLE_ROWS.filter((row) => row.sector === 'Broad')
const TECH_ROWS = SAMPLE_ROWS.filter((row) => row.sector === 'Tech')
const OTHER_ROWS = SAMPLE_ROWS.filter((row) => row.sector !== 'Broad' && row.sector !== 'Tech')

export function DesignShowcase() {
  const [activeLayoutId, setActiveLayoutId] = useState<LayoutId>('layout-01')

  const activeLayout = useMemo(() => {
    return LAYOUT_OPTIONS.find((layout) => layout.id === activeLayoutId) ?? LAYOUT_OPTIONS[0]
  }, [activeLayoutId])

  const handleLayoutClick = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    const layoutId = event.currentTarget.dataset.layoutId as LayoutId | undefined
    if (!layoutId) {
      return
    }
    setActiveLayoutId(layoutId)
  }, [])

  return (
    <div className='space-y-4'>
      <Card>
        <CardHeader>
          <CardTitle>Full-Page Table Layouts</CardTitle>
          <CardDescription>
            Choose one of ten table-first directions. Each option is a full-page style composition.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-3'>
          <div className='grid gap-2 sm:grid-cols-2 lg:grid-cols-5'>
            {LAYOUT_OPTIONS.map((layout) => (
              <Button
                key={layout.id}
                className='justify-start'
                data-layout-id={layout.id}
                onClick={handleLayoutClick}
                size='sm'
                variant={layout.id === activeLayoutId ? 'default' : 'outline'}
              >
                {layout.label}
              </Button>
            ))}
          </div>
          <p className='text-sm text-muted-foreground'>{activeLayout.description}</p>
        </CardContent>
      </Card>

      <section className='min-h-[72vh]'>
        {renderLayout(activeLayoutId)}
      </section>
    </div>
  )
}

function renderLayout(layoutId: LayoutId) {
  switch (layoutId) {
    case 'layout-01':
      return <DeskPrimeLayout />
    case 'layout-02':
      return <OwnerSplitLayout />
    case 'layout-03':
      return <AccountStackLayout />
    case 'layout-04':
      return <DriftRadarLayout />
    case 'layout-05':
      return <CashLensLayout />
    case 'layout-06':
      return <SectorBoardLayout />
    case 'layout-07':
      return <DcaQueueLayout />
    case 'layout-08':
      return <CompactDenseLayout />
    case 'layout-09':
      return <WeeklyOpsLayout />
    case 'layout-10':
      return <AuditViewLayout />
  }
}

function DeskPrimeLayout() {
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>Desk Prime</CardTitle>
        <CardDescription>One wide table for all decisions.</CardDescription>
      </CardHeader>
      <CardContent className='h-[60vh]'>
        <HoldingsTable rows={SAMPLE_ROWS} />
      </CardContent>
    </Card>
  )
}

function OwnerSplitLayout() {
  return (
    <div className='grid h-full gap-4 lg:grid-cols-2'>
      <Card className='h-full'>
        <CardHeader>
          <CardTitle>Me</CardTitle>
        </CardHeader>
        <CardContent className='h-[56vh]'>
          <HoldingsTable rows={ME_ROWS} />
        </CardContent>
      </Card>
      <Card className='h-full'>
        <CardHeader>
          <CardTitle>Wife</CardTitle>
        </CardHeader>
        <CardContent className='h-[56vh]'>
          <HoldingsTable rows={WIFE_ROWS} />
        </CardContent>
      </Card>
    </div>
  )
}

function AccountStackLayout() {
  return (
    <div className='grid h-full gap-4 lg:grid-cols-3'>
      <CompactTableCard rows={TAX_ROWS} title='Tax' />
      <CompactTableCard rows={TRAD_ROWS} title='Trad' />
      <CompactTableCard rows={ROTH_ROWS} title='Roth' />
    </div>
  )
}

function DriftRadarLayout() {
  const driftSorted = [...SAMPLE_ROWS].sort((left, right) => right.driftPercent - left.driftPercent)

  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>Drift Radar</CardTitle>
        <CardDescription>Largest positive drift at top, underweight at bottom.</CardDescription>
      </CardHeader>
      <CardContent className='h-[60vh] space-y-3'>
        <div className='grid gap-2 sm:grid-cols-3'>
          <Badge>Overweight</Badge>
          <Badge variant='secondary'>Neutral</Badge>
          <Badge variant='outline'>Underweight</Badge>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ticker</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead className='text-right'>Drift %</TableHead>
              <TableHead className='text-right'>Suggested $</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {driftSorted.map((row) => (
              <TableRow key={rowKey(row)}>
                <TableCell>{row.ticker}</TableCell>
                <TableCell>{row.owner}</TableCell>
                <TableCell className='text-right'>{formatSignedPercent(row.driftPercent)}</TableCell>
                <TableCell className='text-right'>
                  {row.driftPercent < 0 ? formatMoney(Math.abs(row.driftPercent) * 120) : '-'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function CashLensLayout() {
  const cashTotal = CASH_ROWS.reduce((sum, row) => sum + row.totalDollar, 0)
  const cashPercent = TOTAL_PORTFOLIO_DOLLAR > 0 ? (cashTotal / TOTAL_PORTFOLIO_DOLLAR) * 100 : 0

  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>Cash Lens</CardTitle>
        <CardDescription>Cash state above the main holdings table.</CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        <div className='space-y-2 rounded-lg border border-border p-3'>
          <div className='flex items-center justify-between text-sm'>
            <span>Cash Total</span>
            <span className='font-semibold'>{formatMoney(cashTotal)}</span>
          </div>
          <Progress value={cashPercent} />
          <p className='text-xs text-muted-foreground'>Cash share of portfolio: {cashPercent.toFixed(2)}%</p>
        </div>
        <div className='h-[46vh]'>
          <HoldingsTable rows={NON_CASH_ROWS} />
        </div>
      </CardContent>
    </Card>
  )
}

function SectorBoardLayout() {
  return (
    <div className='grid h-full gap-4 lg:grid-cols-3'>
      <CompactTableCard rows={BROAD_ROWS} title='Broad' />
      <CompactTableCard rows={TECH_ROWS} title='Tech' />
      <CompactTableCard rows={OTHER_ROWS} title='Other' />
    </div>
  )
}

function DcaQueueLayout() {
  const rankedRows = [...SAMPLE_ROWS]
    .filter((row) => row.ticker !== 'CASH')
    .sort((left, right) => right.driftPercent - left.driftPercent)

  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>DCA Queue</CardTitle>
        <CardDescription>Queue table with amount, rank, and conviction.</CardDescription>
      </CardHeader>
      <CardContent className='h-[60vh]'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rank</TableHead>
              <TableHead>Ticker</TableHead>
              <TableHead className='text-right'>Total $</TableHead>
              <TableHead className='text-right'>Drift %</TableHead>
              <TableHead>Conviction</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rankedRows.map((row, index) => (
              <TableRow key={rowKey(row)}>
                <TableCell>{index + 1}</TableCell>
                <TableCell>{row.ticker}</TableCell>
                <TableCell className='text-right'>{formatMoney(row.totalDollar)}</TableCell>
                <TableCell className='text-right'>{formatSignedPercent(row.driftPercent)}</TableCell>
                <TableCell>
                  <Progress value={Math.min(100, Math.max(10, row.totalDollar / 180))} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function CompactDenseLayout() {
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>Compact Dense</CardTitle>
        <CardDescription>Max density with narrow rows and right-aligned metrics.</CardDescription>
      </CardHeader>
      <CardContent className='h-[60vh]'>
        <Table className='text-xs'>
          <TableHeader>
            <TableRow>
              <TableHead className='h-8 py-1'>Ticker</TableHead>
              <TableHead className='h-8 py-1'>Owner</TableHead>
              <TableHead className='h-8 py-1 text-right'>Amt</TableHead>
              <TableHead className='h-8 py-1 text-right'>$</TableHead>
              <TableHead className='h-8 py-1 text-right'>1W</TableHead>
              <TableHead className='h-8 py-1 text-right'>Alloc %</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SAMPLE_ROWS.map((row) => (
              <TableRow key={rowKey(row)}>
                <TableCell className='py-1'>{row.ticker}</TableCell>
                <TableCell className='py-1'>{row.owner}</TableCell>
                <TableCell className='py-1 text-right'>{formatAmount(row.amount)}</TableCell>
                <TableCell className='py-1 text-right'>{formatMoney(row.totalDollar)}</TableCell>
                <TableCell className='py-1 text-right'>{formatSignedPercent(row.change1w)}</TableCell>
                <TableCell className='py-1 text-right'>{formatPercent(row.totalDollar / TOTAL_PORTFOLIO_DOLLAR)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function WeeklyOpsLayout() {
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>Weekly Ops</CardTitle>
        <CardDescription>Planner and execution table in one layout.</CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        <div className='grid gap-2 md:grid-cols-3'>
          <Input defaultValue='Monday: Core ETF refill' />
          <Input defaultValue='Wednesday: Growth top-up' />
          <Input defaultValue='Friday: Drift review' />
        </div>
        <Separator />
        <div className='h-[46vh]'>
          <HoldingsTable rows={SAMPLE_ROWS} />
        </div>
      </CardContent>
    </Card>
  )
}

function AuditViewLayout() {
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>Audit View</CardTitle>
        <CardDescription>Verification-first table with status columns.</CardDescription>
      </CardHeader>
      <CardContent className='h-[60vh]'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ticker</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className='text-right'>Amount</TableHead>
              <TableHead className='text-right'>Total $</TableHead>
              <TableHead>Row Check</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SAMPLE_ROWS.map((row) => (
              <TableRow key={rowKey(row)}>
                <TableCell>{row.ticker}</TableCell>
                <TableCell>{row.owner}</TableCell>
                <TableCell>{row.accountType}</TableCell>
                <TableCell className='text-right'>{formatAmount(row.amount)}</TableCell>
                <TableCell className='text-right'>{formatMoney(row.totalDollar)}</TableCell>
                <TableCell>
                  <Badge variant={row.totalDollar > 0 ? 'secondary' : 'outline'}>
                    {row.totalDollar > 0 ? 'Valid' : 'Missing'}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function CompactTableCard({ rows, title }: { rows: HoldingRow[]; title: string }) {
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className='h-[56vh]'>
        <HoldingsTable rows={rows} />
      </CardContent>
    </Card>
  )
}

function HoldingsTable({ rows }: { rows: HoldingRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Ticker</TableHead>
          <TableHead>Owner</TableHead>
          <TableHead>Type</TableHead>
          <TableHead className='text-right'>Amount</TableHead>
          <TableHead className='text-right'>Total $</TableHead>
          <TableHead className='text-right'>Portfolio %</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={rowKey(row)}>
            <TableCell>{row.ticker}</TableCell>
            <TableCell>{row.owner}</TableCell>
            <TableCell>{row.accountType}</TableCell>
            <TableCell className='text-right'>{formatAmount(row.amount)}</TableCell>
            <TableCell className='text-right'>{formatMoney(row.totalDollar)}</TableCell>
            <TableCell className='text-right'>{formatPercent(row.totalDollar / TOTAL_PORTFOLIO_DOLLAR)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function rowKey(row: HoldingRow): string {
  return `${row.owner}:${row.accountType}:${row.ticker}`
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value)
}

function formatAmount(value: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 }).format(value)
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`
}

function formatSignedPercent(value: number): string {
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(2)}%`
}
