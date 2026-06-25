import type { PartnerView } from '../types/domain'

export type PartnerTabItem = {
  id: Extract<PartnerView, 'home' | 'opportunities' | 'board' | 'materials' | 'my'>
  label: string
}

const partnerTabItems: PartnerTabItem[] = [
  { id: 'home', label: '홈' },
  { id: 'opportunities', label: '영업건' },
  { id: 'board', label: '게시판' },
  { id: 'materials', label: '자료실' },
  { id: 'my', label: '마이' },
]

const focusedWritingViews: PartnerView[] = [
  'boardWrite',
  'customerRegistration',
  'quoteRequest',
  'memoAction',
  'supportAction',
  'progressAction',
]

export function normalizePartnerView(view: PartnerView): PartnerView {
  if (view === 'memo') return 'board'
  return view
}

export function getPartnerTabItems(): PartnerTabItem[] {
  return partnerTabItems
}

export function shouldHidePartnerTabs(view: PartnerView): boolean {
  return focusedWritingViews.includes(view)
}

export function getPartnerActiveTab(view: PartnerView): PartnerTabItem['id'] {
  const normalizedView = normalizePartnerView(view)
  if (['opportunityDetail', ...focusedWritingViews].includes(normalizedView)) return 'opportunities'
  if (normalizedView === 'board') return 'board'
  if (normalizedView === 'materials' || normalizedView === 'my' || normalizedView === 'home' || normalizedView === 'opportunities') return normalizedView
  return 'home'
}
