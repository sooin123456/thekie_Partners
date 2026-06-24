import type {
  BoardItemRecord,
  ProductionRuntime,
  RuntimeSession,
} from './productionTypes'
import { nextId } from './productionWorkflowUtils'

export type BoardItemInput = Omit<BoardItemRecord, 'id' | 'createdBy' | 'createdByRole' | 'createdAt' | 'updatedAt'>

export function appendBoardItem(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  input: BoardItemInput,
): BoardItemRecord {
  const boardItem: BoardItemRecord = {
    id: nextId(runtime.boardItems),
    ...input,
    createdBy: session.accountId,
    createdByRole: session.role,
    createdAt: '방금',
    updatedAt: '방금',
  }

  runtime.boardItems.push(boardItem)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'board_item.created',
    targetType: 'board_item',
    targetId: boardItem.id,
    metadata: { opportunityId: boardItem.opportunityId, type: boardItem.type, visibility: boardItem.visibility },
  })

  return boardItem
}
