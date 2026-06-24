import type { AlertItem } from '../types/domain'

export const partnerAlertFilters = ['처리 필요', '전체', '읽음'] as const
export type PartnerAlertFilter = (typeof partnerAlertFilters)[number]

export function countPendingOpportunityAlerts(alerts: AlertItem[]) {
  return alerts.filter(isPendingOpportunityAlert).length
}

export function filterPartnerAlerts(alerts: AlertItem[], activeFilter: PartnerAlertFilter) {
  if (activeFilter === '처리 필요') return alerts.filter(isPendingOpportunityAlert)
  if (activeFilter === '읽음') return alerts.filter((alert) => alert.read)
  return alerts
}

export function sortPartnerAlerts(alerts: AlertItem[]) {
  return [...alerts].sort((left, right) => {
    const leftPending = isPendingOpportunityAlert(left) ? 1 : 0
    const rightPending = isPendingOpportunityAlert(right) ? 1 : 0
    if (leftPending !== rightPending) return rightPending - leftPending

    const leftAction = left.action ? 1 : 0
    const rightAction = right.action ? 1 : 0
    if (leftAction !== rightAction) return rightAction - leftAction

    return 0
  })
}

function isPendingOpportunityAlert(alert: AlertItem) {
  return !alert.read && alert.action?.type === 'opportunity'
}

