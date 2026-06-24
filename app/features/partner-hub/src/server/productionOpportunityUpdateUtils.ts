import type { OpportunityRecord, ProgressResultStatus } from './productionTypes'
import {
  clampMoney,
  clampProbability,
  daysSince,
  parseBidStatus,
  parseCertificationType,
  parseMinistry,
  parseOpportunityPriority,
  parseOpportunityStage,
  parseProcurementChannel,
  progressResultStage,
} from './productionWorkflowUtils'

export type OpportunityUpdateInput = Partial<Pick<
  OpportunityRecord,
  | 'stage'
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

export function createUpdatedOpportunity(
  opportunity: OpportunityRecord,
  input: OpportunityUpdateInput,
): OpportunityRecord {
  return {
    ...opportunity,
    stage: parseOpportunityStage(input.stage, opportunity.stage),
    priority: parseOpportunityPriority(input.priority, opportunity.priority),
    localGovernment: input.localGovernment?.trim() || opportunity.localGovernment,
    ownerDepartment: input.ownerDepartment?.trim() || opportunity.ownerDepartment,
    contactPerson: input.contactPerson?.trim() || opportunity.contactPerson,
    certificationType: parseCertificationType(input.certificationType, opportunity.certificationType),
    budgetRange: input.budgetRange?.trim() || opportunity.budgetRange,
    procurementChannel: parseProcurementChannel(input.procurementChannel, opportunity.procurementChannel),
    ministry: parseMinistry(input.ministry, opportunity.ministry),
    bidStatus: parseBidStatus(input.bidStatus, opportunity.bidStatus),
    registeredAt: input.registeredAt ?? opportunity.registeredAt,
    daysSinceRegistered: daysSince(input.registeredAt ?? opportunity.registeredAt),
    projectStartDate: input.projectStartDate?.trim() || opportunity.projectStartDate,
    projectEndDate: input.projectEndDate?.trim() || opportunity.projectEndDate,
    expectedCloseDate: input.expectedCloseDate?.trim() || opportunity.expectedCloseDate,
    dealAmountKrw: input.dealAmountKrw === undefined ? opportunity.dealAmountKrw : clampMoney(input.dealAmountKrw),
    winProbability: input.winProbability === undefined ? opportunity.winProbability : clampProbability(input.winProbability),
    internalNote: input.internalNote === undefined ? opportunity.internalNote : input.internalNote.trim(),
  }
}

export function applyProgressResultToOpportunity(
  opportunity: OpportunityRecord,
  input: {
    resultStatus: ProgressResultStatus
    amountKrw?: number
    expectedCloseDate?: string
    winProbability?: number
  },
): OpportunityRecord {
  const amountKrw = input.amountKrw === undefined ? undefined : clampMoney(input.amountKrw)
  const winProbability = input.winProbability === undefined ? undefined : clampProbability(input.winProbability)
  const expectedCloseDate = input.expectedCloseDate?.trim() || undefined

  return {
    ...opportunity,
    stage: progressResultStage(input.resultStatus),
    dealAmountKrw: amountKrw ?? opportunity.dealAmountKrw,
    expectedCloseDate: expectedCloseDate ?? opportunity.expectedCloseDate,
    winProbability: winProbability ?? opportunity.winProbability,
  }
}
