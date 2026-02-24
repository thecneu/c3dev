import { fetchJson } from './client'
import { parseImportPreviewResponse, parsePortfolioViewData } from './parsers'
import { type ImportOwnerPayload, type ImportPreviewResponse, type PortfolioViewData } from './types'

export async function previewOwnerImport(
  payload: ImportOwnerPayload,
): Promise<ImportPreviewResponse> {
  const raw = await fetchJson('/api/import-owner/preview', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return parseImportPreviewResponse(raw)
}

export async function importOwnerRows(payload: ImportOwnerPayload): Promise<PortfolioViewData> {
  const raw = await fetchJson('/api/import-owner', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return parsePortfolioViewData(raw)
}
