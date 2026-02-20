import { EMPTY_IMPORT_STATE, type HoldingsImportState } from './model'

const STORAGE_KEY = 'c3:phase0:csv-import-state'

export function loadImportState(): HoldingsImportState {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return EMPTY_IMPORT_STATE
  }

  try {
    const parsed = JSON.parse(raw) as HoldingsImportState
    if (!parsed.bundles || typeof parsed.bundles !== 'object') {
      return EMPTY_IMPORT_STATE
    }
    return parsed
  } catch {
    return EMPTY_IMPORT_STATE
  }
}

export function saveImportState(state: HoldingsImportState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}
