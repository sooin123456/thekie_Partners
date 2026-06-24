import type { Memo } from '../types/domain'
import type {
  OpportunityRecord,
  PartnerAccount,
  RuntimeSession,
} from './productionTypes'
import {
  businessToday,
  clampMoney,
  clampProbability,
  daysSince,
  extractOpportunityHint,
  parseBidStatus,
  parseCertificationType,
  parseMinistry,
  parseProcurementChannel,
} from './productionWorkflowUtils'

export type OpportunityCreateInput = Partial<Pick<
  OpportunityRecord,
  | 'priority'
  | 'internalNote'
  | 'localGovernment'
  | 'ownerDepartment'
  | 'contactPerson'
  | 'certificationType'
  | 'budgetRange'
  | 'procurementChannel'
  | 'ministry'
  | 'bidStatus'
  | 'registeredAt'
  | 'projectStartDate'
  | 'projectEndDate'
  | 'expectedCloseDate'
  | 'dealAmountKrw'
  | 'winProbability'
>>

export function createOpportunityFromMemoDraft(input: {
  id: number
  memo: Memo
  partner?: PartnerAccount
  session: RuntimeSession
  input: OpportunityCreateInput
}): OpportunityRecord {
  const sourceText = input.memo.originalBody || input.memo.body
  const registeredAt = input.input.registeredAt ?? businessToday

  return {
    id: input.id,
    sourceMemoId: input.memo.id,
    assignedPartnerIds: input.partner ? [input.partner.id] : [],
    partnerName: input.memo.partner,
    partnerType: input.memo.partnerType,
    title: input.memo.title,
    stage: '상담 예정',
    priority: input.input.priority ?? '보통',
    localGovernment: input.input.localGovernment?.trim() || extractOpportunityHint(sourceText, '지자체') || '확인 필요',
    ownerDepartment: input.input.ownerDepartment?.trim() || '확인 필요',
    contactPerson: input.input.contactPerson?.trim() || '확인 필요',
    certificationType: parseCertificationType(input.input.certificationType, sourceText),
    budgetRange: input.input.budgetRange?.trim() || '예산 확인 필요',
    procurementChannel: parseProcurementChannel(input.input.procurementChannel, sourceText),
    ministry: parseMinistry(input.input.ministry, sourceText),
    bidStatus: parseBidStatus(input.input.bidStatus, sourceText),
    registeredAt,
    daysSinceRegistered: daysSince(registeredAt),
    projectStartDate: input.input.projectStartDate?.trim() || '미정',
    projectEndDate: input.input.projectEndDate?.trim() || '미정',
    expectedCloseDate: input.input.expectedCloseDate?.trim() || '미정',
    dealAmountKrw: clampMoney(input.input.dealAmountKrw),
    winProbability: clampProbability(input.input.winProbability),
    internalNote: input.input.internalNote?.trim() ?? '',
    createdBy: input.session.accountId,
    createdAt: '방금',
  }
}
