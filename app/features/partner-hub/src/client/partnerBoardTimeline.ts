import type { BoardItemRecord } from '../types/productionContracts'

export function findUnacknowledgedAdminResponses(boardItems: BoardItemRecord[]) {
  const acknowledgedResponseIds = new Set(boardItems
    .filter((item) => item.type === 'status_change' && item.title === 'THEKIE 답변 확인' && item.parentBoardItemId !== undefined)
    .map((item) => item.parentBoardItemId))

  return boardItems.filter((item) => (
    item.type === 'admin_response'
    && item.visibility === 'partner_visible'
    && !acknowledgedResponseIds.has(item.id)
  ))
}
