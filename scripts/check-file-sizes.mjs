import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

const ROOT = process.cwd()
const REVIEW_THRESHOLD = 350
const HARD_LIMIT = 450

const INCLUDED_ROOTS = [
  'src/hooks',
  'src/components',
  'src',
]

const EXCLUDED_SUBSTRINGS = [
  `${path.sep}node_modules${path.sep}`,
  `${path.sep}dist${path.sep}`,
  `${path.sep}src${path.sep}components${path.sep}design${path.sep}`,
]

const INCLUDED_FILE_NAMES = new Set([
  'holdings.tsx',
  'tagging.tsx',
  'App.tsx',
  'router.tsx',
])

const INCLUDED_SUFFIXES = ['.ts', '.tsx']
const TEST_FILE_MARKERS = ['.test.', '.spec.']

async function main() {
  const candidates = await collectCandidateFiles()
  const reviewFindings = []
  const hardFailures = []

  for (const filePath of candidates) {
    const source = await readFile(filePath, 'utf8')
    const lineCount = source.split('\n').length
    if (lineCount > HARD_LIMIT) {
      hardFailures.push({ filePath, lineCount })
      continue
    }
    if (lineCount > REVIEW_THRESHOLD) {
      reviewFindings.push({ filePath, lineCount })
    }
  }

  if (reviewFindings.length > 0) {
    console.log('Review-threshold files (>350 lines, allowed but should stay intentional):')
    for (const finding of reviewFindings) {
      console.log(`  ${finding.lineCount.toString().padStart(4)} ${toRelative(finding.filePath)}`)
    }
  }

  if (hardFailures.length > 0) {
    console.error('Production route/component/hook files exceed the 450-line hard limit:')
    for (const failure of hardFailures) {
      console.error(`  ${failure.lineCount.toString().padStart(4)} ${toRelative(failure.filePath)}`)
    }
    process.exitCode = 1
    return
  }

  console.log('Frontend file-size guardrails passed.')
}

async function collectCandidateFiles() {
  const files = []
  for (const relativeRoot of INCLUDED_ROOTS) {
    const absoluteRoot = path.join(ROOT, relativeRoot)
    for await (const filePath of walk(absoluteRoot)) {
      if (!shouldCheck(filePath)) {
        continue
      }
      files.push(filePath)
    }
  }

  return [...new Set(files)].sort()
}

async function* walk(currentPath) {
  const entries = await readdir(currentPath, { withFileTypes: true })
  for (const entry of entries) {
    const entryPath = path.join(currentPath, entry.name)
    if (entry.isDirectory()) {
      yield* walk(entryPath)
      continue
    }
    yield entryPath
  }
}

function shouldCheck(filePath) {
  if (!INCLUDED_SUFFIXES.some((suffix) => filePath.endsWith(suffix))) {
    return false
  }
  if (EXCLUDED_SUBSTRINGS.some((segment) => filePath.includes(segment))) {
    return false
  }
  if (TEST_FILE_MARKERS.some((marker) => filePath.includes(marker))) {
    return false
  }

  const relativePath = toRelative(filePath)
  const baseName = path.basename(filePath)
  if (relativePath.startsWith(`src/hooks${path.sep}`)) {
    return true
  }
  if (relativePath.startsWith(`src/components${path.sep}`)) {
    return true
  }
  return INCLUDED_FILE_NAMES.has(baseName)
}

function toRelative(filePath) {
  return path.relative(ROOT, filePath)
}

await main()
