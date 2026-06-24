import { describe, expect, it } from 'vitest'
import { createProductionRuntime } from './productionWorkflow'
import { handleApiRequest } from './httpApi'

async function jsonRequest(path: string, body?: unknown, token?: string) {
  return new Request(`https://partner.thekie.test${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
}

async function methodJsonRequest(method: string, path: string, body?: unknown, token?: string) {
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

async function partnerToken(runtime: ReturnType<typeof createProductionRuntime>) {
  const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
    email: 'partner@greenc.co.kr',
    password: 'thekie-partner',
  }))
  return String((await readJson(login)).token)
}

async function adminToken(runtime: ReturnType<typeof createProductionRuntime>) {
  const login = await handleApiRequest(runtime, await jsonRequest('/api/admin/auth/login', {
    email: 'admin@thekie.co.kr',
    password: 'thekie-admin',
  }))
  return String((await readJson(login)).token)
}

describe('HTTP API handler', () => {
  it('logs in approved partners and returns a session token', async () => {
    const runtime = createProductionRuntime()

    const response = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const body = await readJson(response)

    expect(response.status).toBe(200)
    expect(String(body.token)).toMatch(/^partner-session-1-/)
    expect(body.partnerName).toBe('그린컨설팅')
  })

  it('logs in active admins before admin API access', async () => {
    const runtime = createProductionRuntime()

    const login = await handleApiRequest(runtime, await jsonRequest('/api/admin/auth/login', {
      email: 'admin@thekie.co.kr',
      password: 'thekie-admin',
    }))
    const body = await readJson(login)

    expect(login.status).toBe(200)
    expect(String(body.token)).toMatch(/^admin-session-999-/)
    expect(body.role).toBe('admin')
  })

  it('requires bearer auth for partner memo APIs', async () => {
    const runtime = createProductionRuntime()

    const response = await handleApiRequest(runtime, await jsonRequest('/api/memos'))
    const body = await readJson(response)

    expect(response.status).toBe(401)
    expect(body.error).toBe('로그인이 필요합니다.')
  })

  it('validates stored partner and admin sessions through a shared endpoint', async () => {
    const runtime = createProductionRuntime()

    const issuedPartnerToken = await partnerToken(runtime)
    const issuedAdminToken = await adminToken(runtime)
    const partnerResponse = await handleApiRequest(runtime, await jsonRequest('/api/auth/session', undefined, issuedPartnerToken))
    const adminResponse = await handleApiRequest(runtime, await jsonRequest('/api/auth/session', undefined, issuedAdminToken))
    const invalidResponse = await handleApiRequest(runtime, await jsonRequest('/api/auth/session', undefined, 'partner-session-999'))
    const partnerBody = await readJson(partnerResponse)
    const adminBody = await readJson(adminResponse)
    const invalidBody = await readJson(invalidResponse)

    expect(partnerResponse.status).toBe(200)
    expect(partnerBody).toMatchObject({
      token: issuedPartnerToken,
      role: 'partner',
      partnerName: '그린컨설팅',
      partnerType: '영업 파트너',
    })
    expect(adminResponse.status).toBe(200)
    expect(adminBody).toMatchObject({
      token: issuedAdminToken,
      role: 'admin',
      adminName: 'THEKIE 운영팀',
    })
    expect(invalidResponse.status).toBe(401)
    expect(invalidBody.error).toBe('유효하지 않은 세션입니다.')
  })

  it('rejects partner tokens on admin-only routes', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const partnerToken = String((await readJson(login)).token)

    const response = await handleApiRequest(runtime, await jsonRequest('/api/admin/zeb-cases', undefined, partnerToken))
    const body = await readJson(response)

    expect(response.status).toBe(403)
    expect(body.error).toBe('관리자 세션이 필요합니다.')
  })

  it('separates admin content publishing from partner-visible material/news feeds', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/admin/auth/login', {
      email: 'admin@thekie.co.kr',
      password: 'thekie-admin',
    }))
    const adminToken = String((await readJson(login)).token)

    const draftMaterial = await handleApiRequest(runtime, await jsonRequest('/api/admin/materials', {
      title: '고객 미팅용 ZEB 체크리스트',
      type: '고객 설명용',
      desc: '빠른 상담을 위한 설명 자료',
      published: false,
    }, adminToken))
    const material = await readJson(draftMaterial)
    const news = await handleApiRequest(runtime, await jsonRequest('/api/admin/news', {
      title: 'ZEB 원격검침 증빙 강화',
      meta: '정책 업데이트',
      published: true,
    }, adminToken))
    const createdNews = await readJson(news)

    const initialMaterials = await handleApiRequest(runtime, await jsonRequest('/api/materials'))
    const initialNews = await handleApiRequest(runtime, await jsonRequest('/api/news'))

    const editedMaterial = await handleApiRequest(runtime, await methodJsonRequest('PATCH', `/api/admin/materials/${material.id}`, {
      title: '수정된 ZEB 체크리스트',
      desc: '수정된 설명',
      published: true,
    }, adminToken))
    const editedNews = await handleApiRequest(runtime, await methodJsonRequest('PATCH', `/api/admin/news/${createdNews.id}`, {
      title: '수정된 ZEB 정책 공지',
      meta: '정책 정정',
      published: false,
    }, adminToken))
    await handleApiRequest(runtime, await methodJsonRequest('PATCH', `/api/admin/materials/${material.id}/publish`, {
      published: true,
    }, adminToken))
    const editedNewsBody = await readJson(editedNews)
    await handleApiRequest(runtime, await methodJsonRequest('PATCH', `/api/admin/news/${editedNewsBody.id}/publish`, {
      published: false,
    }, adminToken))

    const publishedMaterials = await handleApiRequest(runtime, await jsonRequest('/api/materials'))
    const publishedNews = await handleApiRequest(runtime, await jsonRequest('/api/news'))

    expect(draftMaterial.status).toBe(201)
    expect(editedMaterial.status).toBe(200)
    expect(await readJson(editedMaterial)).toMatchObject({ title: '수정된 ZEB 체크리스트', desc: '수정된 설명' })
    expect(editedNewsBody).toMatchObject({ title: '수정된 ZEB 정책 공지', meta: '정책 정정' })
    expect((await initialMaterials.json()) as unknown[]).toEqual([])
    expect((await initialNews.json()) as Array<Record<string, unknown>>).toHaveLength(1)
    expect((await publishedMaterials.json()) as Array<Record<string, unknown>>).toHaveLength(1)
    expect((await publishedNews.json()) as unknown[]).toEqual([])
  })

  it('exposes board-style content detail fields through news APIs', async () => {
    const runtime = createProductionRuntime()

    const create = await handleApiRequest(runtime, await jsonRequest('/api/admin/news', {
      title: 'ZEB 검토 접수 전 필수자료 안내',
      meta: '공지',
      category: '공지',
      excerpt: '주소, 용도, 연면적, 층수, 에너지 자료를 먼저 확인합니다.',
      body: '파트너는 고객 상담 전 기본정보와 도면/고지서 보유 여부를 메모함에 남겨주세요.',
      pinned: true,
      published: true,
    }, await adminToken(runtime)))
    const list = await handleApiRequest(runtime, await jsonRequest('/api/news'))
    const created = await readJson(create)
    const board = await list.json() as Array<Record<string, unknown>>

    expect(create.status).toBe(201)
    expect(created).toMatchObject({
      category: '공지',
      pinned: true,
      excerpt: '주소, 용도, 연면적, 층수, 에너지 자료를 먼저 확인합니다.',
    })
    expect(board[0].body).toBe('파트너는 고객 상담 전 기본정보와 도면/고지서 보유 여부를 메모함에 남겨주세요.')
  })

  it('lets partners view profile guidance and submit simple requests', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)

    const profile = await handleApiRequest(runtime, await jsonRequest('/api/partner/profile', undefined, token))
    const request = await handleApiRequest(runtime, await jsonRequest('/api/partner/requests', {
      kind: '고객 소개',
      title: 'OO공장 EMS 상담 연결',
      body: '고객은 전기요금 절감과 설비별 사용량 확인에 관심이 있습니다.',
      customerName: 'OO공장',
    }, token))
    const adminRequests = await handleApiRequest(runtime, await jsonRequest('/api/admin/partner-requests', undefined, await adminToken(runtime)))
    const profileBody = await readJson(profile)
    const requestBody = await readJson(request)
    const adminList = await adminRequests.json() as Array<Record<string, unknown>>

    expect(profile.status).toBe(200)
    expect(profileBody).toMatchObject({
      partnerName: '그린컨설팅',
      partnerType: '영업 파트너',
      benefitSummary: '고객 소개와 메모 공유 성과를 기준으로 리워드 후보가 누적됩니다.',
    })
    expect(request.status).toBe(201)
    expect(requestBody).toMatchObject({
      kind: '고객 소개',
      title: 'OO공장 EMS 상담 연결',
      sourceMemoId: 1,
    })
    expect(adminList[0].title).toBe('OO공장 EMS 상담 연결')
    expect(runtime.emailOutbox.at(-1)?.template).toBe('partner.request_submitted')
  })

  it('creates and shares a partner memo through API routes', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)

    const create = await handleApiRequest(runtime, await jsonRequest('/api/memos', {
      body: 'OO공장 전기요금 높음. EMS와 스마트미터 상담 가능.',
    }, token))
    const created = await readJson(create)
    const share = await handleApiRequest(runtime, await jsonRequest(`/api/memos/${created.id}/share`, {}, token))
    const shared = await readJson(share)

    expect(create.status).toBe(201)
    expect(shared.status).toBe('접수됨')
    expect(runtime.emailOutbox.at(-1)?.template).toBe('memo.shared')
  })

  it('lets partners update their own memo body through API routes', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const create = await handleApiRequest(runtime, await jsonRequest('/api/memos', {
      body: 'OO공장 스마트미터 관심',
    }, token))
    const created = await readJson(create)

    const adminUpdate = await handleApiRequest(runtime, await methodJsonRequest('PATCH', `/api/memos/${created.id}`, {
      body: '관리자 수정 시도',
    }, await adminToken(runtime)))
    const partnerUpdate = await handleApiRequest(runtime, await methodJsonRequest('PATCH', `/api/memos/${created.id}`, {
      body: 'OO공장 스마트미터와 ZEB 동시 관심',
    }, token))
    const updated = await readJson(partnerUpdate)

    expect(adminUpdate.status).toBe(403)
    expect(partnerUpdate.status).toBe(200)
    expect(updated.originalBody).toContain('ZEB 동시 관심')
    expect((updated.versions as unknown[])).toHaveLength(2)
    expect(runtime.auditLogs.at(-1)).toMatchObject({
      action: 'memo.updated',
      targetType: 'memo',
      targetId: created.id,
    })
  })

  it('lets admins change memo status with an internal reason', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const create = await handleApiRequest(runtime, await jsonRequest('/api/memos', { body: 'ZEB 검토 요청' }, token))
    const memoId = Number((await readJson(create)).id)
    await handleApiRequest(runtime, await jsonRequest(`/api/memos/${memoId}/share`, {}, token))

    const response = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memoId}/status`, {
      status: '제안 준비',
      reason: '관리자 내부 기준 충족',
    }, await adminToken(runtime)))
    const body = await readJson(response)

    expect(response.status).toBe(200)
    expect(body.status).toBe('제안 준비')
    expect(JSON.stringify(body)).not.toContain('관리자 내부 기준')
  })

  it('adds partner-visible comments through API routes', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const create = await handleApiRequest(runtime, await jsonRequest('/api/memos', { body: 'ZEB 검토 요청' }, token))
    const memoId = Number((await readJson(create)).id)
    await handleApiRequest(runtime, await jsonRequest(`/api/memos/${memoId}/share`, {}, token))

    const response = await handleApiRequest(runtime, await jsonRequest(`/api/memos/${memoId}/comments`, {
      body: '고객에게 주소와 도면을 요청했습니다.',
    }, token))
    const body = await readJson(response)

    expect(response.status).toBe(201)
    expect(JSON.stringify(body)).toContain('고객에게 주소와 도면')
    expect(runtime.emailOutbox.at(-1)?.template).toBe('memo.comment')
  })

  it('keeps admin internal memo notes out of partner memo responses', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const create = await handleApiRequest(runtime, await jsonRequest('/api/memos', { body: 'ZEB 검토 요청' }, token))
    const memoId = Number((await readJson(create)).id)
    await handleApiRequest(runtime, await jsonRequest(`/api/memos/${memoId}/share`, {}, token))

    const partnerPost = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memoId}/internal-notes`, {
      body: '파트너에게 노출되면 안 되는 내부 판단',
    }, token))
    const adminPost = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memoId}/internal-notes`, {
      body: '파트너에게 노출되면 안 되는 내부 판단',
    }, await adminToken(runtime)))
    const adminList = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memoId}/internal-notes`, undefined, await adminToken(runtime)))
    const partnerMemos = await handleApiRequest(runtime, await jsonRequest('/api/memos', undefined, token))
    const note = await readJson(adminPost)
    const notes = await adminList.json() as Array<Record<string, unknown>>
    const partnerBody = JSON.stringify(await partnerMemos.json())

    expect(partnerPost.status).toBe(403)
    expect(adminPost.status).toBe(201)
    expect(note.memoId).toBe(memoId)
    expect(notes).toHaveLength(1)
    expect(notes[0].body).toBe('파트너에게 노출되면 안 되는 내부 판단')
    expect(partnerBody).not.toContain('파트너에게 노출되면 안 되는 내부 판단')
    expect(runtime.auditLogs).toContainEqual(expect.objectContaining({
      action: 'memo.internal_note_created',
      targetType: 'memo',
      targetId: memoId,
    }))
  })

  it('registers review files and creates partner-safe ZEB cases', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)

    const zebResponse = await handleApiRequest(runtime, await jsonRequest('/api/zeb-cases', {
      address: '서울시 강서구 공항대로',
      buildingUse: '공공업무시설',
      areaM2: 7800,
      floors: '지상 6층 / 지하 1층',
      buildingType: '기축 리모델링',
      primaryDemandKwhM2Year: 86,
      primaryProductionKwhM2Year: 42,
      hasEnergyManagementSystem: true,
    }, token))
    const zeb = await readJson(zebResponse)
    const fileResponse = await handleApiRequest(runtime, await jsonRequest('/api/files/register', {
      fileName: '건축개요.pdf',
      byteSize: 1_250_000,
      linkedType: 'zeb_case',
      linkedId: zeb.id,
    }, token))

    expect(fileResponse.status).toBe(201)
    expect(zebResponse.status).toBe(201)
    expect(zeb.expectedGrade).toBe('예상 ZEB 4등급')
    expect(zeb.disclaimer).toContain('입력자료 기반 예비 검토')
    expect(zeb.disclaimer).toContain('최종 인증 판단이 아닙니다')
    expect(zeb.nextStepNotice).toContain('THEKIE 검토 후 확정')
    expect(JSON.stringify(zeb)).not.toContain('privateFormula')
  })

  it('uploads review files into private storage and stores storage metadata', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const writes: Array<{ storageKey: string; bytes: Uint8Array }> = []
    const zebResponse = await handleApiRequest(runtime, await jsonRequest('/api/zeb-cases', {
      address: '서울시 강서구 공항대로',
      buildingUse: '공공업무시설',
      areaM2: 7800,
      floors: '지상 6층 / 지하 1층',
      buildingType: '기축 리모델링',
    }, token))
    const zeb = await readJson(zebResponse)

    const uploadResponse = await handleApiRequest(runtime, await jsonRequest('/api/files/upload', {
      fileName: '건축개요.pdf',
      byteSize: 15,
      linkedType: 'zeb_case',
      linkedId: zeb.id,
      contentBase64: globalThis.btoa('zeb-review-file'),
    }, token), { fileBucket: {
      put: async ({ fileName, content }) => {
        writes.push({ storageKey: `review-files/${fileName}`, bytes: content })
        return {
          storageKey: `review-files/${fileName}`,
          sha256: 'a'.repeat(64),
        }
      },
    } })
    const body = await readJson(uploadResponse)

    expect(uploadResponse.status).toBe(201)
    expect(body.storageKey).toBe('review-files/건축개요.pdf')
    expect(body.sha256).toBe('a'.repeat(64))
    expect(writes[0].bytes.byteLength).toBe(15)
    expect(runtime.files[0].storageKey).toBe('review-files/건축개요.pdf')
  })

  it('allows admin download only after a clean scan result', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const fileBucket = {
      put: async () => ({ storageKey: 'review-files/clean.pdf', sha256: 'c'.repeat(64) }),
      get: async () => new Uint8Array([65, 66, 67]),
    }
    const zebResponse = await handleApiRequest(runtime, await jsonRequest('/api/zeb-cases', {
      address: '서울시 강서구 공항대로',
      buildingUse: '공공업무시설',
      areaM2: 7800,
      floors: '지상 6층 / 지하 1층',
      buildingType: '기축 리모델링',
    }, token))
    const zeb = await readJson(zebResponse)
    const upload = await handleApiRequest(runtime, await jsonRequest('/api/files/upload', {
      fileName: '건축개요.pdf',
      byteSize: 3,
      linkedType: 'zeb_case',
      linkedId: zeb.id,
      contentBase64: globalThis.btoa('ABC'),
    }, token), { fileBucket })
    const uploadedFile = await readJson(upload)

    const blockedDownload = await handleApiRequest(runtime, await jsonRequest(`/api/admin/files/${uploadedFile.id}/download`, undefined, await adminToken(runtime)), { fileBucket })
    await handleApiRequest(runtime, await methodJsonRequest('PATCH', `/api/admin/files/${uploadedFile.id}/scan`, {
      scanStatus: 'clean',
      reason: 'scan-clear',
    }, await adminToken(runtime)), { fileBucket })
    const cleanDownload = await handleApiRequest(runtime, await jsonRequest(`/api/admin/files/${uploadedFile.id}/download`, undefined, await adminToken(runtime)), { fileBucket })

    expect(blockedDownload.status).toBe(400)
    expect((await readJson(blockedDownload)).error).toBe('보안 검사를 통과한 파일만 다운로드할 수 있습니다.')
    expect(cleanDownload.status).toBe(200)
    expect(cleanDownload.headers.get('content-disposition')).toContain(encodeURIComponent('건축개요.pdf'))
    expect(await cleanDownload.text()).toBe('ABC')
  })

  it('lets admins delete review files from private storage with an audit trail', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const deletedKeys: string[] = []
    const fileBucket = {
      put: async () => ({ storageKey: 'review-files/remove-me.pdf', sha256: 'd'.repeat(64) }),
      delete: async (storageKey: string) => {
        deletedKeys.push(storageKey)
      },
    }
    const zebResponse = await handleApiRequest(runtime, await jsonRequest('/api/zeb-cases', {
      address: '서울시 강서구 공항대로',
      buildingUse: '공공업무시설',
      areaM2: 7800,
      floors: '지상 6층 / 지하 1층',
      buildingType: '기축 리모델링',
    }, token))
    const zeb = await readJson(zebResponse)
    const upload = await handleApiRequest(runtime, await jsonRequest('/api/files/upload', {
      fileName: '삭제대상.pdf',
      byteSize: 3,
      linkedType: 'zeb_case',
      linkedId: zeb.id,
      contentBase64: globalThis.btoa('DEL'),
    }, token), { fileBucket })
    const uploadedFile = await readJson(upload)

    const partnerDelete = await handleApiRequest(runtime, await methodJsonRequest('DELETE', `/api/admin/files/${uploadedFile.id}`, undefined, token), { fileBucket })
    const adminDelete = await handleApiRequest(runtime, await methodJsonRequest('DELETE', `/api/admin/files/${uploadedFile.id}`, undefined, await adminToken(runtime)), { fileBucket })

    expect(partnerDelete.status).toBe(403)
    expect(adminDelete.status).toBe(204)
    expect(runtime.files).toHaveLength(0)
    expect(deletedKeys).toEqual(['review-files/remove-me.pdf'])
    expect(runtime.auditLogs.at(-1)).toMatchObject({
      actorId: 999,
      action: 'file.deleted',
      targetType: 'file',
      targetId: uploadedFile.id,
    })
  })

  it('dispatches email outbox through an admin-only endpoint', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const create = await handleApiRequest(runtime, await jsonRequest('/api/memos', { body: 'ZEB 검토 요청' }, token))
    const memoId = Number((await readJson(create)).id)
    await handleApiRequest(runtime, await jsonRequest(`/api/memos/${memoId}/share`, {}, token))

    const response = await handleApiRequest(runtime, await jsonRequest('/api/admin/email-outbox/dispatch', {}, await adminToken(runtime)), {
      emailSender: {
        send: async (item) => ({
          ok: true,
          providerMessageId: `provider-${item.id}`,
        }),
      },
    })
    const body = await readJson(response)

    expect(response.status).toBe(200)
    expect(body.sent).toBe(1)
    expect(runtime.emailOutbox[0].sendStatus).toBe('sent')
  })

  it('lists email outbox status through an admin-only endpoint', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const create = await handleApiRequest(runtime, await jsonRequest('/api/memos', { body: 'ZEB 검토 요청' }, token))
    const memoId = Number((await readJson(create)).id)
    await handleApiRequest(runtime, await jsonRequest(`/api/memos/${memoId}/share`, {}, token))

    const partnerResponse = await handleApiRequest(runtime, await jsonRequest('/api/admin/email-outbox', undefined, token))
    const adminResponse = await handleApiRequest(runtime, await jsonRequest('/api/admin/email-outbox?limit=5', undefined, await adminToken(runtime)))
    const outbox = await adminResponse.json() as Array<Record<string, unknown>>

    expect(partnerResponse.status).toBe(403)
    expect(adminResponse.status).toBe(200)
    expect(outbox[0]).toMatchObject({
      template: 'memo.shared',
      sendStatus: 'pending',
      attempts: 0,
    })
    expect(outbox[0].to).toBe('partner@greenc.co.kr')
  })

  it('returns admin-only ZEB cases with private calculation and linked files', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)

    const zebResponse = await handleApiRequest(runtime, await jsonRequest('/api/zeb-cases', {
      address: '서울시 강서구 공항대로',
      buildingUse: '공공업무시설',
      areaM2: 7800,
      floors: '지상 6층 / 지하 1층',
      buildingType: '기축 리모델링',
      primaryDemandKwhM2Year: 86,
      primaryProductionKwhM2Year: 42,
      hasEnergyManagementSystem: true,
    }, token))
    const zeb = await readJson(zebResponse)
    await handleApiRequest(runtime, await jsonRequest('/api/files/register', {
      fileName: '건축개요.pdf',
      byteSize: 1_250_000,
      linkedType: 'zeb_case',
      linkedId: zeb.id,
    }, token))

    const adminResponse = await handleApiRequest(runtime, await jsonRequest('/api/admin/zeb-cases', undefined, await adminToken(runtime)))
    const adminCases = await adminResponse.json() as Array<Record<string, unknown>>

    expect(adminResponse.status).toBe(200)
    expect(adminCases[0].privateFormula).toContain('42 / 86 × 100 = 48.8%')
    expect(adminCases[0].privateCost).toContain('관리자 참고')
    expect(JSON.stringify(adminCases[0])).toContain('건축개요.pdf')
  })

  it('returns recent audit logs only to admins', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const create = await handleApiRequest(runtime, await jsonRequest('/api/memos', {
      body: '고객이 ZEB 검토를 원합니다.',
    }, token))
    const memoId = Number((await readJson(create)).id)
    await handleApiRequest(runtime, await jsonRequest(`/api/memos/${memoId}/share`, {}, token))

    const partnerResponse = await handleApiRequest(runtime, await jsonRequest('/api/admin/audit-logs', undefined, token))
    const adminResponse = await handleApiRequest(runtime, await jsonRequest('/api/admin/audit-logs?limit=5', undefined, await adminToken(runtime)))
    const logs = await adminResponse.json() as Array<Record<string, unknown>>

    expect(partnerResponse.status).toBe(403)
    expect(adminResponse.status).toBe(200)
    expect(logs.some((item) => item.action === 'memo.shared')).toBe(true)
    expect(logs.some((item) => item.action === 'memo.created')).toBe(true)
  })

  it('returns runtime doctor report only to admins', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)

    const partnerResponse = await handleApiRequest(runtime, await jsonRequest('/api/admin/runtime-doctor', undefined, token))
    const adminResponse = await handleApiRequest(runtime, await jsonRequest('/api/admin/runtime-doctor', undefined, await adminToken(runtime)))
    const report = await adminResponse.json() as { ok: boolean; mode: string; checks: Array<{ name: string; ok: boolean; detail: string }> }

    expect(partnerResponse.status).toBe(403)
    expect(adminResponse.status).toBe(200)
    expect(report.ok).toBe(true)
    expect(report.mode).toBe('rehearsal')
    expect(report.checks[0]).toMatchObject({
      name: 'Rehearsal runtime configuration',
      ok: true,
    })
  })

  it('lets admins list partners and approve or reclassify partners', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)

    const partnerListDenied = await handleApiRequest(runtime, await jsonRequest('/api/admin/partners', undefined, token))
    const partnerList = await handleApiRequest(runtime, await jsonRequest('/api/admin/partners', undefined, await adminToken(runtime)))
    const create = await handleApiRequest(runtime, await jsonRequest('/api/admin/partners', {
      partnerName: '제로에너지컨설팅',
      email: 'zeb.partner@example.com',
      partnerType: '전략적 파트너',
    }, await adminToken(runtime)))
    const update = await handleApiRequest(runtime, await methodJsonRequest('PATCH', '/api/admin/partners/2', {
      partnerType: '우수 파트너',
      status: 'approved',
    }, await adminToken(runtime)))
    const approvedLogin = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'pending@partner.co.kr',
      password: 'thekie-partner',
    }))

    expect(partnerListDenied.status).toBe(403)
    expect(partnerList.status).toBe(200)
    const partners = await readJson(partnerList) as unknown as Array<{ email: string; password?: string }>
    expect(partners.map((partner) => partner.email)).toContain('pending@partner.co.kr')
    expect(partners.some((partner) => 'password' in partner)).toBe(false)
    expect(create.status).toBe(201)
    const createdPartner = await readJson(create) as unknown as { partnerName: string; status: string; password?: string }
    expect(createdPartner).toMatchObject({
      partnerName: '제로에너지컨설팅',
      status: 'pending',
    })
    expect('password' in createdPartner).toBe(false)
    expect(update.status).toBe(200)
    const updatedPartner = await readJson(update) as unknown as { id: number; partnerType: string; status: string; password?: string }
    expect(updatedPartner).toMatchObject({
      id: 2,
      partnerType: '우수 파트너',
      status: 'approved',
    })
    expect('password' in updatedPartner).toBe(false)
    expect(approvedLogin.status).toBe(200)
    expect(runtime.auditLogs.at(-1)?.action).toBe('session.created')
    expect(runtime.auditLogs.some((log) => log.action === 'partner.updated')).toBe(true)
  })

  it('lets admins reset partner passwords and queues a reset email', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)

    const partnerReset = await handleApiRequest(runtime, await jsonRequest('/api/admin/partners/1/reset-password', {}, token))
    const adminReset = await handleApiRequest(runtime, await jsonRequest('/api/admin/partners/1/reset-password', {}, await adminToken(runtime)))
    const body = await readJson(adminReset)
    const temporaryPassword = String(body.temporaryPassword)
    const oldLogin = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const newLogin = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: temporaryPassword,
    }))

    expect(partnerReset.status).toBe(403)
    expect(adminReset.status).toBe(200)
    expect(body.partner).toMatchObject({ id: 1, email: 'partner@greenc.co.kr' })
    expect(JSON.stringify(body.partner)).not.toContain('password')
    expect(temporaryPassword).toMatch(/^thekie-/)
    expect(oldLogin.status).toBe(401)
    expect(newLogin.status).toBe(200)
    expect(runtime.emailOutbox.at(-1)).toMatchObject({
      template: 'partner.password_reset',
      to: 'partner@greenc.co.kr',
      sendStatus: 'pending',
    })
  })

  it('converts shared memos into admin sales opportunities once', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const create = await handleApiRequest(runtime, await jsonRequest('/api/memos', {
      body: 'OO공장 전기요금이 높고 스마트미터 상담 희망. 담당자는 김부장.',
    }, token))
    const memoId = Number((await readJson(create)).id)
    await handleApiRequest(runtime, await jsonRequest(`/api/memos/${memoId}/share`, {}, token))

    const partnerConvert = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memoId}/convert-to-opportunity`, {
      priority: '높음',
      internalNote: '이번 주 전화 필요',
    }, token))
    const convert = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memoId}/convert-to-opportunity`, {
      priority: '높음',
      internalNote: '이번 주 전화 필요',
    }, await adminToken(runtime)))
    const repeatConvert = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memoId}/convert-to-opportunity`, {
      priority: '보통',
      internalNote: '중복 클릭',
    }, await adminToken(runtime)))
    const list = await handleApiRequest(runtime, await jsonRequest('/api/admin/opportunities', undefined, await adminToken(runtime)))
    const opportunity = await readJson(convert)
    const repeated = await readJson(repeatConvert)
    const opportunities = await list.json() as Array<Record<string, unknown>>

    expect(partnerConvert.status).toBe(403)
    expect(convert.status).toBe(201)
    expect(opportunity.sourceMemoId).toBe(memoId)
    expect(opportunity.partnerName).toBe('그린컨설팅')
    expect(opportunity.stage).toBe('상담 예정')
    expect(opportunity.priority).toBe('높음')
    expect(repeatConvert.status).toBe(200)
    expect(repeated.id).toBe(opportunity.id)
    expect(opportunities).toHaveLength(1)
    expect(runtime.auditLogs).toContainEqual(expect.objectContaining({
      action: 'opportunity.converted_from_memo',
      targetType: 'opportunity',
      targetId: opportunity.id,
    }))
  })

  it('lets admins update sales opportunity stage and priority', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const create = await handleApiRequest(runtime, await jsonRequest('/api/memos', {
      body: 'OO공장 스마트미터 영업기회. 담당자는 김부장.',
    }, token))
    const memoId = Number((await readJson(create)).id)
    await handleApiRequest(runtime, await jsonRequest(`/api/memos/${memoId}/share`, {}, token))
    const convert = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memoId}/convert-to-opportunity`, {
      priority: '보통',
      internalNote: '첫 상담 필요',
    }, await adminToken(runtime)))
    const opportunity = await readJson(convert)

    const partnerUpdate = await handleApiRequest(runtime, await methodJsonRequest('PATCH', `/api/admin/opportunities/${opportunity.id}`, {
      stage: '계약',
      priority: '높음',
      internalNote: '파트너가 수정하면 안 됨',
    }, token))
    const adminUpdate = await handleApiRequest(runtime, await methodJsonRequest('PATCH', `/api/admin/opportunities/${opportunity.id}`, {
      stage: '제안 진행',
      priority: '높음',
      internalNote: '제안서 발송',
    }, await adminToken(runtime)))
    const updated = await readJson(adminUpdate)

    expect(partnerUpdate.status).toBe(403)
    expect(adminUpdate.status).toBe(200)
    expect(updated).toMatchObject({
      id: opportunity.id,
      stage: '제안 진행',
      priority: '높음',
      internalNote: '제안서 발송',
    })
    expect(runtime.auditLogs.at(-1)).toMatchObject({
      action: 'opportunity.updated',
      targetType: 'opportunity',
      targetId: opportunity.id,
    })
  })

  it('lets admins directly create a partner sales opportunity through API routes', async () => {
    const runtime = createProductionRuntime()
    const admin = await adminToken(runtime)
    const partner = await partnerToken(runtime)

    const create = await handleApiRequest(runtime, await jsonRequest('/api/admin/opportunities', {
      partnerId: 1,
      title: '국방부 시설 EMS 교체 제안',
      sourceBody: '국방부 시설 EMS 교체 제안. 입찰 전, 담당부서 시설팀.',
      priority: '높음',
      localGovernment: '계룡시',
      ownerDepartment: '시설팀',
      contactPerson: '최담당',
      certificationType: '해당없음',
      budgetRange: '5억 이상',
      procurementChannel: '조달청',
      ministry: '국방부',
      bidStatus: '입찰 전',
      projectStartDate: '2026-08-01',
      projectEndDate: '2026-12-20',
      expectedCloseDate: '2026-07-20',
      dealAmountKrw: 520_000_000,
      winProbability: 60,
      internalNote: '관리자 직접 등록',
    }, admin))
    const opportunity = await readJson(create)
    const partnerList = await handleApiRequest(runtime, await jsonRequest('/api/opportunities', undefined, partner))
    const partnerOpportunities = await partnerList.json() as Array<Record<string, unknown>>

    expect(create.status).toBe(201)
    expect(opportunity).toMatchObject({
      title: '국방부 시설 EMS 교체 제안',
      partnerName: '그린컨설팅',
      ministry: '국방부',
      procurementChannel: '조달청',
      dealAmountKrw: 520_000_000,
      winProbability: 60,
    })
    expect(partnerOpportunities.map((item) => item.id)).toContain(opportunity.id)
  })

  it('converts shared memos into admin ZEB cases with missing-input review state', async () => {
    const runtime = createProductionRuntime()
    const login = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const token = String((await readJson(login)).token)
    const create = await handleApiRequest(runtime, await jsonRequest('/api/memos', {
      body: '서울 강서구 공장 고객이 ZEB 가능 여부를 알고 싶어함. 연면적과 도면은 아직 없음.',
    }, token))
    const memoId = Number((await readJson(create)).id)
    await handleApiRequest(runtime, await jsonRequest(`/api/memos/${memoId}/share`, {}, token))

    const partnerConvert = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memoId}/convert-to-zeb`, {
      address: '서울 강서구',
      buildingUse: '공장',
      buildingType: '기축 리모델링',
    }, token))
    const convert = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memoId}/convert-to-zeb`, {
      address: '서울 강서구',
      buildingUse: '공장',
      buildingType: '기축 리모델링',
    }, await adminToken(runtime)))
    const repeatConvert = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memoId}/convert-to-zeb`, {
      address: '다른 주소',
      buildingUse: '업무시설',
    }, await adminToken(runtime)))
    const adminList = await handleApiRequest(runtime, await jsonRequest('/api/admin/zeb-cases', undefined, await adminToken(runtime)))
    const zeb = await readJson(convert)
    const repeated = await readJson(repeatConvert)
    const cases = await adminList.json() as Array<Record<string, unknown>>

    expect(partnerConvert.status).toBe(403)
    expect(convert.status).toBe(201)
    expect(zeb.sourceMemoId).toBe(memoId)
    expect(zeb.status).toBe('보완 필요')
    expect(zeb.missing).toContain('연면적')
    expect(repeatConvert.status).toBe(200)
    expect(repeated.id).toBe(zeb.id)
    expect(cases).toHaveLength(1)
    expect(cases[0].partnerName).toBe('그린컨설팅')
    expect(runtime.auditLogs).toContainEqual(expect.objectContaining({
      action: 'zeb_case.converted_from_memo',
      targetType: 'zeb_case',
      targetId: zeb.id,
    }))
  })

  it('exposes partner opportunity board flow and admin response/status routes', async () => {
    const runtime = createProductionRuntime()
    const partnerLogin = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'thekie-partner',
    }))
    const adminLogin = await handleApiRequest(runtime, await jsonRequest('/api/admin/auth/login', {
      email: 'admin@thekie.co.kr',
      password: 'thekie-admin',
    }))
    const partnerToken = String((await readJson(partnerLogin)).token)
    const adminToken = String((await readJson(adminLogin)).token)

    const memoCreate = await handleApiRequest(runtime, await jsonRequest('/api/memos', {
      body: 'OO공장 ZEB 인증 상담. 견적과 기술검토 동시 필요.',
    }, partnerToken))
    const memo = await readJson(memoCreate)
    await handleApiRequest(runtime, await jsonRequest(`/api/memos/${memo.id}/share`, {}, partnerToken))
    const opportunityCreate = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${memo.id}/convert-to-opportunity`, {
      priority: '높음',
      expectedCloseDate: '2026-07-31',
      winProbability: 55,
    }, adminToken))
    const opportunity = await readJson(opportunityCreate)
    const opportunityId = Number(opportunity.id)

    const partnerOpportunities = await handleApiRequest(runtime, await jsonRequest('/api/opportunities', undefined, partnerToken))
    const partnerOpportunity = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}`, undefined, partnerToken))
    const partnerOpportunityList = await partnerOpportunities.json() as Array<Record<string, unknown>>

    const memoBoardItem = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}/memos`, {
      title: '현장 미팅 메모',
      body: '담당자와 다음 주 현장 미팅 예정입니다.',
      chips: ['현장', 123, '미팅'],
    }, partnerToken))
    const createdMemoBoardItem = await readJson(memoBoardItem)
    const supportRequest = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}/support-requests`, {
      title: '견적 방향 요청',
      body: '고객 예산에 맞는 인증 범위와 견적 방향을 검토해주세요.',
      requestType: '견적 방향',
      requestedDueDate: '2026-07-05',
    }, partnerToken))
    const createdSupportRequest = await readJson(supportRequest)
    const progressResult = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}/progress-results`, {
      resultStatus: '견적제출',
      amountKrw: 120_000_000,
      expectedCloseDate: '2026-08-15',
      winProbability: 70,
      body: '1차 견적을 제출했고 고객 예산 검토 중입니다.',
    }, partnerToken))
    const createdProgressResult = await readJson(progressResult)

    const adminBoardItemsBeforeResponse = await handleApiRequest(runtime, await jsonRequest(`/api/admin/opportunities/${opportunityId}/board-items`, undefined, adminToken))
    const adminItemsBefore = await adminBoardItemsBeforeResponse.json() as Array<Record<string, unknown>>
    const inboxBeforeResponse = await handleApiRequest(runtime, await jsonRequest('/api/admin/board-inbox', undefined, adminToken))
    const inboxItemsBefore = await inboxBeforeResponse.json() as Array<Record<string, unknown>>
    const adminResponse = await handleApiRequest(runtime, await jsonRequest(`/api/admin/opportunities/${opportunityId}/responses`, {
      parentBoardItemId: createdSupportRequest.id,
      body: '인증 범위는 예비인증 우선으로 견적 방향을 잡아주세요.',
      visibility: 'partner_visible',
    }, adminToken))
    const createdAdminResponse = await readJson(adminResponse)
    const adminBoardItemsAfterResponse = await handleApiRequest(runtime, await jsonRequest(`/api/admin/opportunities/${opportunityId}/board-items`, undefined, adminToken))
    const adminItemsAfterResponse = await adminBoardItemsAfterResponse.json() as Array<Record<string, unknown>>
    const partnerAck = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}/board-items/${createdAdminResponse.id}/ack`, {}, partnerToken))
    const createdAck = await readJson(partnerAck)
    const repeatedPartnerAck = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}/board-items/${createdAdminResponse.id}/ack`, {}, partnerToken))
    const repeatedAck = await readJson(repeatedPartnerAck)
    const adminBoardItemsAfterAck = await handleApiRequest(runtime, await jsonRequest(`/api/admin/opportunities/${opportunityId}/board-items`, undefined, adminToken))
    const adminItemsAfterAck = await adminBoardItemsAfterAck.json() as Array<Record<string, unknown>>
    const statusPatch = await handleApiRequest(runtime, await methodJsonRequest('PATCH', `/api/admin/board-items/${createdSupportRequest.id}/status`, {
      status: '답변완료',
      internalNote: '기술팀 검토 완료',
    }, adminToken))
    const updatedSupportRequest = await readJson(statusPatch)
    const adminBoardItemsAfterStatus = await handleApiRequest(runtime, await jsonRequest(`/api/admin/opportunities/${opportunityId}/board-items`, undefined, adminToken))
    const adminItemsAfter = await adminBoardItemsAfterStatus.json() as Array<Record<string, unknown>>
    const inboxAfterAck = await handleApiRequest(runtime, await jsonRequest('/api/admin/board-inbox', undefined, adminToken))
    const inboxItemsAfterAck = await inboxAfterAck.json() as Array<Record<string, unknown>>
    const partnerBoardItems = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}/board-items`, undefined, partnerToken))
    const partnerItems = await partnerBoardItems.json() as Array<Record<string, unknown>>
    const partnerBoardSummaries = await handleApiRequest(runtime, await jsonRequest('/api/opportunities/board-summaries', undefined, partnerToken))
    const partnerSummaries = await partnerBoardSummaries.json() as Array<Record<string, unknown>>

    await handleApiRequest(runtime, await jsonRequest('/api/admin/partners', {
      partnerName: '무관 파트너',
      email: 'other.partner@example.com',
      partnerType: '영업 파트너',
      status: 'approved',
      password: 'thekie-partner',
    }, adminToken))
    const otherPartnerLogin = await handleApiRequest(runtime, await jsonRequest('/api/auth/login', {
      email: 'other.partner@example.com',
      password: 'thekie-partner',
    }))
    const otherPartnerToken = String((await readJson(otherPartnerLogin)).token)
    const otherMemoCreate = await handleApiRequest(runtime, await jsonRequest('/api/memos', {
      body: '무관 파트너 전용 영업건',
    }, otherPartnerToken))
    const otherMemo = await readJson(otherMemoCreate)
    await handleApiRequest(runtime, await jsonRequest(`/api/memos/${otherMemo.id}/share`, {}, otherPartnerToken))
    const otherOpportunityCreate = await handleApiRequest(runtime, await jsonRequest(`/api/admin/memos/${otherMemo.id}/convert-to-opportunity`, {}, adminToken))
    const otherOpportunity = await readJson(otherOpportunityCreate)
    const partnerOpportunitiesAfterOtherCreate = await handleApiRequest(runtime, await jsonRequest('/api/opportunities', undefined, partnerToken))
    const partnerOpportunityListAfterOtherCreate = await partnerOpportunitiesAfterOtherCreate.json() as Array<Record<string, unknown>>
    const unassignedAccess = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}`, undefined, otherPartnerToken))
    const unassignedBoardList = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}/board-items`, undefined, otherPartnerToken))
    const unassignedMemoPost = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}/memos`, {
      body: '무관 파트너 메모',
    }, otherPartnerToken))
    const unassignedSupportPost = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}/support-requests`, {
      title: '무관 요청',
      body: '접근되면 안 됩니다.',
    }, otherPartnerToken))
    const unassignedProgressPost = await handleApiRequest(runtime, await jsonRequest(`/api/opportunities/${opportunityId}/progress-results`, {
      resultStatus: '상담중',
      body: '접근되면 안 됩니다.',
    }, otherPartnerToken))
    const unassignedBody = await readJson(unassignedAccess)

    expect(opportunityCreate.status).toBe(201)
    expect(partnerOpportunities.status).toBe(200)
    expect(partnerOpportunity.status).toBe(200)
    expect(partnerOpportunityList.map((item) => item.id)).toContain(opportunityId)
    expect(partnerOpportunityListAfterOtherCreate.map((item) => item.id)).toContain(opportunityId)
    expect(partnerOpportunityListAfterOtherCreate.map((item) => item.id)).not.toContain(otherOpportunity.id)
    expect(await readJson(partnerOpportunity)).toMatchObject({ id: opportunityId, assignedPartnerIds: [1] })
    expect(memoBoardItem.status).toBe(201)
    expect(createdMemoBoardItem).toMatchObject({
      type: 'sales_memo',
      title: '현장 미팅 메모',
      chips: ['현장', '미팅'],
    })
    expect(supportRequest.status).toBe(201)
    expect(createdSupportRequest).toMatchObject({
      type: 'support_request',
      requestType: '견적 방향',
      supportStatus: '접수',
    })
    expect(progressResult.status).toBe(201)
    expect(createdProgressResult).toMatchObject({
      type: 'progress_result',
      resultStatus: '견적제출',
      amountKrw: 120_000_000,
    })
    expect(adminItemsBefore.map((item) => item.id)).toEqual(expect.arrayContaining([
      createdMemoBoardItem.id,
      createdSupportRequest.id,
      createdProgressResult.id,
    ]))
    expect(inboxBeforeResponse.status).toBe(200)
    expect(inboxItemsBefore[0]).toMatchObject({
      boardItemId: createdSupportRequest.id,
      status: '미답변',
      responseCount: 0,
    })
    expect(adminResponse.status).toBe(201)
    expect(createdAdminResponse).toMatchObject({
      type: 'admin_response',
      parentBoardItemId: createdSupportRequest.id,
      visibility: 'partner_visible',
    })
    expect(adminItemsAfterResponse.find((item) => item.id === createdSupportRequest.id)).toMatchObject({
      supportStatus: '답변중',
    })
    expect(partnerAck.status).toBe(201)
    expect(createdAck).toMatchObject({
      type: 'status_change',
      title: 'THEKIE 답변 확인',
      parentBoardItemId: createdAdminResponse.id,
    })
    expect(repeatedAck.id).toBe(createdAck.id)
    expect(adminItemsAfterAck.find((item) => item.id === createdSupportRequest.id)).toMatchObject({
      supportStatus: '답변완료',
    })
    expect(inboxAfterAck.status).toBe(200)
    expect(inboxItemsAfterAck[0]).toMatchObject({
      boardItemId: createdSupportRequest.id,
      status: '확인완료',
      responseCount: 1,
      acknowledged: true,
    })
    expect(runtime.emailOutbox.map((item) => item.template)).toEqual(expect.arrayContaining([
      'board.support_requested',
      'board.admin_responded',
      'board.partner_acknowledged',
    ]))
    expect(statusPatch.status).toBe(200)
    expect(updatedSupportRequest.supportStatus).toBe('답변완료')
    expect(adminItemsAfter.some((item) => item.type === 'internal_note' && item.parentBoardItemId === createdSupportRequest.id)).toBe(true)
    expect(adminItemsAfter.some((item) => item.id === createdAck.id)).toBe(true)
    expect(partnerItems.some((item) => item.id === createdAdminResponse.id)).toBe(true)
    expect(partnerItems.some((item) => item.id === createdAck.id)).toBe(true)
    expect(partnerItems.some((item) => item.type === 'internal_note')).toBe(false)
    expect(partnerBoardSummaries.status).toBe(200)
    expect(partnerSummaries[0]).toMatchObject({
      opportunityId,
      supportRequestCount: 1,
      adminResponseCount: 1,
      unacknowledgedAdminResponseCount: 0,
      latestTitle: 'THEKIE 답변 확인',
    })
    expect(unassignedAccess.status).toBe(403)
    expect(unassignedBoardList.status).toBe(403)
    expect(unassignedMemoPost.status).toBe(403)
    expect(unassignedSupportPost.status).toBe(403)
    expect(unassignedProgressPost.status).toBe(403)
    expect(String(unassignedBody.error)).toContain('배정된 영업기회만 조회할 수 있습니다.')
  })
})
