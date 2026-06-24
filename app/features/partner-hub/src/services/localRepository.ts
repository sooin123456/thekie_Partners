import type { AlertItem, Memo } from '../types/domain'

const STORAGE_KEY = 'thekie-partner-state'

export type PartnerWorkflowState = {
  memos: Memo[]
  alerts: AlertItem[]
}

export function loadState(storage: Storage | undefined, seed: PartnerWorkflowState): PartnerWorkflowState {
  if (!storage) return seed

  try {
    const rawState = storage.getItem(STORAGE_KEY)
    if (!rawState) return seed
    const parsed = JSON.parse(rawState) as PartnerWorkflowState
    if (!Array.isArray(parsed.memos) || !Array.isArray(parsed.alerts)) return seed
    return parsed
  } catch {
    return seed
  }
}

export function saveState(storage: Storage | undefined, state: PartnerWorkflowState) {
  if (!storage) return
  storage.setItem(STORAGE_KEY, JSON.stringify(state))
}
