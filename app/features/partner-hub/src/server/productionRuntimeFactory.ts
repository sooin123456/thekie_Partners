import type { ProductionRuntime } from './productionTypes'

export function createProductionRuntime(): ProductionRuntime {
  return {
    partners: [
      {
        id: 1,
        partnerName: '그린컨설팅',
        email: 'partner@greenc.co.kr',
        password: 'thekie-partner',
        status: 'approved',
        partnerType: '영업 파트너',
      },
      {
        id: 2,
        partnerName: '승인대기 파트너',
        email: 'pending@partner.co.kr',
        password: 'thekie-partner',
        status: 'pending',
        partnerType: '영업 파트너',
      },
    ],
    admins: [
      {
        id: 999,
        email: 'admin@thekie.co.kr',
        password: 'thekie-admin',
        status: 'active',
        name: 'THEKIE 운영팀',
      },
      {
        id: 1000,
        email: 'disabled.admin@thekie.co.kr',
        password: 'thekie-admin',
        status: 'disabled',
        name: '비활성 관리자',
      },
    ],
    sessions: [],
    materials: [],
    news: [],
    memos: [],
    internalMemoNotes: [],
    partnerRequests: [],
    opportunities: [],
    boardItems: [],
    files: [],
    zebCases: [],
    emailOutbox: [],
    auditLogs: [],
    adminSession: {
      id: 'admin-session-1',
      role: 'admin',
      accountId: 999,
      email: 'admin@thekie.co.kr',
    },
  }
}
