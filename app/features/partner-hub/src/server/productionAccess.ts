import type { AdminPartnerAccount, PartnerAccount, ProductionRuntime, RuntimeSession } from './productionTypes'

export function assertPartner(session: RuntimeSession): asserts session is RuntimeSession & { role: 'partner'; partnerId: number } {
  if (session.role !== 'partner' || !session.partnerId) {
    throw new Error('파트너 세션이 필요합니다.')
  }
}

export function assertAdmin(session: RuntimeSession): asserts session is RuntimeSession & { role: 'admin' } {
  if (session.role !== 'admin') {
    throw new Error('관리자 세션이 필요합니다.')
  }
}

export function assertKnownSession(session: RuntimeSession) {
  if (!session.accountId) {
    throw new Error('로그인이 필요합니다.')
  }
}

export function toAdminPartnerAccount(partner: PartnerAccount): AdminPartnerAccount {
  return {
    id: partner.id,
    partnerName: partner.partnerName,
    email: partner.email,
    status: partner.status,
    partnerType: partner.partnerType,
  }
}

export function findPartner(runtime: ProductionRuntime, partnerId: number | undefined) {
  const partner = runtime.partners.find((item) => item.id === partnerId)
  if (!partner) throw new Error('파트너 정보를 찾을 수 없습니다.')
  return partner
}
