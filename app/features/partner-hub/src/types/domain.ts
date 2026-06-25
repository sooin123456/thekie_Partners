export type PartnerView = 'home' | 'opportunities' | 'opportunityDetail' | 'memoAction' | 'supportAction' | 'progressAction' | 'customerRegistration' | 'quoteRequest' | 'board' | 'boardWrite' | 'memo' | 'zeb' | 'materials' | 'alerts' | 'my'
export type AdminView = 'dashboard' | 'sharedMemo' | 'adminZeb' | 'opportunity' | 'partners' | 'content' | 'settings'
export type AppMode = 'login' | 'partner' | 'adminLogin' | 'admin'
export type MemoStatus = '내 메모' | '접수됨' | '검토중' | '추가정보 요청' | '제안 준비' | '완료' | '보류'
export type PartnerType = '전략적 파트너' | '영업 파트너' | '우수 파트너'

export type Comment = {
  author: string
  role: 'partner' | 'admin'
  time: string
  body: string
}

export type MemoVersionEvent = 'created' | 'edited' | 'shared' | 'status_changed' | 'commented'

export type MemoVersion = {
  version: number
  event: MemoVersionEvent
  actor: string
  at: string
  body: string
  aiSummary: string
}

export type Memo = {
  id: number
  title: string
  body: string
  originalBody: string
  aiSummary: string
  tags: string[]
  status: MemoStatus
  shared: boolean
  sharedAt?: string
  date: string
  partnerId?: number
  partner: string
  partnerType: PartnerType
  comments: Comment[]
  attachments: string[]
  changed: string
  versions: MemoVersion[]
}

export type ZebCase = {
  title: string
  address: string
  use: string
  area: string
  floors: string
  buildingType: string
  confidence: number
  expectedGrade: string
  status: string
  missing: string[]
  privateCost: string
  privateFormula: string
}

export type NewsItem = {
  id: number
  title: string
  meta: string
  category?: '공지' | '정책 트렌드' | '제도 사례' | '자료' | '사례' | '가이드'
  excerpt?: string
  body?: string
  pinned?: boolean
  updatedAt?: string
  published: boolean
}

export type MaterialItem = {
  id: number
  title: string
  type: '고객 설명용' | '파트너 필요용' | '공지' | '정책 트렌드' | '제도 사례'
  desc: string
  published: boolean
}

export type AlertItem = {
  title: string
  body: string
  meta: string
  read?: boolean
  action?: {
    type: 'partnerView' | 'opportunity'
    view?: PartnerView
    opportunityId?: number
    label?: string
  }
}

export type ReferenceItem = {
  name: string
  use: string
}

export type DataModelItem = {
  name: string
  fields: string
}
