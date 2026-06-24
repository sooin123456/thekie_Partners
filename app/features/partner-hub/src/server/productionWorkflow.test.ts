import { describe, expect, it } from 'vitest'
import {
  acknowledgeAdminResponseForSession,
  addMemoCommentForSession,
  changeSupportRequestStatusForAdmin,
  changeSharedMemoStatus,
  createAdminResponseBoardItemForAdmin,
  createMaterialForAdmin,
  createMemoForSession,
  createNewsForAdmin,
  createOpportunityForAdmin,
  createPartnerRequestForSession,
  createPartnerForAdmin,
  createProductionRuntime,
  createProgressResultBoardItemForSession,
  createSalesMemoBoardItemForSession,
  createSupportRequestBoardItemForSession,
  createZebCaseForSession,
  convertMemoToOpportunityForAdmin,
  convertMemoToZebCaseForAdmin,
  getOpportunityForPartner,
  getPartnerProfileForSession,
  listAdminBoardInboxForAdmin,
  listBoardItemsForOpportunity,
  listOpportunitiesForPartner,
  listPartnerOpportunityBoardSummariesForSession,
  listPartnerRequestsForAdmin,
  listPublishedMaterials,
  listPublishedNews,
  listEmailOutboxForAdmin,
  listPartnersForAdmin,
  loginAdmin,
  loginApprovedPartner,
  registerFileForReview,
  resetPartnerPasswordForAdmin,
  setFileScanStatus,
  shareMemoForReview,
  setMaterialPublished,
  setNewsPublished,
  toPartnerZebResult,
  updateMaterialForAdmin,
  updateMemoForSession,
  updateNewsForAdmin,
  updateOpportunityForAdmin,
  updatePartnerForAdmin,
} from './productionWorkflow'

