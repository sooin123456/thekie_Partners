import type { Memo } from '../types/domain'

export const partnerMemoFilters = ['전체', '내 메모', 'THEKIE 공유', '추가정보', '완료'] as const
export type PartnerMemoFilter = (typeof partnerMemoFilters)[number]

export function filterPartnerMemos(memos: Memo[], activeFilter: PartnerMemoFilter) {
  return memos.filter((memo) => {
    if (activeFilter === '내 메모') return !memo.shared
    if (activeFilter === 'THEKIE 공유') return memo.shared
    if (activeFilter === '추가정보') return memo.status === '추가정보 요청'
    if (activeFilter === '완료') return memo.status === '완료'
    return true
  })
}
