import type {
  AdminBoardInboxItem,
  AdminBoardInboxStatus,
  BoardItemRecord,
  OpportunityRecord,
  PartnerAccount,
} from './productionTypes'

type AdminBoardInboxInput = {
  supportRequest: BoardItemRecord
  opportunity: OpportunityRecord
  partner?: PartnerAccount
  boardItems: BoardItemRecord[]
}

export function resolveAdminBoardInboxStatus(
  supportRequest: BoardItemRecord,
  responseCount: number,
  acknowledged: boolean,
): AdminBoardInboxStatus {
  if (supportRequest.supportStatus === '보류') return '보류'
  if (responseCount === 0 && supportRequest.supportStatus !== '답변완료') return '미답변'
  if (acknowledged || supportRequest.supportStatus === '답변완료') return '확인완료'
  return '확인대기'
}

export function compareAdminBoardInboxItems(left: AdminBoardInboxItem, right: AdminBoardInboxItem) {
  const statusWeight: Record<AdminBoardInboxStatus, number> = {
    미답변: 0,
    확인대기: 1,
    보류: 2,
    확인완료: 3,
  }
  const statusDiff = statusWeight[left.status] - statusWeight[right.status]
  if (statusDiff !== 0) return statusDiff

  const priorityWeight: Record<OpportunityRecord['priority'], number> = {
    높음: 0,
    보통: 1,
    낮음: 2,
  }
  const priorityDiff = priorityWeight[left.priority] - priorityWeight[right.priority]
  if (priorityDiff !== 0) return priorityDiff
  return right.boardItemId - left.boardItemId
}

export function createAdminBoardInboxItem(input: AdminBoardInboxInput): AdminBoardInboxItem {
  const { supportRequest, opportunity, partner, boardItems } = input
  const responses = boardItems.filter((item) => (
    item.opportunityId === supportRequest.opportunityId
    && item.type === 'admin_response'
    && item.visibility === 'partner_visible'
    && item.parentBoardItemId === supportRequest.id
  ))
  const acknowledged = responses.some((response) => boardItems.some((item) => (
    item.opportunityId === supportRequest.opportunityId
    && item.type === 'status_change'
    && item.title === 'THEKIE 답변 확인'
    && item.parentBoardItemId === response.id
  )))

  return {
    boardItemId: supportRequest.id,
    opportunityId: opportunity.id,
    opportunityTitle: opportunity.title,
    partnerId: supportRequest.partnerId,
    partnerName: supportRequest.partnerName ?? partner?.partnerName ?? opportunity.partnerName,
    partnerType: partner?.partnerType ?? opportunity.partnerType,
    title: supportRequest.title,
    body: supportRequest.body,
    requestType: supportRequest.requestType,
    supportStatus: supportRequest.supportStatus,
    status: resolveAdminBoardInboxStatus(supportRequest, responses.length, acknowledged),
    responseCount: responses.length,
    acknowledged,
    createdAt: supportRequest.createdAt,
    requestedDueDate: supportRequest.requestedDueDate,
    expectedCloseDate: opportunity.expectedCloseDate,
    dealAmountKrw: opportunity.dealAmountKrw,
    winProbability: opportunity.winProbability,
    priority: opportunity.priority,
    bidStatus: opportunity.bidStatus,
    localGovernment: opportunity.localGovernment,
    ownerDepartment: opportunity.ownerDepartment,
  }
}