describe('production workflow core', () => {
  it('allows only approved partners to sign in', () => {
    const runtime = createProductionRuntime()

    const result = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const denied = loginApprovedPartner(runtime, 'pending@partner.co.kr', 'thekie-partner')

    expect(result.ok).toBe(true)
    expect(result.session?.role).toBe('partner')
    expect(denied.ok).toBe(false)
    expect(denied.reason).toBe('승인된 파트너 계정만 로그인할 수 있습니다.')
  })

  it('allows only active THEKIE admins to sign in', () => {
    const runtime = createProductionRuntime()

    const result = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const denied = loginAdmin(runtime, 'disabled.admin@thekie.co.kr', 'thekie-admin')

    expect(result.ok).toBe(true)
    expect(result.session?.role).toBe('admin')
    expect(result.session?.id).toMatch(/^admin-session-999-/)
    expect(denied.ok).toBe(false)
    expect(denied.reason).toBe('활성 관리자 계정만 로그인할 수 있습니다.')
    expect(runtime.auditLogs.at(-1)?.action).toBe('admin_session.denied')
  })

  it('creates private partner memos before THEKIE sharing', () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')

    const memo = createMemoForSession(runtime, login.session!, 'OO공장 전기요금 높음. 설비별 계측 관심.')

    expect(memo.shared).toBe(false)
    expect(memo.status).toBe('내 메모')
    expect(memo.originalBody).toBe('OO공장 전기요금 높음. 설비별 계측 관심.')
    expect(memo.aiSummary).toContain('EMS/계측 상담')
    expect(memo.versions).toHaveLength(1)
    expect(memo.versions[0].event).toBe('created')
    expect(runtime.auditLogs.at(-1)?.action).toBe('memo.created')
  })

  it('shares a memo into admin review and queues an email notification', () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, login.session!, 'OO빌딩 ZEB 가능성 문의. 주소 미정.')

    const sharedMemo = shareMemoForReview(runtime, login.session!, memo.id)

    expect(sharedMemo.status).toBe('접수됨')
    expect(sharedMemo.sharedAt).toContain('오늘')
    expect(sharedMemo.originalBody).toBe('OO빌딩 ZEB 가능성 문의. 주소 미정.')
    expect(sharedMemo.aiSummary).toContain('요약')
    expect(sharedMemo.versions.at(-1)?.event).toBe('shared')
    expect(sharedMemo.versions.at(-1)?.version).toBe(2)
    expect(runtime.emailOutbox.at(-1)?.template).toBe('memo.shared')
    expect(runtime.auditLogs.at(-1)?.action).toBe('memo.shared')
  })

  it('lets partners edit their own memo while preserving version history', () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const memo = createMemoForSession(runtime, login.session!, 'OO공장 전기요금 높음. 담당자 김부장.')

    const updated = updateMemoForSession(runtime, login.session!, memo.id, 'OO공장 전기요금 높음. 담당자 김부장. ZEB도 관심 있음.')

    expect(updated.id).toBe(memo.id)
    expect(updated.originalBody).toContain('ZEB도 관심')
    expect(updated.aiSummary).toContain('ZEB')
    expect(updated.versions).toHaveLength(2)
    expect(updated.versions.at(-1)).toMatchObject({
      version: 2,
      event: 'edited',
      actor: '그린컨설팅',
    })
    expect(runtime.auditLogs.at(-1)).toMatchObject({
      action: 'memo.updated',
      targetType: 'memo',
      targetId: memo.id,
    })
    expect(() => updateMemoForSession(runtime, admin.session!, memo.id, '관리자가 파트너 메모를 직접 수정')).toThrow('파트너 세션이 필요합니다.')
  })

  it('lets admins create and publish material/news while partners see only published content', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')

    const material = createMaterialForAdmin(runtime, admin.session!, {
      title: '고객 미팅용 ZEB 체크리스트',
      type: '고객 설명용',
      desc: '아무것도 모르는 영업 파트너도 고객에게 설명할 수 있는 체크리스트',
      published: false,
    })
    const news = createNewsForAdmin(runtime, admin.session!, {
      title: 'ZEB 원격검침 증빙 강화',
      meta: '정책 업데이트',
      published: true,
    })

    expect(listPublishedMaterials(runtime)).toEqual([])
    expect(listPublishedNews(runtime)[0].title).toBe('ZEB 원격검침 증빙 강화')

    setMaterialPublished(runtime, admin.session!, material.id, true)
    setNewsPublished(runtime, admin.session!, news.id, false)
    const updatedMaterial = updateMaterialForAdmin(runtime, admin.session!, material.id, {
      title: '수정된 ZEB 상담 체크리스트',
      desc: '고객 상담 전 확인할 항목',
    })
    const updatedNews = updateNewsForAdmin(runtime, admin.session!, news.id, {
      title: '수정된 ZEB 정책 공지',
      meta: '정책 정정',
    })

    expect(listPublishedMaterials(runtime)[0].title).toBe('수정된 ZEB 상담 체크리스트')
    expect(listPublishedNews(runtime)).toEqual([])
    expect(updatedMaterial.desc).toBe('고객 상담 전 확인할 항목')
    expect(updatedNews.meta).toBe('정책 정정')
    expect(runtime.auditLogs.at(-1)).toMatchObject({
      action: 'news.updated',
      targetType: 'news',
      targetId: news.id,
    })
  })

  it('turns news into a partner content board with detail fields and pinned ordering', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')

    const normal = createNewsForAdmin(runtime, admin.session!, {
      title: '스마트미터 기반 고객 상담 사례',
      meta: '사례',
      category: '사례',
      excerpt: '영업 파트너가 고객에게 바로 설명할 수 있는 사례 요약',
      body: '전기요금 고지서와 설비별 계측 여부를 확인한 뒤 EMS 제안으로 이어진 사례입니다.',
      pinned: false,
      published: true,
    })
    const pinned = createNewsForAdmin(runtime, admin.session!, {
      title: 'ZEB 검토 접수 전 필수자료 안내',
      meta: '공지',
      category: '공지',
      excerpt: '주소, 용도, 연면적, 층수, 에너지 자료를 먼저 확인합니다.',
      body: '파트너는 고객 상담 전 기본정보와 도면/고지서 보유 여부를 메모함에 남겨주세요.',
      pinned: true,
      published: true,
    })

    const board = listPublishedNews(runtime)

    expect(board.map((item) => item.id)).toEqual([pinned.id, normal.id])
    expect(board[0]).toMatchObject({
      title: 'ZEB 검토 접수 전 필수자료 안내',
      category: '공지',
      pinned: true,
      excerpt: '주소, 용도, 연면적, 층수, 에너지 자료를 먼저 확인합니다.',
    })
    expect(board[1].body).toContain('EMS 제안')
  })

  it('shows a partner profile summary with type-based benefit guidance', () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')

    const profile = getPartnerProfileForSession(runtime, login.session!)

    expect(profile).toMatchObject({
      partnerName: '그린컨설팅',
      partnerType: '영업 파트너',
      status: 'approved',
      benefitSummary: '고객 소개와 메모 공유 성과를 기준으로 리워드 후보가 누적됩니다.',
    })
    expect(profile.recommendedActions).toContain('고객 상담 메모를 먼저 작성하고 THEKIE에 공유')
  })

  it('converts simple partner requests into shared memos and admin-reviewable requests', () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')

    const request = createPartnerRequestForSession(runtime, login.session!, {
      kind: '고객 소개',
      title: 'OO공장 EMS 상담 연결',
      body: '고객은 전기요금 절감과 설비별 사용량 확인에 관심이 있습니다.',
      customerName: 'OO공장',
    })
    const adminRequests = listPartnerRequestsForAdmin(runtime, admin.session!)

    expect(request).toMatchObject({
      kind: '고객 소개',
      title: 'OO공장 EMS 상담 연결',
      status: '접수됨',
      sourceMemoId: 1,
    })
    expect(runtime.memos[0]).toMatchObject({
      id: 1,
      shared: true,
      status: '접수됨',
      partner: '그린컨설팅',
    })
    expect(runtime.emailOutbox.at(-1)).toMatchObject({
      to: 'admin@thekie.co.kr',
      template: 'partner.request_submitted',
      subject: '[THEKIE] 파트너 문의가 접수되었습니다',
    })
    expect(adminRequests[0].title).toBe('OO공장 EMS 상담 연결')
  })

  it('accepts partner support requests as shared memo conversations', () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')

    const request = createPartnerRequestForSession(runtime, login.session!, {
      kind: '지원 요청',
      title: '교육청 예비인증 지원 가능 여부',
      body: '담당자가 예비인증인지 본인증인지 헷갈려 해서 THEKIE 답변이 필요합니다.',
      customerName: 'OO교육청',
    })

    expect(request).toMatchObject({
      kind: '지원 요청',
      customerName: 'OO교육청',
      status: '접수됨',
    })
    expect(runtime.memos[0].comments.at(-1)?.body).toContain('접수')
  })

  it('lets admins list partners and update partner type or approval status', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')

    const partnerList = listPartnersForAdmin(runtime, admin.session!)
    const updated = updatePartnerForAdmin(runtime, admin.session!, 2, {
      partnerType: '우수 파트너',
      status: 'approved',
    })

    expect(partnerList.map((item) => item.email)).toContain('pending@partner.co.kr')
    expect(partnerList.some((item) => 'password' in item)).toBe(false)
    expect(() => listPartnersForAdmin(runtime, partner.session!)).toThrow('관리자 세션이 필요합니다.')
    expect(updated).toMatchObject({
      id: 2,
      partnerType: '우수 파트너',
      status: 'approved',
    })
    expect('password' in updated).toBe(false)
    expect(runtime.auditLogs.at(-1)).toMatchObject({
      action: 'partner.updated',
      targetType: 'partner',
      targetId: 2,
      metadata: { partnerType: '우수 파트너', status: 'approved' },
    })
  })

  it('lets admins create pending partner accounts with a temporary password', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')

    const created = createPartnerForAdmin(runtime, admin.session!, {
      partnerName: '제로에너지컨설팅',
      email: 'zeb.partner@example.com',
      partnerType: '전략적 파트너',
    })

    expect(created).toMatchObject({
      id: 3,
      partnerName: '제로에너지컨설팅',
      email: 'zeb.partner@example.com',
      partnerType: '전략적 파트너',
      status: 'pending',
    })
    expect('password' in created).toBe(false)
    expect(runtime.emailOutbox.at(-1)).toMatchObject({
      to: 'zeb.partner@example.com',
      template: 'partner.invited',
      subject: '[THEKIE] 파트너 포털 계정이 등록되었습니다',
      sendStatus: 'pending',
    })
    expect(() => createPartnerForAdmin(runtime, admin.session!, {
      partnerName: '중복 파트너',
      email: 'zeb.partner@example.com',
      partnerType: '영업 파트너',
    })).toThrow('이미 등록된 파트너 이메일입니다.')
    expect(runtime.auditLogs.find((log) => log.action === 'partner.created')).toMatchObject({
      action: 'partner.created',
      targetType: 'partner',
      targetId: 3,
    })
  })

  it('lets admins reset a partner password without exposing the new password in API views', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')

    const reset = resetPartnerPasswordForAdmin(runtime, admin.session!, 1)

    expect(reset.partner).toMatchObject({
      id: 1,
      email: 'partner@greenc.co.kr',
      status: 'approved',
    })
    expect('password' in reset.partner).toBe(false)
    expect(reset.temporaryPassword).toMatch(/^thekie-/)
    expect(loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').ok).toBe(false)
    expect(loginApprovedPartner(runtime, 'partner@greenc.co.kr', reset.temporaryPassword).ok).toBe(true)
    expect(runtime.emailOutbox.at(-1)).toMatchObject({
      to: 'partner@greenc.co.kr',
      template: 'partner.password_reset',
      subject: '[THEKIE] 파트너 포털 임시 비밀번호가 발급되었습니다',
      sendStatus: 'pending',
    })
    expect(runtime.auditLogs.find((log) => log.action === 'partner.password_reset')).toMatchObject({
      actorId: admin.session!.accountId,
      targetType: 'partner',
      targetId: 1,
    })
    expect(() => resetPartnerPasswordForAdmin(runtime, partner.session!, 1)).toThrow('관리자 세션이 필요합니다.')
  })

  it('lets admins inspect email outbox status without partner access', () => {
    const runtime = createProductionRuntime()
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const memo = createMemoForSession(runtime, partner.session!, 'OO공장 ZEB 검토 요청')
    shareMemoForReview(runtime, partner.session!, memo.id)
    createPartnerForAdmin(runtime, admin.session!, {
      partnerName: '제로에너지컨설팅',
      email: 'zeb.partner@example.com',
      partnerType: '전략적 파트너',
    })

    const outbox = listEmailOutboxForAdmin(runtime, admin.session!, 1)

    expect(outbox).toHaveLength(1)
    expect(outbox[0]).toMatchObject({
      to: 'zeb.partner@example.com',
      template: 'partner.invited',
      sendStatus: 'pending',
      attempts: 0,
    })
    expect(() => listEmailOutboxForAdmin(runtime, partner.session!)).toThrow('관리자 세션이 필요합니다.')
  })

  it('lets admins change partner-visible status without exposing internal details', () => {
    const runtime = createProductionRuntime()
    const partnerLogin = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, partnerLogin.session!, 'OO빌딩 ZEB 가능성 문의.')
    shareMemoForReview(runtime, partnerLogin.session!, memo.id)

    const updated = changeSharedMemoStatus(runtime, runtime.adminSession, memo.id, '제안 준비', '내부 산식 검토 완료')

    expect(updated.status).toBe('제안 준비')
    expect(updated.comments.at(-1)?.body).not.toContain('내부 산식')
    expect(runtime.auditLogs.at(-1)?.metadata.reason).toBe('내부 산식 검토 완료')
  })

  it('lets admins update sales opportunity stage, priority, and internal note', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, partner.session!, 'OO공장 스마트미터 고객 소개')
    shareMemoForReview(runtime, partner.session!, memo.id)
    const converted = convertMemoToOpportunityForAdmin(runtime, admin.session!, memo.id, {
      priority: '보통',
      internalNote: '초기 상담 예정',
      localGovernment: '서울시 강서구',
      ownerDepartment: '시설과',
      contactPerson: '김주무관',
      certificationType: '예비인증',
      budgetRange: '2억~3억',
      procurementChannel: '조달청',
      ministry: '국토부',
      bidStatus: '입찰 전',
      registeredAt: '2026-06-20',
      projectStartDate: '2026-07-01',
      projectEndDate: '2026-12-31',
      expectedCloseDate: '2026-08-15',
      dealAmountKrw: 250000000,
      winProbability: 65,
    }).opportunity

    const updated = updateOpportunityForAdmin(runtime, admin.session!, converted.id, {
      stage: '제안 진행',
      priority: '높음',
      internalNote: '견적서 초안 발송 완료',
      bidStatus: '입찰 후',
      expectedCloseDate: '2026-09-30',
      dealAmountKrw: 180000000,
      winProbability: 45,
    })

    expect(updated).toMatchObject({
      id: converted.id,
      stage: '제안 진행',
      priority: '높음',
      internalNote: '견적서 초안 발송 완료',
      localGovernment: '서울시 강서구',
      ownerDepartment: '시설과',
      contactPerson: '김주무관',
      certificationType: '예비인증',
      budgetRange: '2억~3억',
      procurementChannel: '조달청',
      ministry: '국토부',
      bidStatus: '입찰 후',
      registeredAt: '2026-06-20',
      daysSinceRegistered: 3,
      projectStartDate: '2026-07-01',
      projectEndDate: '2026-12-31',
      expectedCloseDate: '2026-09-30',
      dealAmountKrw: 180000000,
      winProbability: 45,
    })
    expect(runtime.opportunities[0]).toMatchObject({
      id: converted.id,
      stage: '제안 진행',
    })
    expect(runtime.auditLogs.at(-1)).toMatchObject({
      action: 'opportunity.updated',
      targetType: 'opportunity',
      targetId: converted.id,
      metadata: { stage: '제안 진행', priority: '높음' },
    })
    expect(() => updateOpportunityForAdmin(runtime, partner.session!, converted.id, { stage: '계약' })).toThrow('관리자 세션이 필요합니다.')
  })

  it('lets admins directly register a partner sales opportunity', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')

    const opportunity = createOpportunityForAdmin(runtime, admin.session!, {
      partnerId: 1,
      title: '성남시 공공청사 EMS 제안',
      sourceBody: '성남시 공공청사 EMS 제안. 담당부서 시설관리과. 입찰 전 예산 3억~5억.',
      priority: '높음',
      localGovernment: '성남시',
      ownerDepartment: '시설관리과',
      contactPerson: '박담당',
      certificationType: '해당없음',
      budgetRange: '3억~5억',
      procurementChannel: '조달청',
      ministry: '지자체',
      bidStatus: '입찰 전',
      projectStartDate: '2026-07-20',
      projectEndDate: '2026-12-15',
      expectedCloseDate: '2026-07-10',
      dealAmountKrw: 360000000,
      winProbability: 55,
      internalNote: '관리자 직접 등록',
    })
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')

    expect(opportunity).toMatchObject({
      title: '성남시 공공청사 EMS 제안',
      partnerName: '그린컨설팅',
      assignedPartnerIds: [1],
      localGovernment: '성남시',
      ownerDepartment: '시설관리과',
      contactPerson: '박담당',
      procurementChannel: '조달청',
      dealAmountKrw: 360000000,
      winProbability: 55,
    })
    expect(runtime.memos.find((memo) => memo.id === opportunity.sourceMemoId)).toMatchObject({
      title: '성남시 공공청사 EMS 제안',
      partnerId: 1,
      shared: true,
      status: '접수됨',
    })
    expect(listOpportunitiesForPartner(runtime, partner.session!).map((item) => item.id)).toContain(opportunity.id)
    expect(runtime.auditLogs).toContainEqual(expect.objectContaining({
      action: 'opportunity.created_by_admin',
      targetType: 'opportunity',
      targetId: opportunity.id,
    }))
  })

  it('assigned partner lists opportunities and creates sales memo/support request board items', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, partner.session!, 'OO공장 EMS 상담 영업기회')
    shareMemoForReview(runtime, partner.session!, memo.id)
    const opportunity = convertMemoToOpportunityForAdmin(runtime, admin.session!, memo.id, {
      dealAmountKrw: 120000000,
      winProbability: 30,
    }).opportunity

    const salesMemo = createSalesMemoBoardItemForSession(runtime, partner.session!, opportunity.id, {
      title: '첫 상담 메모',
      body: '고객은 설비별 사용량 확인과 ZEB 가능성을 같이 검토하고 싶어 합니다.',
      chips: ['EMS', 'ZEB'],
    })
    const supportRequest = createSupportRequestBoardItemForSession(runtime, partner.session!, opportunity.id, {
      title: '예비인증 자료 확인 요청',
      body: '도면 목록과 에너지 자료 중 무엇을 먼저 받아야 하는지 확인이 필요합니다.',
      requestType: '자료 요청',
      requestedDueDate: '2026-06-30',
    })

    expect(listOpportunitiesForPartner(runtime, partner.session!).map((item) => item.id)).toEqual([opportunity.id])
    expect(salesMemo).toMatchObject({
      opportunityId: opportunity.id,
      partnerId: partner.session!.partnerId,
      type: 'sales_memo',
      visibility: 'partner_visible',
      title: '첫 상담 메모',
      chips: ['EMS', 'ZEB'],
    })
    expect(supportRequest).toMatchObject({
      type: 'support_request',
      supportStatus: '접수',
      requestType: '자료 요청',
      requestedDueDate: '2026-06-30',
    })
    expect(listBoardItemsForOpportunity(runtime, partner.session!, opportunity.id).map((item) => item.id)).toEqual([supportRequest.id, salesMemo.id])
    expect(runtime.emailOutbox.at(-1)).toMatchObject({
      to: runtime.adminSession.email,
      template: 'board.support_requested',
      subject: '[THEKIE] 파트너 보드 지원 요청이 접수되었습니다',
    })
    expect(runtime.auditLogs.at(-1)).toMatchObject({
      action: 'board_item.created',
      targetType: 'board_item',
      targetId: supportRequest.id,
    })
    expect(() => createSalesMemoBoardItemForSession(runtime, partner.session!, opportunity.id, { body: '   ' })).toThrow('본문을 입력해주세요.')
  })

  it("unassigned partner cannot list or access another partner's opportunity", () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    updatePartnerForAdmin(runtime, admin.session!, 2, { status: 'approved' })
    const assignedPartner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const unassignedPartner = loginApprovedPartner(runtime, 'pending@partner.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, assignedPartner.session!, 'OO청 ZEB 검토 영업기회')
    shareMemoForReview(runtime, assignedPartner.session!, memo.id)
    const opportunity = convertMemoToOpportunityForAdmin(runtime, admin.session!, memo.id, {}).opportunity

    expect(listOpportunitiesForPartner(runtime, unassignedPartner.session!)).toEqual([])
    expect(() => getOpportunityForPartner(runtime, unassignedPartner.session!, opportunity.id)).toThrow('배정된 영업기회만 조회할 수 있습니다.')
    expect(() => listBoardItemsForOpportunity(runtime, unassignedPartner.session!, opportunity.id)).toThrow('배정된 영업기회만 조회할 수 있습니다.')
  })

  it('keeps partner board notes private between multiple assigned partners on the same opportunity', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const secondPartnerAccount = createPartnerForAdmin(runtime, admin.session!, {
      partnerName: '공동 파트너',
      email: 'co-partner@example.com',
      partnerType: '전략적 파트너',
      status: 'approved',
      password: 'co-pass',
    })
    const firstPartner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const secondPartner = loginApprovedPartner(runtime, secondPartnerAccount.email, 'co-pass')
    const memo = createMemoForSession(runtime, firstPartner.session!, '공동 배정 영업건')
    shareMemoForReview(runtime, firstPartner.session!, memo.id)
    const opportunity = convertMemoToOpportunityForAdmin(runtime, admin.session!, memo.id, {}).opportunity
    runtime.opportunities = runtime.opportunities.map((item) => (
      item.id === opportunity.id
        ? { ...item, assignedPartnerIds: [firstPartner.session!.partnerId!, secondPartner.session!.partnerId!] }
        : item
    ))

    const firstMemo = createSalesMemoBoardItemForSession(runtime, firstPartner.session!, opportunity.id, {
      title: '1파트너 비공개 영업 메모',
      body: '첫 번째 파트너만 작성한 고객 반응입니다.',
    })
    const secondMemo = createSalesMemoBoardItemForSession(runtime, secondPartner.session!, opportunity.id, {
      title: '2파트너 비공개 영업 메모',
      body: '두 번째 파트너만 작성한 현장 정보입니다.',
    })

    expect(listBoardItemsForOpportunity(runtime, firstPartner.session!, opportunity.id).map((item) => item.id)).toEqual([firstMemo.id])
    expect(listBoardItemsForOpportunity(runtime, secondPartner.session!, opportunity.id).map((item) => item.id)).toEqual([secondMemo.id])
    expect(listBoardItemsForOpportunity(runtime, admin.session!, opportunity.id).map((item) => item.id)).toEqual([secondMemo.id, firstMemo.id])
  })

  it('uses stable memo partner id when converting duplicate-name partner records', () => {
    const runtime = createProductionRuntime()
    const duplicateNamePartner = createPartnerForAdmin(runtime, runtime.adminSession, {
      partnerName: '그린컨설팅',
      email: 'duplicate.greenc@example.com',
      partnerType: '전략적 파트너',
      status: 'approved',
      password: 'duplicate-pass',
    })
    const duplicateLogin = loginApprovedPartner(runtime, duplicateNamePartner.email, 'duplicate-pass')
    const memo = createMemoForSession(runtime, duplicateLogin.session!, '동명이 파트너의 영업기회')
    shareMemoForReview(runtime, duplicateLogin.session!, memo.id)

    const opportunity = convertMemoToOpportunityForAdmin(runtime, runtime.adminSession, memo.id, {}).opportunity
    const zebCase = convertMemoToZebCaseForAdmin(runtime, runtime.adminSession, memo.id, {}).zebCase

    expect(opportunity.assignedPartnerIds).toEqual([duplicateNamePartner.id])
    expect(zebCase.partnerId).toBe(duplicateNamePartner.id)
  })

  it('admin answers support request and changes support status', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, partner.session!, 'OO센터 인증 문의')
    shareMemoForReview(runtime, partner.session!, memo.id)
    const opportunity = convertMemoToOpportunityForAdmin(runtime, admin.session!, memo.id, {}).opportunity
    const supportRequest = createSupportRequestBoardItemForSession(runtime, partner.session!, opportunity.id, {
      title: '인증 유형 확인',
      body: '이 건은 예비인증인지 본인증인지 확인 부탁드립니다.',
      requestedDueDate: '2026-06-25',
    })
    const inboxBeforeResponse = listAdminBoardInboxForAdmin(runtime, admin.session!)

    const response = createAdminResponseBoardItemForAdmin(runtime, admin.session!, opportunity.id, {
      parentBoardItemId: supportRequest.id,
      body: '현재 자료 기준으로는 예비인증 검토부터 진행하는 것이 적절합니다.',
    })
    const supportAfterResponse = listBoardItemsForOpportunity(runtime, admin.session!, opportunity.id).find((item) => item.id === supportRequest.id)
    const inboxBeforeAck = listAdminBoardInboxForAdmin(runtime, admin.session!)
    const updatedRequest = changeSupportRequestStatusForAdmin(runtime, admin.session!, supportRequest.id, '답변완료', '내부 검토 완료')
    const ack = acknowledgeAdminResponseForSession(runtime, partner.session!, opportunity.id, response.id)
    const duplicateAck = acknowledgeAdminResponseForSession(runtime, partner.session!, opportunity.id, response.id)
    const inboxAfterAck = listAdminBoardInboxForAdmin(runtime, admin.session!)

    expect(inboxBeforeResponse[0]).toMatchObject({
      boardItemId: supportRequest.id,
      opportunityId: opportunity.id,
      status: '미답변',
      responseCount: 0,
      acknowledged: false,
      requestedDueDate: supportRequest.requestedDueDate,
      dealAmountKrw: opportunity.dealAmountKrw,
      winProbability: opportunity.winProbability,
    })
    expect(response).toMatchObject({
      type: 'admin_response',
      parentBoardItemId: supportRequest.id,
      visibility: 'partner_visible',
      body: '현재 자료 기준으로는 예비인증 검토부터 진행하는 것이 적절합니다.',
    })
    expect(supportAfterResponse).toMatchObject({
      supportStatus: '답변중',
    })
    expect(inboxBeforeAck[0]).toMatchObject({
      boardItemId: supportRequest.id,
      status: '확인대기',
      responseCount: 1,
      acknowledged: false,
    })
    expect(runtime.emailOutbox.find((email) => email.template === 'board.admin_responded')).toMatchObject({
      to: partner.session!.email,
      template: 'board.admin_responded',
      subject: '[THEKIE] 지원 요청에 답변이 등록되었습니다',
    })
    expect(updatedRequest.supportStatus).toBe('답변완료')
    expect(ack).toMatchObject({
      type: 'status_change',
      title: 'THEKIE 답변 확인',
      parentBoardItemId: response.id,
      visibility: 'partner_visible',
    })
    expect(duplicateAck.id).toBe(ack.id)
    expect(inboxAfterAck[0]).toMatchObject({
      boardItemId: supportRequest.id,
      status: '확인완료',
      responseCount: 1,
      acknowledged: true,
    })
    expect(runtime.emailOutbox.at(-1)).toMatchObject({
      to: runtime.adminSession.email,
      template: 'board.partner_acknowledged',
      subject: '[THEKIE] 파트너가 답변을 확인했습니다',
    })
    expect(listBoardItemsForOpportunity(runtime, admin.session!, opportunity.id).map((item) => item.type)).toEqual(['status_change', 'internal_note', 'admin_response', 'support_request'])
    expect(listBoardItemsForOpportunity(runtime, partner.session!, opportunity.id).map((item) => item.type)).toEqual(['status_change', 'admin_response', 'support_request'])
    expect(runtime.auditLogs.at(-1)).toMatchObject({
      action: 'board_item.created',
      targetType: 'board_item',
      targetId: ack.id,
    })
  })

  it('partner acknowledgement completes the parent support request after admin response', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, partner.session!, 'OO공장 자료 요청')
    shareMemoForReview(runtime, partner.session!, memo.id)
    const opportunity = convertMemoToOpportunityForAdmin(runtime, admin.session!, memo.id, {}).opportunity
    const supportRequest = createSupportRequestBoardItemForSession(runtime, partner.session!, opportunity.id, {
      title: '고객 설명 자료 요청',
      body: '고객에게 보여줄 자료가 필요합니다.',
      requestType: '자료 요청',
    })
    const response = createAdminResponseBoardItemForAdmin(runtime, admin.session!, opportunity.id, {
      parentBoardItemId: supportRequest.id,
      body: '자료실에 고객 설명 자료를 올려두었습니다.',
    })

    expect(listBoardItemsForOpportunity(runtime, admin.session!, opportunity.id).find((item) => item.id === supportRequest.id)).toMatchObject({
      supportStatus: '답변중',
    })

    acknowledgeAdminResponseForSession(runtime, partner.session!, opportunity.id, response.id)

    expect(listBoardItemsForOpportunity(runtime, admin.session!, opportunity.id).find((item) => item.id === supportRequest.id)).toMatchObject({
      supportStatus: '답변완료',
    })
    expect(listAdminBoardInboxForAdmin(runtime, admin.session!)[0]).toMatchObject({
      boardItemId: supportRequest.id,
      status: '확인완료',
      acknowledged: true,
    })
  })

  it('summarizes partner opportunity board items with unacknowledged THEKIE responses', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, partner.session!, 'OO센터 인증 문의')
    shareMemoForReview(runtime, partner.session!, memo.id)
    const opportunity = convertMemoToOpportunityForAdmin(runtime, admin.session!, memo.id, {}).opportunity
    const supportRequest = createSupportRequestBoardItemForSession(runtime, partner.session!, opportunity.id, {
      title: '고객 설명 자료 요청',
      body: '고객에게 보여줄 자료가 필요합니다.',
    })
    const response = createAdminResponseBoardItemForAdmin(runtime, admin.session!, opportunity.id, {
      parentBoardItemId: supportRequest.id,
      body: 'EMS 소개서와 계량 포인트 체크리스트를 먼저 전달해주세요.',
    })

    expect(listPartnerOpportunityBoardSummariesForSession(runtime, partner.session!)).toEqual([{
      opportunityId: opportunity.id,
      totalCount: 2,
      supportRequestCount: 1,
      adminResponseCount: 1,
      unacknowledgedAdminResponseCount: 1,
      latestTitle: 'THEKIE 답변',
      latestCreatedAt: response.createdAt,
    }])

    acknowledgeAdminResponseForSession(runtime, partner.session!, opportunity.id, response.id)

    expect(listPartnerOpportunityBoardSummariesForSession(runtime, partner.session!)[0]).toMatchObject({
      opportunityId: opportunity.id,
      totalCount: 3,
      unacknowledgedAdminResponseCount: 0,
      latestTitle: 'THEKIE 답변 확인',
    })
  })

  it('progress result updates opportunity amount, stage, probability and close date', () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin')
    const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, partner.session!, 'OO시설 견적 제출 예정')
    shareMemoForReview(runtime, partner.session!, memo.id)
    const opportunity = convertMemoToOpportunityForAdmin(runtime, admin.session!, memo.id, {}).opportunity

    const result = createProgressResultBoardItemForSession(runtime, partner.session!, opportunity.id, {
      resultStatus: '견적제출',
      amountKrw: 123456789.9,
      expectedCloseDate: '2026-07-20',
      winProbability: 72.8,
      body: '1차 견적서를 제출했고 담당자가 예산 검토 중입니다.',
    })

    expect(result).toMatchObject({
      type: 'progress_result',
      resultStatus: '견적제출',
      amountKrw: 123456789,
      expectedCloseDate: '2026-07-20',
      winProbability: 72,
    })
    expect(runtime.opportunities[0]).toMatchObject({
      id: opportunity.id,
      stage: '견적 준비',
      dealAmountKrw: 123456789,
      expectedCloseDate: '2026-07-20',
      winProbability: 72,
    })
  })

  it('adds memo comments and queues email without leaking admin-only reasons', () => {
    const runtime = createProductionRuntime()
    const partnerLogin = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, partnerLogin.session!, 'OO빌딩 ZEB 가능성 문의.')
    shareMemoForReview(runtime, partnerLogin.session!, memo.id)

    const updated = addMemoCommentForSession(runtime, runtime.adminSession, memo.id, '주소와 도면을 추가로 요청해주세요.', '내부 기준표 확인 전')

    expect(updated.comments.at(-1)?.body).toBe('주소와 도면을 추가로 요청해주세요.')
    expect(JSON.stringify(updated)).not.toContain('내부 기준표')
    expect(runtime.emailOutbox.at(-1)?.template).toBe('memo.comment')
    expect(runtime.auditLogs.at(-1)?.metadata.internalNote).toBe('내부 기준표 확인 전')
  })

  it('blocks cross-partner memo sharing and comments', () => {
    const runtime = createProductionRuntime()
    updatePartnerForAdmin(runtime, runtime.adminSession, 2, { status: 'approved' })
    const owner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const other = loginApprovedPartner(runtime, 'pending@partner.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, owner.session!, '소유 파트너만 공유해야 하는 메모')

    expect(() => shareMemoForReview(runtime, other.session!, memo.id)).toThrow('본인 메모만 사용할 수 있습니다.')
    expect(() => addMemoCommentForSession(runtime, other.session!, memo.id, '다른 파트너 댓글')).toThrow('본인 메모만 사용할 수 있습니다.')
  })

  it('rejects unsafe files and registers allowed review files', () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const zebCase = createZebCaseForSession(runtime, login.session!, {
      address: '서울시 강서구',
      buildingUse: '공공업무시설',
      areaM2: 1200,
      floors: '지상 3층',
      buildingType: '기축',
    })

    const file = registerFileForReview(runtime, login.session!, {
      fileName: '건축개요.pdf',
      byteSize: 4_000_000,
      linkedType: 'zeb_case',
      linkedId: zebCase.id,
    })

    expect(file.scanStatus).toBe('queued')
    expect(() => registerFileForReview(runtime, login.session!, {
      fileName: 'script.exe',
      byteSize: 10_000,
      linkedType: 'memo',
      linkedId: 1,
    })).toThrow('허용되지 않는 파일 형식입니다.')
  })

  it('blocks partners from registering files on other partners targets', () => {
    const runtime = createProductionRuntime()
    updatePartnerForAdmin(runtime, runtime.adminSession, 2, { status: 'approved' })
    const owner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const other = loginApprovedPartner(runtime, 'pending@partner.co.kr', 'thekie-partner')
    const memo = createMemoForSession(runtime, owner.session!, '파일 권한 검증 메모')
    const zebCase = createZebCaseForSession(runtime, owner.session!, {
      address: '서울시 강서구',
      buildingUse: '공공업무시설',
      areaM2: 1200,
      floors: '지상 3층',
      buildingType: '기축',
    })

    expect(() => registerFileForReview(runtime, other.session!, {
      fileName: '타인메모.pdf',
      byteSize: 1000,
      linkedType: 'memo',
      linkedId: memo.id,
    })).toThrow('본인 메모만 사용할 수 있습니다.')
    expect(() => registerFileForReview(runtime, other.session!, {
      fileName: '타인검토.pdf',
      byteSize: 1000,
      linkedType: 'zeb_case',
      linkedId: zebCase.id,
    })).toThrow('본인 검토 파일만 등록할 수 있습니다.')
    expect(() => registerFileForReview(runtime, owner.session!, {
      fileName: '없는대상.pdf',
      byteSize: 1000,
      linkedType: 'zeb_case',
      linkedId: 9999,
    })).toThrow('검토 파일을 연결할 대상을 찾을 수 없습니다.')
  })

  it('lets admins mark scan result before download eligibility', () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')
    const zebCase = createZebCaseForSession(runtime, login.session!, {
      address: '서울시 강서구',
      buildingUse: '공공업무시설',
      areaM2: 1200,
      floors: '지상 3층',
      buildingType: '기축',
    })
    const file = registerFileForReview(runtime, login.session!, {
      fileName: '건축개요.pdf',
      byteSize: 4_000_000,
      linkedType: 'zeb_case',
      linkedId: zebCase.id,
      storageKey: 'review-files/demo.pdf',
      sha256: 'a'.repeat(64),
    })

    const cleanFile = setFileScanStatus(runtime, runtime.adminSession, file.id, 'clean', 'clamav-clean')
    const blockedFile = setFileScanStatus(runtime, runtime.adminSession, file.id, 'blocked', 'malware-signature')

    expect(cleanFile.scanStatus).toBe('clean')
    expect(blockedFile.scanStatus).toBe('blocked')
    expect(runtime.auditLogs.at(-1)?.action).toBe('file.scan_status_changed')
    expect(runtime.auditLogs.at(-1)?.metadata.reason).toBe('malware-signature')
  })

  it('keeps ZEB private calculation fields admin-only', () => {
    const runtime = createProductionRuntime()
    const login = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner')

    const zebCase = createZebCaseForSession(runtime, login.session!, {
      address: '서울시 강서구 공항대로',
      buildingUse: '공공업무시설',
      areaM2: 7800,
      floors: '지상 6층 / 지하 1층',
      buildingType: '기축 리모델링',
      primaryDemandKwhM2Year: 86,
      primaryProductionKwhM2Year: 42,
      hasEnergyManagementSystem: true,
    })
    const partnerResult = toPartnerZebResult(zebCase)

    expect(partnerResult.expectedGrade).toBe('예상 ZEB 4등급')
    partnerResult.missing.push('파트너 화면 임의 변경')
    expect(zebCase.missing).not.toContain('파트너 화면 임의 변경')
    expect(JSON.stringify(partnerResult)).not.toContain('공사비')
    expect(JSON.stringify(partnerResult)).not.toContain('42 / 86')
    expect(zebCase.privateFormula).toContain('42 / 86 × 100 = 48.8%')
  })
})
