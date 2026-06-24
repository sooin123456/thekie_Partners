import type { BoardItemRecord } from '../server/productionWorkflow'

export const partnerBoardFilters = ['전체', '답변 확인', '지원 요청', '진행 결과', '메모'] as const
export type PartnerBoardFilter = (typeof partnerBoardFilters)[number]

export function filterPartnerBoardItems(
  boardItems: BoardItemRecord[],
  activeFilter: PartnerBoardFilter,
  unacknowledgedResponseIds: number[] = [],
) {
  const unacknowledgedSet = new Set(unacknowledgedResponseIds)

  return boardItems.filter((item) => {
    if (activeFilter === '답변 확인') return item.type === 'admin_response' && unacknowledgedSet.has(item.id)
    if (activeFilter === '지원 요청') return item.type === 'support_request' || item.type === 'admin_response'
    if (activeFilter === '진행 결과') return item.type === 'progress_result'
    if (activeFilter === '메모') return item.type === 'sales_memo'
    return true
  })
}

