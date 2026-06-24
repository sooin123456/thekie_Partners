import type { AdminBoardInboxItem, AdminBoardInboxStatus } from '../server/productionWorkflow'

export type AdminBoardInboxStatusFilter = '전체' | AdminBoardInboxStatus
export type AdminBoardInboxDueFilter = '전체' | '회신지연' | '오늘회신' | '회신미정'
export type AdminBoardInboxSortMode = '대응필요순' | '등록 최신순' | '마감 임박순'

export type AdminBoardInboxWorkSignal = {
  label: string
  tone: 'danger' | 'warning' | 'info' | 'muted'
}

export function filterAdminBoardInboxItems(
  items: AdminBoardInboxItem[],
  statusFilter: AdminBoardInboxStatusFilter,
  query: string,
  dueFilter: AdminBoardInboxDueFilter = '전체',
  workDate = todayDateString(),
) {
  const normalizedQuery = query.trim().toLowerCase()
  return items.filter((item) => {
    const matchesStatus = statusFilter === '전체' || item.status === statusFilter
    if (!matchesStatus) return false
    if (!matchesDueFilter(item, dueFilter, workDate)) return false
    if (!normalizedQuery) return true
    return [
      item.title,
      item.body,
      item.opportunityTitle,
      item.partnerName,
      item.partnerType,
      item.requestType,
      item.bidStatus,
      item.requestedDueDate,
      item.expectedCloseDate,
      item.localGovernment,
      item.ownerDepartment,
      item.priority,
    ].filter(Boolean).join(' ').toLowerCase().includes(normalizedQuery)
  })
}

export function countAdminBoardInboxDueStates(items: AdminBoardInboxItem[], workDate = todayDateString()) {
  return {
    overdue: items.filter((item) => matchesDueFilter(item, '회신지연', workDate)).length,
    today: items.filter((item) => matchesDueFilter(item, '오늘회신', workDate)).length,
    unset: items.filter((item) => matchesDueFilter(item, '회신미정', workDate)).length,
  }
}

export function countAdminBoardInboxOpenWork(items: AdminBoardInboxItem[]) {
  return items.filter((item) => item.status !== '확인완료').length
}

export function filterAdminBoardInboxEscalations(items: AdminBoardInboxItem[], workDate = todayDateString()) {
  return items.filter((item) => {
    if (item.status === '확인완료') return false
    const overdue = matchesDueFilter(item, '회신지연', workDate)
    const dueToday = matchesDueFilter(item, '오늘회신', workDate)
    const highImpactUnanswered = item.status === '미답변' && (item.dealAmountKrw >= 300_000_000 || item.winProbability >= 60)
    return overdue || dueToday || highImpactUnanswered
  })
}

export function sortAdminBoardInboxItems(items: AdminBoardInboxItem[], sortMode: AdminBoardInboxSortMode) {
  const nextItems = [...items]
  if (sortMode === '등록 최신순') {
    return nextItems.sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
  }
  if (sortMode === '마감 임박순') {
    return nextItems.sort((left, right) => safeDateValue(workDueDate(left)) - safeDateValue(workDueDate(right)))
  }
  return nextItems.sort(compareAdminBoardInboxWorkPriority)
}

export function buildAdminBoardInboxWorkSignals(item: AdminBoardInboxItem, workDate = todayDateString()): AdminBoardInboxWorkSignal[] {
  const signals: AdminBoardInboxWorkSignal[] = []

  if (item.status === '미답변') signals.push({ label: '답변 필요', tone: 'warning' })
  if (item.status === '확인대기') signals.push({ label: '파트너 확인 대기', tone: 'info' })
  if (item.status === '보류') signals.push({ label: '보류', tone: 'muted' })
  if (matchesDueFilter(item, '회신지연', workDate)) signals.unshift({ label: '회신 지연', tone: 'danger' })
  else if (matchesDueFilter(item, '오늘회신', workDate)) signals.unshift({ label: '오늘 회신', tone: 'warning' })
  else if (matchesDueFilter(item, '회신미정', workDate)) signals.push({ label: '회신일 미정', tone: 'muted' })

  if (item.priority === '높음') signals.push({ label: '높은 우선순위', tone: 'danger' })
  if (item.bidStatus === '입찰 전') signals.push({ label: '입찰 전', tone: 'info' })
  if (businessImpactScore(item) >= 80) signals.push({ label: '수주 영향 높음', tone: 'danger' })
  if (item.dealAmountKrw > 0 || item.winProbability > 0) signals.push({ label: `${formatKrwShort(item.dealAmountKrw)} · ${item.winProbability}%`, tone: 'info' })
  if (item.responseCount > 0 && !item.acknowledged) signals.push({ label: `답변 ${item.responseCount}건`, tone: 'info' })
  if (item.acknowledged) signals.push({ label: '확인 완료', tone: 'muted' })

  return signals
}

function compareAdminBoardInboxWorkPriority(left: AdminBoardInboxItem, right: AdminBoardInboxItem) {
  const statusWeight: Record<AdminBoardInboxStatus, number> = {
    미답변: 0,
    확인대기: 1,
    보류: 2,
    확인완료: 3,
  }
  const priorityWeight: Record<AdminBoardInboxItem['priority'], number> = {
    높음: 0,
    보통: 1,
    낮음: 2,
  }
  const statusDiff = statusWeight[left.status] - statusWeight[right.status]
  if (statusDiff !== 0) return statusDiff
  const priorityDiff = priorityWeight[left.priority] - priorityWeight[right.priority]
  if (priorityDiff !== 0) return priorityDiff
  const impactDiff = businessImpactScore(right) - businessImpactScore(left)
  if (impactDiff !== 0) return impactDiff
  return safeDateValue(workDueDate(left)) - safeDateValue(workDueDate(right))
}

function businessImpactScore(item: AdminBoardInboxItem) {
  const amountScore = Math.min(item.dealAmountKrw / 10_000_000, 50)
  const probabilityScore = Math.min(Math.max(item.winProbability, 0), 100) * 0.5
  const bidTimingBonus = item.bidStatus === '입찰 전' ? 10 : 0
  return amountScore + probabilityScore + bidTimingBonus
}

function workDueDate(item: AdminBoardInboxItem) {
  return item.requestedDueDate || item.expectedCloseDate
}

function matchesDueFilter(item: AdminBoardInboxItem, dueFilter: AdminBoardInboxDueFilter, workDate: string) {
  if (dueFilter === '전체') return true
  if (dueFilter === '회신미정') return !item.requestedDueDate
  if (!item.requestedDueDate) return false
  const due = safeDateValue(item.requestedDueDate)
  const today = safeDateValue(workDate)
  if (dueFilter === '회신지연') return due < today
  return due === today
}

function safeDateValue(value: string) {
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER
}

function formatKrwShort(value: number) {
  if (value >= 100_000_000) {
    const eok = value / 100_000_000
    return `${Number.isInteger(eok) ? eok.toFixed(0) : eok.toFixed(1)}억`
  }
  if (value >= 10_000) return `${Math.round(value / 10_000).toLocaleString('ko-KR')}만`
  return `${value.toLocaleString('ko-KR')}원`
}

function todayDateString() {
  return new Date().toISOString().slice(0, 10)
}
