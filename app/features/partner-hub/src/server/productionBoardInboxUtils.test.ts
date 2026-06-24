import { describe, expect, it } from 'vitest'
import type { AdminBoardInboxItem, BoardItemRecord, OpportunityRecord, PartnerAccount } from './productionTypes'
import {
  compareAdminBoardInboxItems,
  createAdminBoardInboxItem,
  resolveAdminBoardInboxStatus,
} from './productionBoardInboxUtils'

describe('production board inbox utils', () => {
  it('derives admin inbox status from support request responses and acknowledgement', () => {
    expect(resolveAdminBoardInboxStatus(supportRequest({ supportStatus: '접수' }), 0, false)).toBe('미답변')
    expect(resolveAdminBoardInboxStatus(supportRequest({ supportStatus: '답변중' }), 1, false)).toBe('확인대기')
    expect(resolveAdminBoardInboxStatus(supportRequest({ supportStatus: '보류' }), 0, false)).toBe('보류')
    expect(resolveAdminBoardInboxStatus(supportRequest({ supportStatus: '답변완료' }), 1, false)).toBe('확인완료')
    expect(resolveAdminBoardInboxStatus(supportRequest({ supportStatus: '답변중' }), 1, true)).toBe('확인완료')
  })

  it('sorts admin inbox work by status, priority, and newest board item id', () => {
    const items = [
      inboxItem({ boardItemId: 11, status: '확인완료', priority: '높음' }),
      inboxItem({ boardItemId: 10, status: '미답변', priority: '낮음' }),
      inboxItem({ boardItemId: 12, status: '미답변', priority: '높음' }),
      inboxItem({ boardItemId: 13, status: '미답변', priority: '높음' }),
      inboxItem({ boardItemId: 14, status: '확인대기', priority: '높음' }),
    ]

    expect(items.sort(compareAdminBoardInboxItems).map((item) => item.boardItemId)).toEqual([13, 12, 10, 14, 11])
  })

  it('creates admin inbox rows from support requests, visible responses, acknowledgement, and opportunity metadata', () => {
    const opportunity = opportunityRecord()
    const partner = partnerAccount()
    const support = supportRequest({
      supportStatus: '답변중',
      partnerId: partner.id,
      requestType: '견적 방향',
      requestedDueDate: '2026-06-30',
    })
    const response = boardItem({
      id: 2,
      type: 'admin_response',
      visibility: 'partner_visible',
      parentBoardItemId: support.id,
      title: 'THEKIE 답변',
    })
    const hiddenResponse = boardItem({
      id: 3,
      type: 'admin_response',
      visibility: 'admin_internal',
      parentBoardItemId: support.id,
      title: '내부 답변',
    })
    const acknowledgement = boardItem({
      id: 4,
      type: 'status_change',
      visibility: 'partner_visible',
      parentBoardItemId: response.id,
      title: 'THEKIE 답변 확인',
    })

    expect(createAdminBoardInboxItem({
      supportRequest: support,
      opportunity,
      partner,
      boardItems: [support, response, hiddenResponse, acknowledgement],
    })).toMatchObject({
      boardItemId: 1,
      opportunityId: 9,
      opportunityTitle: '성남시 공공청사 본인증',
      partnerId: 3,
      partnerName: '제로에너지컨설팅',
      partnerType: '전략적 파트너',
      requestType: '견적 방향',
      status: '확인완료',
      responseCount: 1,
      acknowledged: true,
      requestedDueDate: '2026-06-30',
      expectedCloseDate: '2026-08-15',
      dealAmountKrw: 320000000,
      winProbability: 62,
      priority: '높음',
      bidStatus: '입찰 전',
      localGovernment: '성남시',
      ownerDepartment: '시설관리과',
    })
  })
})

function supportRequest(input: Pick<BoardItemRecord, 'supportStatus'> & Partial<BoardItemRecord>): BoardItemRecord {
  return {
    id: 1,
    opportunityId: 1,
    type: 'support_request',
    visibility: 'partner_visible',
    title: '지원 요청',
    body: '지원 가능한지 확인해주세요.',
    chips: [],
    createdBy: 1,
    createdByRole: 'partner',
    createdAt: '방금',
    updatedAt: '방금',
    ...input,
  }
}

function boardItem(input: Partial<BoardItemRecord> & Pick<BoardItemRecord, 'id' | 'type' | 'visibility' | 'title'>): BoardItemRecord {
  return {
    opportunityId: 1,
    body: '본문',
    chips: [],
    createdBy: 1,
    createdByRole: 'admin',
    createdAt: '방금',
    updatedAt: '방금',
    ...input,
  }
}

function opportunityRecord(): OpportunityRecord {
  return {
    id: 9,
    sourceMemoId: 1,
    assignedPartnerIds: [3],
    partnerName: '영업기회 파트너',
    partnerType: '영업 파트너',
    title: '성남시 공공청사 본인증',
    stage: '제안 진행',
    priority: '높음',
    localGovernment: '성남시',
    ownerDepartment: '시설관리과',
    contactPerson: '김담당',
    certificationType: '본인증',
    budgetRange: '3억~5억',
    procurementChannel: '조달청',
    ministry: '지자체',
    bidStatus: '입찰 전',
    registeredAt: '2026-06-23',
    daysSinceRegistered: 0,
    projectStartDate: '2026-07-01',
    projectEndDate: '2026-12-31',
    expectedCloseDate: '2026-08-15',
    dealAmountKrw: 320000000,
    winProbability: 62,
    internalNote: '',
    createdBy: 999,
    createdAt: '방금',
  }
}

function partnerAccount(): PartnerAccount {
  return {
    id: 3,
    partnerName: '제로에너지컨설팅',
    email: 'partner@example.com',
    password: 'secret',
    status: 'approved',
    partnerType: '전략적 파트너',
  }
}

function inboxItem(input: Pick<AdminBoardInboxItem, 'boardItemId' | 'status' | 'priority'>): AdminBoardInboxItem {
  return {
    boardItemId: input.boardItemId,
    opportunityId: 1,
    opportunityTitle: '공공청사 ZEB',
    partnerName: '그린컨설팅',
    partnerType: '영업 파트너',
    title: '지원 요청',
    body: '지원 가능한지 확인해주세요.',
    supportStatus: '접수',
    status: input.status,
    responseCount: 0,
    acknowledged: false,
    createdAt: '방금',
    expectedCloseDate: '미정',
    dealAmountKrw: 0,
    winProbability: 0,
    priority: input.priority,
    bidStatus: '입찰 전',
    localGovernment: '서울시',
    ownerDepartment: '시설과',
  }
}
