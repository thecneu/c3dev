import { type ImportedHoldingRow, type OwnerId } from './model'

interface ParsedCsvTable {
  header: string[]
  rows: string[][]
}

interface ImportCsvParams {
  owner: OwnerId
  fileName: string
  csvText: string
}

interface ImportCsvResult {
  rows: ImportedHoldingRow[]
  rowWarnings: string[]
}

const REQUIRED_COLUMNS = ['ticker', 't#', 'i#', 'r#'] as const
const EXCHANGE_PREFIX_PATTERN = /^[A-Z][A-Z0-9._-]*:/

export function importHoldingsCsv({
  owner,
  fileName,
  csvText,
}: ImportCsvParams): ImportCsvResult {
  const parsed = parseCsv(csvText)
  const columnIndex = buildColumnIndex(parsed.header)
  validateRequiredColumns(columnIndex)

  const rowsByTicker = new Map<string, ImportedHoldingRow>()
  const firstRowByTicker = new Map<string, number>()
  const rowWarnings: string[] = []

  for (const [index, row] of parsed.rows.entries()) {
    const rowNumber = index + 2
    const tickerRaw = readCell(row, columnIndex.ticker).trim()
    if (!tickerRaw) {
      continue
    }

    const ticker = normalizeTickerSymbol(tickerRaw)
    if (!ticker) {
      rowWarnings.push(`Row ${rowNumber}: skipped because ticker was empty after normalization.`)
      continue
    }

    const taxShares = parseNumber(readCell(row, columnIndex['t#']))
    const tradShares = parseNumber(readCell(row, columnIndex['i#']))
    const rothShares = parseNumber(readCell(row, columnIndex['r#']))
    const taxCash = parseNumber(readCell(row, columnIndex['t$']))
    const tradCash = parseNumber(readCell(row, columnIndex['i$']))
    const rothCash = parseNumber(readCell(row, columnIndex['r$']))

    const hasAnyValue =
      taxShares !== null ||
      tradShares !== null ||
      rothShares !== null ||
      taxCash !== null ||
      tradCash !== null ||
      rothCash !== null

    if (!hasAnyValue) {
      rowWarnings.push(`Row ${rowNumber}: skipped because no numeric holdings were found.`)
      continue
    }

    const parsedRow: ImportedHoldingRow = {
      owner,
      ticker,
      taxShares,
      tradShares,
      rothShares,
      taxCash,
      tradCash,
      rothCash,
      sourceFileName: fileName,
    }

    const existingRowNumber = firstRowByTicker.get(ticker)
    if (existingRowNumber !== undefined) {
      rowWarnings.push(
        `Row ${rowNumber}: duplicate ticker "${ticker}" found (previous row ${existingRowNumber}). Using latest row to avoid double-counting.`,
      )
    } else {
      firstRowByTicker.set(ticker, rowNumber)
    }

    rowsByTicker.set(ticker, parsedRow)
  }

  return { rows: [...rowsByTicker.values()], rowWarnings }
}

function parseCsv(csvText: string): ParsedCsvTable {
  const lines = csvText
    .replaceAll('\r\n', '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0)

  if (lines.length === 0) {
    throw new Error('CSV file is empty.')
  }

  const [headerLine, ...dataLines] = lines
  const header = parseCsvLine(headerLine).map(normalizeHeader)
  const rows = dataLines.map(parseCsvLine)

  return { header, rows }
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    const next = line[i + 1]

    if (char === '"' && inQuotes && next === '"') {
      current += '"'
      i += 1
      continue
    }

    if (char === '"') {
      inQuotes = !inQuotes
      continue
    }

    if (char === ',' && !inQuotes) {
      cells.push(current.trim())
      current = ''
      continue
    }

    current += char
  }

  cells.push(current.trim())
  return cells
}

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase()
}

function buildColumnIndex(header: string[]): Record<string, number> {
  const map: Record<string, number> = {}
  for (const [index, column] of header.entries()) {
    map[column] = index
  }
  return map
}

function validateRequiredColumns(columnIndex: Record<string, number>): void {
  const missing = REQUIRED_COLUMNS.filter((column) => columnIndex[column] === undefined)
  if (missing.length > 0) {
    throw new Error(`CSV is missing required columns: ${missing.join(', ')}`)
  }
}

function readCell(row: string[], index: number | undefined): string {
  if (index === undefined) {
    return ''
  }
  return row[index] ?? ''
}

function parseNumber(raw: string): number | null {
  const cleaned = raw.replaceAll(',', '').replaceAll('$', '').trim()
  if (!cleaned) {
    return null
  }

  const parsed = Number(cleaned)
  if (Number.isNaN(parsed)) {
    return null
  }
  return parsed
}

function normalizeTickerSymbol(raw: string): string {
  let ticker = raw.trim().toUpperCase()
  while (ticker.length > 0) {
    const prefixMatch = EXCHANGE_PREFIX_PATTERN.exec(ticker)
    if (!prefixMatch) {
      break
    }
    ticker = ticker.slice(prefixMatch[0].length).trim()
  }
  return ticker
}
