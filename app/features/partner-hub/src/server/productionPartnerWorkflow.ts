import { assertAdmin, assertPartner, findPartner, toAdminPartnerAccount } from './productionAccess'
import { appendEmailOutboxItem } from './productionEmailOutboxWriter'
import type { AdminPartnerAccount, PartnerAccount, PartnerProfileSummary, ProductionRuntime, RuntimeSession } from './productionTypes'
import {
  createTemporaryPassword,
  nextId,
  parsePartnerStatus,
  parsePartnerType,
  partnerBenefitSummary,
  partnerRecommendedActions,
} from './productionWorkflowUtils'

type PartnerInput = Pick<PartnerAccount, 'partnerName' | 'email' | 'partnerType'> & Partial<Pick<PartnerAccount, 'status' | 'password'>>

export function createPartnerForAdmin(runtime: ProductionRuntime, session: RuntimeSession, input: PartnerInput): AdminPartnerAccount {
  assertAdmin(session)
  const email = input.email.trim().toLowerCase()
  if (!email) throw new Error('파트너 이메일을 입력해주세요.')
  if (runtime.partners.some((partner) => partner.email.toLowerCase() === email)) {
    throw new Error('이미 등록된 파트너 이메일입니다.')
  }

  const partner: PartnerAccount = {
    id: nextId(runtime.partners),
    partnerName: input.partnerName.trim() || '신규 파트너',
    email,
    password: input.password?.trim() || 'thekie-partner',
    status: parsePartnerStatus(input.status, 'pending'),
    partnerType: parsePartnerType(input.partnerType, '영업 파트너'),
  }

  runtime.partners.push(partner)
  appendEmailOutboxItem(runtime, {
    to: partner.email,
    template: 'partner.invited',
    subject: '[THEKIE] 파트너 포털 계정이 등록되었습니다',
    payload: {
      partnerId: partner.id,
      partnerName: partner.partnerName,
      partnerType: partner.partnerType,
      status: partner.status,
    },
  })
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'partner.created',
    targetType: 'partner',
    targetId: partner.id,
    metadata: {
      partnerType: partner.partnerType,
      status: partner.status,
    },
  })

  return toAdminPartnerAccount(partner)
}

export function listPartnersForAdmin(runtime: ProductionRuntime, session: RuntimeSession): AdminPartnerAccount[] {
  assertAdmin(session)
  return runtime.partners.map(toAdminPartnerAccount)
}

export function updatePartnerForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  partnerId: number,
  input: Partial<Pick<PartnerAccount, 'partnerType' | 'status'>>,
): AdminPartnerAccount {
  assertAdmin(session)
  const partner = findPartner(runtime, partnerId)

  const updated: PartnerAccount = {
    ...partner,
    partnerType: parsePartnerType(input.partnerType, partner.partnerType),
    status: parsePartnerStatus(input.status, partner.status),
  }

  runtime.partners = runtime.partners.map((item) => (item.id === partnerId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'partner.updated',
    targetType: 'partner',
    targetId: partnerId,
    metadata: {
      partnerType: updated.partnerType,
      status: updated.status,
    },
  })

  return toAdminPartnerAccount(updated)
}

export function resetPartnerPasswordForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  partnerId: number,
): { partner: AdminPartnerAccount; temporaryPassword: string } {
  assertAdmin(session)
  const partner = findPartner(runtime, partnerId)

  const temporaryPassword = createTemporaryPassword(partner)
  const updated: PartnerAccount = { ...partner, password: temporaryPassword }
  runtime.partners = runtime.partners.map((item) => (item.id === partnerId ? updated : item))
  appendEmailOutboxItem(runtime, {
    to: partner.email,
    template: 'partner.password_reset',
    subject: '[THEKIE] 파트너 포털 임시 비밀번호가 발급되었습니다',
    payload: {
      partnerId: partner.id,
      partnerName: partner.partnerName,
      temporaryPassword,
    },
  })
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'partner.password_reset',
    targetType: 'partner',
    targetId: partnerId,
    metadata: { email: partner.email },
  })

  return {
    partner: toAdminPartnerAccount(updated),
    temporaryPassword,
  }
}

export function getPartnerProfileForSession(runtime: ProductionRuntime, session: RuntimeSession): PartnerProfileSummary {
  assertPartner(session)
  const partner = findPartner(runtime, session.partnerId)

  return {
    ...toAdminPartnerAccount(partner),
    benefitSummary: partnerBenefitSummary(partner.partnerType),
    recommendedActions: partnerRecommendedActions(partner.partnerType),
  }
}
