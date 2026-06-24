import { describe, expect, it } from 'vitest'
import { createProductionRuntime } from '../server/productionWorkflow'
import { handleApiRequest } from '../server/httpApi'
import { createApiClient } from './apiClient'

describe('API client', () => {
  it('logs in, creates a memo, shares it, and creates a ZEB case through transport', async () => {
    const runtime = createProductionRuntime()
    const client = createApiClient({
      baseUrl: 'https://partner.thekie.test',
      transport: (request) => handleApiRequest(runtime, request, {
        fileBucket: {
          put: async ({ fileName }) => ({
            storageKey: `review-files/${fileName}`,
            sha256: 'b'.repeat(64),
          }),
          get: async () => new TextEncoder().encode('downloaded-file'),
        },
      }),
    })

    const session = await client.login('partner@greenc.co.kr', 'thekie-partner')
    const adminSession = await client.loginAdmin('admin@thekie.co.kr', 'thekie-admin')
    const validatedSession = await client.getSession(session.token)
    const validatedAdminSession = await client.getSession(adminSession.token)
    const draftMaterial = await client.createMaterial(adminSession.token, {
      title: '고객 미팅용 ZEB 체크리스트',
      type: '고객 설명용',
      desc: '빠른 상담을 위한 설명 자료',
      published: false,
    })
    const draftNews = await client.createNews(adminSession.token, {
      title: 'ZEB 원격검침 증빙 강화',
      meta: '정책 업데이트',
      published: true,
    })
    const editedMaterial = await client.updateMaterial(adminSession.token, draftMaterial.id, {
      title: '수정된 고객 미팅용 ZEB 체크리스트',
      desc: '수정된 빠른 상담 자료',
      published: true,
    })
    const editedNews = await client.updateNews(adminSession.token, draftNews.id, {
      title: '수정된 ZEB 원격검침 증빙 강화',
      meta: '정책 정정',
    })
    await client.setMaterialPublished(adminSession.token, draftMaterial.id, true)
    const partnerMaterials = await client.listMaterials()
    const partnerNews = await client.listNews()
    const partnerProfile = await client.getPartnerProfile(session.token)
    const partnerRequest = await client.createPartnerRequest(session.token, {
      kind: '고객 소개',
      title: 'OO공장 EMS 상담 연결',
      body: '고객은 전기요금 절감과 설비별 사용량 확인에 관심이 있습니다.',
      customerName: 'OO공장',
    })
    const partnerRequests = await client.listPartnerRequests(adminSession.token)
    const memo = await client.createMemo(session.token, 'OO공장 EMS 상담 가능')
    const editedMemo = await client.updateMemo(session.token, memo.id, 'OO공장 EMS 상담 가능. ZEB 검토도 관심.')
    const shared = await client.shareMemo(session.token, memo.id)
    const commented = await client.addMemoComment(session.token, memo.id, '고객에게 자료를 요청했습니다.')
    const internalNote = await client.createInternalMemoNote(adminSession.token, memo.id, '파트너에게 숨길 내부 판단')
    const internalNotes = await client.listInternalMemoNotes(adminSession.token, memo.id)
    const changed = await client.changeMemoStatus(adminSession.token, memo.id, '제안 준비', '관리자 검토 완료')
    const opportunity = await client.convertMemoToOpportunity(adminSession.token, memo.id, {
      priority: '높음',
      internalNote: '초기 상담 우선',
    })
    const partnerOpportunities = await client.listPartnerOpportunities(session.token)
    const partnerOpportunity = await client.getPartnerOpportunity(session.token, opportunity.id)
    const opportunityMemo = await client.createOpportunityMemo(session.token, opportunity.id, {
      title: '현장 미팅 메모',
      body: '고객과 예비인증 범위를 논의했습니다.',
      chips: ['예비인증', '견적'],
    })
    const supportRequest = await client.createOpportunitySupportRequest(session.token, opportunity.id, {
      title: '견적 방향 요청',
      body: '고객 예산에 맞춘 견적 방향을 확인해주세요.',
      requestType: '견적 방향',
      requestedDueDate: '2026-07-05',
    })
    const progressResult = await client.createOpportunityProgressResult(session.token, opportunity.id, {
      resultStatus: '견적제출',
      amountKrw: 90_000_000,
      expectedCloseDate: '2026-08-15',
      winProbability: 65,
      body: '견적을 제출하고 의사결정 일정을 확인했습니다.',
    })
    const partnerBoardItemsBeforeResponse = await client.listOpportunityBoardItems(session.token, opportunity.id)
    const adminBoardItemsBeforeResponse = await client.listAdminOpportunityBoardItems(adminSession.token, opportunity.id)
    const boardInboxBeforeResponse = await client.listAdminBoardInbox(adminSession.token)
    const adminResponse = await client.createAdminBoardResponse(adminSession.token, opportunity.id, {
      parentBoardItemId: supportRequest.id,
      body: '기술 검토 결과 기준 견적 방향으로 진행 가능합니다.',
      visibility: 'partner_visible',
    })
    const partnerBoardSummariesBeforeAck = await client.listPartnerOpportunityBoardSummaries(session.token)
    const ack = await client.acknowledgeAdminResponse(session.token, opportunity.id, adminResponse.id)
    const adminBoardItemsAfterAck = await client.listAdminOpportunityBoardItems(adminSession.token, opportunity.id)
    const changedBoardItem = await client.changeBoardItemStatus(adminSession.token, supportRequest.id, '답변완료', '기술팀 검토 완료')
    const adminBoardItemsAfterStatus = await client.listAdminOpportunityBoardItems(adminSession.token, opportunity.id)
    const boardInboxAfterAck = await client.listAdminBoardInbox(adminSession.token)
    const partnerBoardItemsAfterResponse = await client.listOpportunityBoardItems(session.token, opportunity.id)
    const partnerBoardSummariesAfterAck = await client.listPartnerOpportunityBoardSummaries(session.token)
    const updatedOpportunity = await client.updateOpportunity(adminSession.token, opportunity.id, {
      stage: '제안 진행',
      priority: '높음',
      internalNote: '제안서 발송 완료',
    })
    const opportunities = await client.listOpportunities(adminSession.token)
    const convertedZeb = await client.convertMemoToZebCase(adminSession.token, memo.id, {
      address: '서울 강서구',
      buildingUse: '공장',
      buildingType: '기축 리모델링',
    })
    const file = await client.registerFile(session.token, {
      fileName: '건축개요.pdf',
      byteSize: 1_200_000,
      linkedType: 'zeb_case',
      linkedId: 1,
    })
    const uploadedFile = await client.uploadFile(session.token, {
      fileName: '설비사진.png',
      byteSize: 7,
      linkedType: 'zeb_case',
      linkedId: 1,
      contentBase64: 'cGljdHVyZQ==',
    })
    const zeb = await client.createZebCase(session.token, {
      address: '서울시 강서구 공항대로',
      buildingUse: '공공업무시설',
      areaM2: 7800,
      floors: '지상 6층 / 지하 1층',
      buildingType: '기축 리모델링',
      primaryDemandKwhM2Year: 86,
      primaryProductionKwhM2Year: 42,
      hasEnergyManagementSystem: true,
    })
    const adminZebCases = await client.listAdminZebCases(adminSession.token)
    const cleanFile = await client.setReviewFileScanStatus(adminSession.token, uploadedFile.id, 'clean', 'manual-clean')
    const downloadedFile = await client.downloadReviewFile(adminSession.token, uploadedFile.id)
    await client.deleteReviewFile(adminSession.token, uploadedFile.id)
    const adminZebCasesAfterDelete = await client.listAdminZebCases(adminSession.token)
    const auditLogs = await client.listAuditLogs(adminSession.token, 3)
    const emailOutbox = await client.listEmailOutbox(adminSession.token, 20)
    const runtimeDoctor = await client.getRuntimeDoctor(adminSession.token)
    const partners = await client.listPartners(adminSession.token)
    const createdPartner = await client.createPartner(adminSession.token, {
      partnerName: '제로에너지컨설팅',
      email: 'zeb.partner@example.com',
      partnerType: '전략적 파트너',
    })
    const updatedPartner = await client.updatePartner(adminSession.token, 2, {
      partnerType: '우수 파트너',
      status: 'approved',
    })
    const resetPartner = await client.resetPartnerPassword(adminSession.token, 1)
    const directOpportunity = await client.createOpportunity(adminSession.token, {
      partnerId: 1,
      title: '관리자 직접 등록 EMS 영업건',
      sourceBody: '관리자가 직접 접수한 EMS 영업건. 예산 2억.',
      localGovernment: '수원시',
      ownerDepartment: '회계과',
      contactPerson: '오담당',
      procurementChannel: '수의/직접',
      ministry: '지자체',
      bidStatus: '수의 검토',
      dealAmountKrw: 200_000_000,
      winProbability: 40,
    })

    expect(session.partnerName).toBe('그린컨설팅')
    expect(adminSession.role).toBe('admin')
    expect(validatedSession).toMatchObject({ role: 'partner', partnerName: '그린컨설팅' })
    expect(validatedAdminSession).toMatchObject({ role: 'admin', adminName: 'THEKIE 운영팀' })
    expect(editedMaterial).toMatchObject({ title: '수정된 고객 미팅용 ZEB 체크리스트', desc: '수정된 빠른 상담 자료' })
    expect(editedNews).toMatchObject({ title: '수정된 ZEB 원격검침 증빙 강화', meta: '정책 정정' })
    expect(partnerMaterials[0].title).toBe('수정된 고객 미팅용 ZEB 체크리스트')
    expect(partnerNews[0].title).toBe('수정된 ZEB 원격검침 증빙 강화')
    expect(partnerProfile.benefitSummary).toContain('고객 소개')
    expect(partnerRequest).toMatchObject({ kind: '고객 소개', sourceMemoId: 1 })
    expect(partnerRequests[0].id).toBe(partnerRequest.id)
    expect(editedMemo.originalBody).toContain('ZEB 검토도 관심')
    expect(editedMemo.versions).toHaveLength(2)
    expect(shared.status).toBe('접수됨')
    expect(commented.comments.at(-1)?.body).toBe('고객에게 자료를 요청했습니다.')
    expect(internalNote.body).toBe('파트너에게 숨길 내부 판단')
    expect(internalNotes[0].id).toBe(internalNote.id)
    expect(changed.status).toBe('제안 준비')
    expect(opportunity.sourceMemoId).toBe(memo.id)
    expect(partnerOpportunities[0].id).toBe(opportunity.id)
    expect(partnerOpportunity.id).toBe(opportunity.id)
    expect(opportunityMemo).toMatchObject({ type: 'sales_memo', title: '현장 미팅 메모' })
    expect(supportRequest).toMatchObject({ type: 'support_request', requestType: '견적 방향', supportStatus: '접수' })
    expect(progressResult).toMatchObject({ type: 'progress_result', resultStatus: '견적제출', amountKrw: 90_000_000 })
    expect(partnerBoardItemsBeforeResponse.map((item) => item.id)).toEqual(expect.arrayContaining([
      opportunityMemo.id,
      supportRequest.id,
      progressResult.id,
    ]))
    expect(adminBoardItemsBeforeResponse.map((item) => item.id)).toContain(supportRequest.id)
    expect(boardInboxBeforeResponse[0]).toMatchObject({ boardItemId: supportRequest.id, status: '미답변' })
    expect(adminResponse).toMatchObject({
      type: 'admin_response',
      parentBoardItemId: supportRequest.id,
      visibility: 'partner_visible',
    })
    expect(partnerBoardSummariesBeforeAck[0]).toMatchObject({
      opportunityId: opportunity.id,
      unacknowledgedAdminResponseCount: 1,
      latestTitle: 'THEKIE 답변',
    })
    expect(ack).toMatchObject({
      type: 'status_change',
      title: 'THEKIE 답변 확인',
      parentBoardItemId: adminResponse.id,
    })
    expect(adminBoardItemsAfterAck.find((item) => item.id === supportRequest.id)).toMatchObject({
      supportStatus: '답변완료',
    })
    expect(partnerBoardSummariesAfterAck[0]).toMatchObject({
      opportunityId: opportunity.id,
      unacknowledgedAdminResponseCount: 0,
      latestTitle: 'THEKIE 답변 확인',
    })
    expect(changedBoardItem.supportStatus).toBe('답변완료')
    expect(adminBoardItemsAfterStatus.some((item) => item.type === 'internal_note' && item.parentBoardItemId === supportRequest.id)).toBe(true)
    expect(adminBoardItemsAfterStatus.some((item) => item.id === ack.id)).toBe(true)
    expect(boardInboxAfterAck[0]).toMatchObject({ boardItemId: supportRequest.id, status: '확인완료', acknowledged: true })
    expect(partnerBoardItemsAfterResponse.some((item) => item.id === adminResponse.id)).toBe(true)
    expect(partnerBoardItemsAfterResponse.some((item) => item.id === ack.id)).toBe(true)
    expect(partnerBoardItemsAfterResponse.some((item) => item.type === 'internal_note')).toBe(false)
    expect(updatedOpportunity).toMatchObject({
      id: opportunity.id,
      stage: '제안 진행',
      priority: '높음',
      internalNote: '제안서 발송 완료',
    })
    expect(opportunities[0].id).toBe(opportunity.id)
    expect(convertedZeb.sourceMemoId).toBe(memo.id)
    expect(convertedZeb.status).toBe('보완 필요')
    expect(file.scanStatus).toBe('queued')
    expect(uploadedFile.storageKey).toContain('review-files/')
    expect(cleanFile.scanStatus).toBe('clean')
    expect(new TextDecoder().decode(downloadedFile.content)).toBe('downloaded-file')
    expect(downloadedFile.fileName).toBe('설비사진.png')
    expect(file.extractionStatus).toBe('pending')
    expect(zeb.expectedGrade).toBe('예상 ZEB 4등급')
    expect(zeb.disclaimer).toContain('입력자료 기반 예비 검토')
    expect(zeb.nextStepNotice).toContain('THEKIE 검토 후 확정')
    expect(adminZebCases.some((item) => item.privateFormula.includes('42 / 86 × 100 = 48.8%'))).toBe(true)
    expect(JSON.stringify(adminZebCasesAfterDelete)).not.toContain('설비사진.png')
    expect(auditLogs.map((log) => log.action)).toContain('file.deleted')
    expect(emailOutbox.some((email) => email.template === 'memo.shared')).toBe(true)
    expect(runtimeDoctor.mode).toBe('rehearsal')
    expect(runtimeDoctor.checks[0].name).toBe('Rehearsal runtime configuration')
    expect(partners.map((partner) => partner.email)).toContain('pending@partner.co.kr')
    expect(partners.some((partner) => 'password' in partner)).toBe(false)
    expect(createdPartner).toMatchObject({ partnerName: '제로에너지컨설팅', status: 'pending' })
    expect('password' in createdPartner).toBe(false)
    expect(updatedPartner).toMatchObject({ id: 2, partnerType: '우수 파트너', status: 'approved' })
    expect('password' in updatedPartner).toBe(false)
    expect(resetPartner.partner).toMatchObject({ id: 1, email: 'partner@greenc.co.kr' })
    expect(resetPartner.temporaryPassword).toMatch(/^thekie-/)
    expect('password' in resetPartner.partner).toBe(false)
    expect(directOpportunity).toMatchObject({
      title: '관리자 직접 등록 EMS 영업건',
      partnerName: '그린컨설팅',
      localGovernment: '수원시',
      procurementChannel: '수의/직접',
      winProbability: 40,
    })
  })
})
