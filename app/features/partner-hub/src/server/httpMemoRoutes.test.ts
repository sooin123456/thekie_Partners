import { describe, expect, it } from 'vitest'
import { createProductionRuntime, loginAdmin, loginApprovedPartner } from './productionWorkflow'
import { handleMemoRoute } from './httpMemoRoutes'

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

function partnerToken(runtime: ReturnType<typeof createProductionRuntime>) {
  return loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').session!.id
}

function adminToken(runtime: ReturnType<typeof createProductionRuntime>) {
  return loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin').session!.id
}

describe('HTTP memo routes', () => {
  it('lists only memos that belong to the authenticated partner', async () => {
    const runtime = createProductionRuntime()
    const token = partnerToken(runtime)
    await handleMemoRoute(runtime, request('POST', '/api/memos', {
      body: '파트너 전용 영업 메모',
    }, token))

    const response = await handleMemoRoute(runtime, request('GET', '/api/memos', undefined, token))
    const memos = await response!.json() as Array<Record<string, unknown>>

    expect(response?.status).toBe(200)
    expect(memos.map((memo) => memo.body)).toContain('파트너 전용 영업 메모')
    expect(memos.every((memo) => memo.partner === '그린컨설팅')).toBe(true)
  })

  it('creates, updates, shares, and comments on partner memos', async () => {
    const runtime = createProductionRuntime()
    const token = partnerToken(runtime)

    const create = await handleMemoRoute(runtime, request('POST', '/api/memos', {
      body: 'OO공장 EMS 상담. 담당자는 예산 범위 확인 중.',
    }, token))
    const created = await readJson(create!)
    const update = await handleMemoRoute(runtime, request('PATCH', `/api/memos/${created.id}`, {
      body: 'OO공장 EMS와 스마트미터 상담. 담당자는 예산 범위 확인 중.',
    }, token))
    const share = await handleMemoRoute(runtime, request('POST', `/api/memos/${created.id}/share`, {}, token))
    const comment = await handleMemoRoute(runtime, request('POST', `/api/memos/${created.id}/comments`, {
      body: '고객에게 조달 방식과 예산 일정을 추가 확인했습니다.',
    }, token))

    expect(create?.status).toBe(201)
    expect(update?.status).toBe(200)
    expect(share?.status).toBe(200)
    expect(comment?.status).toBe(201)
    expect((await readJson(share!)).status).toBe('접수됨')
    expect(JSON.stringify(await readJson(comment!))).toContain('조달 방식')
    expect(runtime.emailOutbox.map((item) => item.template)).toContain('memo.shared')
    expect(runtime.emailOutbox.map((item) => item.template)).toContain('memo.comment')
  })

  it('keeps admin internal notes private while allowing admin status changes', async () => {
    const runtime = createProductionRuntime()
    const partner = partnerToken(runtime)
    const admin = adminToken(runtime)
    const create = await handleMemoRoute(runtime, request('POST', '/api/memos', {
      body: 'ZEB 검토 요청. 주소와 도면 수령 예정.',
    }, partner))
    const memoId = Number((await readJson(create!)).id)
    await handleMemoRoute(runtime, request('POST', `/api/memos/${memoId}/share`, {}, partner))

    const partnerNote = handleMemoRoute(runtime, request('POST', `/api/admin/memos/${memoId}/internal-notes`, {
      body: '파트너가 쓰면 안 되는 내부 판단',
    }, partner))
    const adminNote = await handleMemoRoute(runtime, request('POST', `/api/admin/memos/${memoId}/internal-notes`, {
      body: 'THEKIE 내부 기준으로 제안 준비 가능',
    }, admin))
    const notes = await handleMemoRoute(runtime, request('GET', `/api/admin/memos/${memoId}/internal-notes`, undefined, admin))
    const status = await handleMemoRoute(runtime, request('POST', `/api/admin/memos/${memoId}/status`, {
      status: '제안 준비',
      reason: '내부 기준 충족',
    }, admin))

    await expect(partnerNote).rejects.toThrow('관리자 세션이 필요합니다.')
    expect(adminNote?.status).toBe(201)
    expect(notes?.status).toBe(200)
    expect(await notes!.json()).toHaveLength(1)
    const statusBody = await readJson(status!)
    expect(statusBody).toMatchObject({ status: '제안 준비' })
    expect(JSON.stringify(statusBody)).not.toContain('내부 기준 충족')
  })

  it('converts shared memos into sales opportunities or ZEB cases once', async () => {
    const runtime = createProductionRuntime()
    const partner = partnerToken(runtime)
    const admin = adminToken(runtime)
    const create = await handleMemoRoute(runtime, request('POST', '/api/memos', {
      body: '서울시 공공청사 본인증. 예산 3억, 조달청 입찰 전.',
    }, partner))
    const memoId = Number((await readJson(create!)).id)
    await handleMemoRoute(runtime, request('POST', `/api/memos/${memoId}/share`, {}, partner))

    const opportunity = await handleMemoRoute(runtime, request('POST', `/api/admin/memos/${memoId}/convert-to-opportunity`, {
      priority: '높음',
      localGovernment: '서울시',
      ownerDepartment: '시설과',
      contactPerson: '김담당',
      certificationType: '본인증',
      budgetRange: '3억',
      procurementChannel: '조달청',
      ministry: '국토부',
      bidStatus: '입찰 전',
      dealAmountKrw: 300000000,
      winProbability: 55,
    }, admin))
    const repeatOpportunity = await handleMemoRoute(runtime, request('POST', `/api/admin/memos/${memoId}/convert-to-opportunity`, {}, admin))
    const zeb = await handleMemoRoute(runtime, request('POST', `/api/admin/memos/${memoId}/convert-to-zeb`, {
      address: '서울시 중구',
      buildingUse: '공공업무시설',
      areaM2: 8500,
      floors: '지상 8층',
      buildingType: '기축 리모델링',
    }, admin))

    expect(opportunity?.status).toBe(201)
    expect(repeatOpportunity?.status).toBe(200)
    expect(await readJson(opportunity!)).toMatchObject({
      localGovernment: '서울시',
      dealAmountKrw: 300000000,
    })
    expect(zeb?.status).toBe(201)
    expect(await readJson(zeb!)).toMatchObject({
      address: '서울시 중구',
      buildingUse: '공공업무시설',
    })
  })

  it('returns null outside the memo route group', async () => {
    const runtime = createProductionRuntime()

    expect(await handleMemoRoute(runtime, request('GET', '/api/news'))).toBeNull()
  })
})
