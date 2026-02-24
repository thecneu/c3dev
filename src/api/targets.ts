import { type AccountType, type OwnerId } from '@/lib/model'

import { fetchJson } from './client'
import { parsePortfolioSliceTarget, parsePortfolioTargetsData } from './parsers'
import { type PortfolioSliceTarget, type PortfolioTargetsData, type UpsertPortfolioTargetPayload } from './types'

export async function fetchPortfolioTargets(): Promise<PortfolioTargetsData> {
  return parsePortfolioTargetsData(await fetchJson('/api/portfolio-targets'))
}

export async function upsertPortfolioTarget(
  owner: OwnerId,
  accountType: AccountType,
  payload: UpsertPortfolioTargetPayload,
): Promise<PortfolioSliceTarget> {
  return parsePortfolioSliceTarget(
    await fetchJson(`/api/portfolio-targets/${owner}/${accountType}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  )
}
