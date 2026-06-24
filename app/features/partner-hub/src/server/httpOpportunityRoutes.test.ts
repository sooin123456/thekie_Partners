import { describe, expect, it } from 'vitest'
import {
  convertMemoToOpportunityForAdmin,
  createMemoForSession,
  createProductionRuntime,
  loginAdmin,
  loginApprovedPartner,
  shareMemoForReview,
} from './productionWorkflow'
import { handleOpportunityRoute } from './httpOpportunityRoutes'

function request(method: string, path: string, body?: unknown, token?: string) {
  return new Request(`https://partner.thekie.test${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
}

async function readJson(response: Response) {
  return response.json() as Promise<Record<string, unknown>>
}

function sessions(runtime: ReturnType<typeof createProductionRuntime>) {
  const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').session!
  const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin').session!
  return { partner, admin }
}

function createOpportunity(runtime: ReturnType<typeof createProductionRuntime>) {
  const { partner, admin } = sessions(runtime)
  const memo = createMemoForSession(runtime, partner, 'OO공장 ZEB 인증 상담. 견적과 기술검토 동시 필요.')
  shareMemoForReview(runtime, partner, memo.id)
  const result = convertMemoToOpportunityForAdmin(runtime, admin, memo.id, {
    priority: '높음',
    expectedCloseDate: '2026-07-31',
    winProbability: 55,
  })
  return { partner, admin, opportunity: result.opportunity }
}

describe('HTTP opportunity routes', () => {
  it('lets partners view assigned opportunities and write board actions', async () => {
    const runtime = createProductionRuntime()
    const { partner, opportunity } = createOpportunity(runtime)

    const list = await handleOpportunityRoute(runtime, request('GET', '/api/opportunities', undefined, partner.id))
    const detail = await handleOpportunityRoute(runtime, request('GET', `/api/opportunities/${opportunity.id}`, undefined, partner.id))
    const memo = await handleOpportunityRoute(runtime, request('POST', `/api/opportunities/${opportunity.id}/memos`, {
      title: '현장 미팅 메모',
      body: '담당자와 다음 주 현장 미팅 예정입니다.',
      chips: ['현장', 123, '미팅'],
    }, partner.id))
    const support = await handleOpportunityRoute(runtime, request('POST', `/api/opportunities/${opportunity.id}/support-requests`, {
      title: '견적 방향 요청',
      body: '고객 예산에 맞는 인증 범위와 견적 방향을 검토해주세요.',
      requestType: '견적 방향',
      requestedDueDate: '2026-07-05',
    }, partner.id))
    const progress = await handleOpportunityRoute(runtime, request('POST', `/api/opportunities/${opportunity.id}/progress-results`, {
      resultStatus: '견적제출',
      amountKrw: 120000000,
      expectedCloseDate: '2026-08-15',
      winProbability: 70,
      body: '1차 견적을 제출했고 고객 예산 검토 중입니다.',
    }, partner.id))
    const boardItems = await handleOpportunityRoute(runtime, request('GET', `/api/opportunities/${opportunity.id}/board-items`, undefined, partner.id))
    const summaries = await handleOpportunityRoute(runtime, request('GET', '/api/opportunities/board-summaries', undefined, partner.id))

    expect(list?.status).toBe(200)
    expect((await list!.json()) as unknown[]).toHaveLength(1)
    expect(await readJson(detail!)).toMatchObject({ id: opportunity.id })
    expect(await readJson(memo!)).toMatchObject({ type: 'sales_memo', chips: ['현장', '미팅'] })
    expect(await readJson(support!)).toMatchObject({ type: 'support_request', supportStatus: '접수' })
    expect(await readJson(progress!)).toMatchObject({ type: 'progress_result', amountKrw: 120000000 })
    expect((await boardItems!.json()) as unknown[]).toHaveLength(3)
    expect((await summaries!.json()) as Array<Record<string, unknown>>).toEqual([
      expect.objectContaining({ opportunityId: opportunity.id, supportRequestCount: 1 }),
    ])
  })

  it('lets admins respond, update support status, and partners acknowledge visible responses', async () => {
    const runtime = createProductionRuntime()
    const { partner, admin, opportunity } = createOpportunity(runtime)
    const support = await handleOpportunityRoute(runtime, request('POST', `/api/opportunities/${opportunity.id}/support-requests`, {
      title: '견적 방향 요청',
      body: '고객 예산에 맞는 인증 범위와 견적 방향을 검토해주세요.',
      requestType: '견적 방향',
    }, partner.id))
    const supportItem = await readJson(support!)

    const inboxBefore = await handleOpportunityRoute(runtime, request('GET', '/api/admin/board-inbox', undefined, admin.id))
    const response = await handleOpportunityRoute(runtime, request('POST', `/api/admin/opportunities/${opportunity.id}/responses`, {
      parentBoardItemId: supportItem.id,
      body: '예비인증 우선으로 견적 방향을 잡아주세요.',
      visibility: 'partner_visible',
    }, admin.id))
    const responseItem = await readJson(response!)
    const ack = await handleOpportunityRoute(runtime, request('POST', `/api/opportunities/${opportunity.id}/board-items/${responseItem.id}/ack`, {}, partner.id))
    const status = await handleOpportunityRoute(runtime, request('PATCH', `/api/admin/board-items/${supportItem.id}/status`, {
      status: '답변완료',
      internalNote: '기술팀 검토 완료',
    }, admin.id))
    const inboxAfter = await handleOpportunityRoute(runtime, request('GET', '/api/admin/board-inbox', undefined, admin.id))

    expect((await inboxBefore!.json()) as Array<Record<string, unknown>>).toEqual([
      expect.objectContaining({ boardItemId: supportItem.id, status: '미답변' }),
    ])
    expect(response?.status).toBe(201)
    expect(responseItem).toMatchObject({ type: 'admin_response', parentBoardItemId: supportItem.id })
    expect(await readJson(ack!)).toMatchObject({ type: 'status_change', parentBoardItemId: responseItem.id })
    expect(await readJson(status!)).toMatchObject({ supportStatus: '답변완료' })
    expect((await inboxAfter!.json()) as Array<Record<string, unknown>>).toEqual([
      expect.objectContaining({ boardItemId: supportItem.id, status: '확인완료', acknowledged: true }),
    ])
  })

  it('lets admins create and update partner sales opportunities directly', async () => {
    const runtime = createProductionRuntime()
    const { partner, admin } = sessions(runtime)

    const create = await handleOpportunityRoute(runtime, request('POST', '/api/admin/opportunities', {
      partnerId: partner.partnerId,
      title: '국방부 시설 EMS 교체 제안',
      localGovernment: '국방부',
      ownerDepartment: '시설국',
      contactPerson: '이담당',
      certificationType: '해당없음',
      procurementChannel: '수의/직접',
      ministry: '국방부',
      bidStatus: '수의 검토',
      dealAmountKrw: 250000000,
      winProbability: 45,
    }, admin.id))
    const created = await readJson(create!)
    const update = await handleOpportunityRoute(runtime, request('PATCH', `/api/admin/opportunities/${created.id}`, {
      stage: '제안 진행',
      priority: '높음',
      winProbability: 65,
    }, admin.id))
    const adminList = await handleOpportunityRoute(runtime, request('GET', '/api/admin/opportunities', undefined, admin.id))

    expect(create?.status).toBe(201)
    expect(await readJson(update!)).toMatchObject({ stage: '제안 진행', priority: '높음', winProbability: 65 })
    expect((await adminList!.json()) as Array<Record<string, unknown>>).toEqual([
      expect.objectContaining({ title: '국방부 시설 EMS 교체 제안' }),
    ])
  })

  it('returns null outside the opportunity route group', async () => {
    const runtime = createProductionRuntime()

    expect(await handleOpportunityRoute(runtime, request('GET', '/api/news'))).toBeNull()
  })
})
