import { describe, expect, it } from 'vitest'
import type { BoardItemRecord } from '../types/productionContracts'
import { adminAgentProfiles, buildAdminAgentActionLog, buildAdminAgentEscalationBadge, buildAdminAgentEscalationBriefing, buildAdminAgentEscalations, buildAdminAgentHandoffNote, buildAdminBoardInboxTriagePlan, buildAdminBoardResponseCommand, buildAdminResponseQualityCheck, buildAdminResponseQualityPatch, buildAdminSupportRequestStatusPlan, filterAdminBoardInboxItemsByAgent, recommendAdminResponseAgent, summarizeAdminAgentOperations, summarizeAdminResponseAgentWorkloads } from './adminResponseAgents'

describe('admin response agents', () => {
  it('defines the launch agent profiles with triggers and checklist ownership', () => {
    expect(adminAgentProfiles.map((profile) => profile.name)).toEqual([
      '자료/세일즈 지원 에이전트',
      '기술 검토 에이전트',
      '견적/제안 에이전트',
      '미팅 동행 에이전트',
      '영업 코디네이션 에이전트',
    ])
    expect(adminAgentProfiles.find((profile) => profile.name === '견적/제안 에이전트')).toMatchObject({
      triggers: ['견적 방향', '제안서 방향'],
      responseGoal: expect.stringContaining('예산'),
    })
  })

  it('routes material requests to the sales support agent with document checklist', () => {
    const recommendation = recommendAdminResponseAgent(
      { title: '고객 설명용 EMS 자료 요청', requestType: '자료 요청', requestedDueDate: '2026-06-25' },
      opportunity(),
      '2026-06-23',
    )

    expect(recommendation.agentName).toBe('자료/세일즈 지원 에이전트')
    expect(recommendation.responseGoal).toContain('고객에게 바로 전달 가능한 설명 자료')
    expect(recommendation.checklist).toEqual(expect.arrayContaining(['고객 설명 자료', '최근 12개월 고지서', '분전반/주요 설비 사진']))
    expect(recommendation.tone).toBe('danger')
  })

  it('routes technical reviews to the technical agent and marks overdue requests', () => {
    const recommendation = recommendAdminResponseAgent(
      { title: '계량기 설치 가능성 검토', requestType: '기술 검토', requestedDueDate: '2026-06-22' },
      opportunity({ bidStatus: '입찰 후', dealAmountKrw: 80_000_000, winProbability: 30 }),
      '2026-06-23',
    )

    expect(recommendation.agentName).toBe('기술 검토 에이전트')
    expect(recommendation.checklist).toEqual(expect.arrayContaining(['계량기 설치 현황', '부하/설비 목록', '도면 또는 단선결선도']))
    expect(recommendation.slaLabel).toBe('회신 지연')
  })

  it('routes whole-opportunity responses to the sales coordination agent', () => {
    const recommendation = recommendAdminResponseAgent(undefined, opportunity(), '2026-06-23')

    expect(recommendation.agentName).toBe('영업 코디네이션 에이전트')
    expect(recommendation.handoffNote).toContain('성남시')
    expect(recommendation.handoffNote).toContain('4.2억')
  })

  it('summarizes open support requests by response agent for the admin dashboard', () => {
    const workloads = summarizeAdminResponseAgentWorkloads([
      inboxItem({ boardItemId: 1, requestType: '자료 요청', requestedDueDate: '2026-06-22', dealAmountKrw: 420_000_000, winProbability: 62 }),
      inboxItem({ boardItemId: 4, requestType: '자료 요청', status: '확인대기', requestedDueDate: '2026-06-24' }),
      inboxItem({ boardItemId: 5, requestType: '자료 요청', status: '보류', requestedDueDate: undefined }),
      inboxItem({ boardItemId: 2, requestType: '기술 검토', requestedDueDate: '2026-06-23', dealAmountKrw: 80_000_000, winProbability: 30 }),
      inboxItem({ boardItemId: 3, requestType: '자료 요청', status: '확인완료', requestedDueDate: '2026-06-20' }),
    ], '2026-06-23')

    expect(workloads.map((item) => item.agentName)).toEqual(['자료/세일즈 지원 에이전트', '기술 검토 에이전트'])
    expect(workloads[0]).toMatchObject({
      openCount: 3,
      urgentCount: 1,
      unansweredCount: 1,
      waitingCount: 1,
      heldCount: 1,
      topRequestTitle: '고객 설명용 EMS 자료 요청',
      tone: 'danger',
    })
    expect(workloads[1]).toMatchObject({ openCount: 1, urgentCount: 1, tone: 'warning' })
  })

  it('summarizes agent operations with risk level and recommended action', () => {
    const reports = summarizeAdminAgentOperations([
      inboxItem({ boardItemId: 1, requestType: '자료 요청', status: '미답변', requestedDueDate: '2026-06-22', dealAmountKrw: 420_000_000, winProbability: 62 }),
      inboxItem({ boardItemId: 2, requestType: '자료 요청', status: '확인대기', requestedDueDate: '2026-06-24' }),
      inboxItem({ boardItemId: 3, requestType: '기술 검토', status: '보류', requestedDueDate: undefined, dealAmountKrw: 80_000_000, winProbability: 30 }),
    ], '2026-06-23')

    expect(reports.map((report) => report.agentName)).toEqual(['자료/세일즈 지원 에이전트', '기술 검토 에이전트'])
    expect(reports[0]).toMatchObject({
      riskLabel: '긴급',
      actionLabel: '지연 미답변 먼저 처리',
      operationSummary: '열린 업무 2건 · 긴급 1건 · 미답변 1건 · 확인대기 1건',
      qualityFocus: ['고객 설명 자료', '최근 12개월 고지서'],
      tone: 'danger',
    })
    expect(reports[1]).toMatchObject({
      riskLabel: '대기',
      actionLabel: '보류 사유 재점검',
      operationSummary: '열린 업무 1건 · 보류 1건',
      tone: 'muted',
    })
  })

  it('builds an escalation queue for overdue and high-impact unanswered work', () => {
    const escalations = buildAdminAgentEscalations([
      inboxItem({ boardItemId: 1, requestType: '자료 요청', title: '고액 자료 요청', status: '미답변', requestedDueDate: '2026-06-22', dealAmountKrw: 420_000_000, winProbability: 62 }),
      inboxItem({ boardItemId: 2, requestType: '기술 검토', title: '오늘 기술 검토', status: '미답변', requestedDueDate: '2026-06-23', dealAmountKrw: 80_000_000, winProbability: 30 }),
      inboxItem({ boardItemId: 3, requestType: '견적 방향', title: '완료된 견적', status: '확인완료', requestedDueDate: '2026-06-20' }),
    ], '2026-06-23')

    expect(escalations.map((item) => item.boardItemId)).toEqual([1, 2])
    expect(escalations[0]).toMatchObject({
      agentName: '자료/세일즈 지원 에이전트',
      severity: 'critical',
      title: '고액 자료 요청',
      message: '회신 지연 · 수주 영향 높음 · 미답변',
      actionLabel: '즉시 답변 초안 작성',
    })
    expect(escalations[1]).toMatchObject({
      severity: 'warning',
      message: '오늘 회신 · 미답변',
      actionLabel: '오늘 중 답변 작성',
    })
  })

  it('builds an admin briefing from agent escalations', () => {
    const briefing = buildAdminAgentEscalationBriefing([
      inboxItem({ boardItemId: 1, requestType: '자료 요청', title: '고액 자료 요청', status: '미답변', requestedDueDate: '2026-06-22', dealAmountKrw: 420_000_000, winProbability: 62 }),
      inboxItem({ boardItemId: 2, requestType: '기술 검토', title: '오늘 기술 검토', status: '미답변', requestedDueDate: '2026-06-23', dealAmountKrw: 80_000_000, winProbability: 30 }),
    ], '2026-06-23')

    expect(briefing.title).toBe('에이전트 에스컬레이션 2건')
    expect(briefing.criticalCount).toBe(1)
    expect(briefing.warningCount).toBe(1)
    expect(briefing.summary).toContain('긴급 1건')
    expect(briefing.body).toContain('자료/세일즈 지원 에이전트')
    expect(briefing.body).toContain('고액 자료 요청')
    expect(briefing.body).toContain('즉시 답변 초안 작성')
  })

  it('builds an escalation badge for board inbox cards', () => {
    const badge = buildAdminAgentEscalationBadge(
      inboxItem({ boardItemId: 1, requestType: '자료 요청', status: '미답변', requestedDueDate: '2026-06-22', dealAmountKrw: 420_000_000, winProbability: 62 }),
      '2026-06-23',
    )

    expect(badge).toEqual({
      label: '긴급',
      message: '회신 지연 · 수주 영향 높음 · 미답변',
      actionLabel: '즉시 답변 초안 작성',
      tone: 'danger',
    })
  })

  it('does not build an escalation badge for completed board inbox cards', () => {
    expect(buildAdminAgentEscalationBadge(
      inboxItem({ boardItemId: 2, status: '확인완료', requestedDueDate: '2026-06-20', acknowledged: true }),
      '2026-06-23',
    )).toBeUndefined()
  })

  it('builds a calm briefing when there are no agent escalations', () => {
    const briefing = buildAdminAgentEscalationBriefing([
      inboxItem({ boardItemId: 3, requestType: '견적 방향', title: '완료된 견적', status: '확인완료', requestedDueDate: '2026-06-20' }),
    ], '2026-06-23')

    expect(briefing.title).toBe('에이전트 에스컬레이션 없음')
    expect(briefing.summary).toBe('현재 즉시 올릴 지원 요청이 없습니다.')
    expect(briefing.body).toBe('')
  })

  it('filters admin board inbox items by response agent name', () => {
    const items = [
      inboxItem({ boardItemId: 1, requestType: '자료 요청' }),
      inboxItem({ boardItemId: 2, requestType: '기술 검토' }),
      inboxItem({ boardItemId: 3, requestType: '견적 방향' }),
    ]

    expect(filterAdminBoardInboxItemsByAgent(items, '자료/세일즈 지원 에이전트').map((item) => item.boardItemId)).toEqual([1])
    expect(filterAdminBoardInboxItemsByAgent(items, '기술 검토 에이전트').map((item) => item.boardItemId)).toEqual([2])
    expect(filterAdminBoardInboxItemsByAgent(items, '전체')).toEqual(items)
  })

  it('builds an internal handoff note from the selected agent recommendation', () => {
    const recommendation = recommendAdminResponseAgent(
      { title: '고객 설명용 EMS 자료 요청', requestType: '자료 요청', requestedDueDate: '2026-06-25' },
      opportunity(),
      '2026-06-23',
    )

    const note = buildAdminAgentHandoffNote(recommendation)

    expect(note).toContain('[자료/세일즈 지원 에이전트]')
    expect(note).toContain('목표: 고객에게 바로 전달 가능한 설명 자료')
    expect(note).toContain('회신 2026-06-25')
    expect(note).toContain('고객 설명 자료')
    expect(note).toContain('성남시 시설관리과')
  })

  it('builds the next admin action for unanswered urgent board work', () => {
    const plan = buildAdminBoardInboxTriagePlan(
      inboxItem({
        requestType: '기술 검토',
        status: '미답변',
        requestedDueDate: '2026-06-22',
        dealAmountKrw: 420_000_000,
        winProbability: 62,
        priority: '높음',
      }),
      '2026-06-23',
    )

    expect(plan.agentName).toBe('기술 검토 에이전트')
    expect(plan.nextAction).toBe('답변 초안 작성')
    expect(plan.rankLabel).toBe('긴급')
    expect(plan.reason).toContain('회신 지연')
    expect(plan.reason).toContain('수주 영향 높음')
    expect(plan.checklistPreview).toEqual(['계량기 설치 현황', '부하/설비 목록'])
  })

  it('builds the next admin action for waiting, held, and confirmed board work', () => {
    expect(buildAdminBoardInboxTriagePlan(inboxItem({ status: '확인대기', responseCount: 1 }), '2026-06-23').nextAction).toBe('파트너 확인 요청')
    expect(buildAdminBoardInboxTriagePlan(inboxItem({ status: '보류' }), '2026-06-23').nextAction).toBe('보류 사유 점검')
    expect(buildAdminBoardInboxTriagePlan(inboxItem({ status: '확인완료', acknowledged: true }), '2026-06-23').nextAction).toBe('종결 기록 확인')
  })

  it('builds a recommended status plan for a selected support request', () => {
    const plan = buildAdminSupportRequestStatusPlan(
      { title: '계량기 설치 가능성 검토', requestType: '기술 검토', supportStatus: '접수', requestedDueDate: '2026-06-25' },
      opportunity(),
    )

    expect(plan.recommendedStatus).toBe('답변중')
    expect(plan.actionLabel).toBe('답변중으로 전환')
    expect(plan.internalNote).toContain('[기술 검토 에이전트]')
    expect(plan.internalNote).toContain('권장 상태: 답변중')
    expect(plan.internalNote).toContain('계량기 설치 현황')
  })

  it('keeps held and completed support requests from being advanced accidentally', () => {
    expect(buildAdminSupportRequestStatusPlan(
      { title: '보류 건', requestType: '기타', supportStatus: '보류' },
      opportunity(),
    ).actionLabel).toBe('보류 사유 재점검')
    expect(buildAdminSupportRequestStatusPlan(
      { title: '완료 건', requestType: '자료 요청', supportStatus: '답변완료' },
      opportunity(),
    ).actionLabel).toBe('종결 메모 확인')
  })

  it('summarizes agent action logs from support requests, responses, and internal notes', () => {
    const logs = buildAdminAgentActionLog([
      boardItem({ id: 1, type: 'support_request', title: '계량기 설치 검토', requestType: '기술 검토', supportStatus: '답변중', updatedAt: '2026-06-23T09:00:00.000Z' }),
      boardItem({ id: 2, type: 'admin_response', title: 'THEKIE 답변', parentBoardItemId: 1, updatedAt: '2026-06-23T10:00:00.000Z' }),
      boardItem({ id: 3, type: 'internal_note', title: '지원 요청 내부 메모', body: '[기술 검토 에이전트] 답변중으로 전환', parentBoardItemId: 1, updatedAt: '2026-06-23T10:05:00.000Z' }),
      boardItem({ id: 4, type: 'support_request', title: '고객 설명 자료', requestType: '자료 요청', supportStatus: '접수', updatedAt: '2026-06-23T08:00:00.000Z' }),
    ], opportunity())

    expect(logs.map((log) => log.boardItemId)).toEqual([1, 4])
    expect(logs[0]).toMatchObject({
      agentName: '기술 검토 에이전트',
      requestTitle: '계량기 설치 검토',
      supportStatus: '답변중',
      responseCount: 1,
      internalNoteCount: 1,
      nextAction: '답변완료로 전환',
      latestAt: '2026-06-23T10:05:00.000Z',
    })
    expect(logs[1]).toMatchObject({
      agentName: '자료/세일즈 지원 에이전트',
      responseCount: 0,
      internalNoteCount: 0,
      nextAction: '답변중으로 전환',
    })
  })

  it('checks whether an admin response covers the selected agent checklist', () => {
    const check = buildAdminResponseQualityCheck(
      { title: '고객 설명용 EMS 자료 요청', requestType: '자료 요청' },
      opportunity(),
      '고객 설명 자료를 먼저 전달하고 최근 12개월 고지서를 확보해주세요.',
    )

    expect(check.agentName).toBe('자료/세일즈 지원 에이전트')
    expect(check.score).toBe(67)
    expect(check.coveredItems).toEqual(['고객 설명 자료', '최근 12개월 고지서'])
    expect(check.missingItems).toEqual(['분전반/주요 설비 사진'])
    expect(check.tone).toBe('warning')
    expect(check.summary).toContain('1개 보완')
  })

  it('marks the admin response quality check complete when every checklist item is covered', () => {
    const check = buildAdminResponseQualityCheck(
      { title: '계량기 설치 가능성 검토', requestType: '기술 검토' },
      opportunity(),
      '계량기 설치 현황, 부하/설비 목록, 도면 또는 단선결선도를 확인하겠습니다.',
    )

    expect(check.score).toBe(100)
    expect(check.missingItems).toEqual([])
    expect(check.tone).toBe('info')
    expect(check.summary).toContain('필수 항목 반영')
  })

  it('builds response patch copy for missing checklist items only', () => {
    const patch = buildAdminResponseQualityPatch(
      { title: '고객 설명용 EMS 자료 요청', requestType: '자료 요청' },
      opportunity(),
      '고객 설명 자료를 먼저 전달하고 최근 12개월 고지서를 확보해주세요.',
    )

    expect(patch).toContain('[보완 안내]')
    expect(patch).toContain('분전반/주요 설비 사진')
    expect(patch).not.toContain('고객 설명 자료')
    expect(patch).not.toContain('최근 12개월 고지서')
  })

  it('does not build response patch copy when the answer already covers all checklist items', () => {
    const patch = buildAdminResponseQualityPatch(
      { title: '계량기 설치 가능성 검토', requestType: '기술 검토' },
      opportunity(),
      '계량기 설치 현황, 부하/설비 목록, 도면 또는 단선결선도를 확인하겠습니다.',
    )

    expect(patch).toBe('')
  })

  it('builds a response command for unanswered board work that needs partner-visible action', () => {
    const command = buildAdminBoardResponseCommand(
      boardItem({ title: '계량기 설치 검토', requestType: '기술 검토', supportStatus: '접수', requestedDueDate: '2026-06-22' }),
      opportunity(),
      '계량기 설치 현황은 확인했습니다.',
      '2026-06-23',
    )

    expect(command).toMatchObject({
      stageLabel: '답변 작성',
      primaryButtonLabel: '파트너 답변 등록',
      recommendedVisibility: 'partner_visible',
      recommendedStatus: '답변중',
      tone: 'danger',
    })
    expect(command.inputPrompt).toContain('부족자료')
    expect(command.suggestedBody).toContain('계량기 설치 현황')
    expect(command.suggestedBody).toContain('부하/설비 목록')
    expect(command.operatorHint).toContain('계량기 설치 현황')
    expect(command.warningItems).toEqual(['부하/설비 목록', '도면 또는 단선결선도'])
  })

  it('builds a response command for waiting board work that should be checked without another partner answer', () => {
    const command = buildAdminBoardResponseCommand(
      boardItem({ title: 'THEKIE 답변 확인', requestType: '자료 요청', supportStatus: '답변완료' }),
      opportunity(),
      '고객 설명 자료, 최근 12개월 고지서, 분전반/주요 설비 사진 모두 안내했습니다.',
      '2026-06-23',
      { responseCount: 1, acknowledged: false },
    )

    expect(command).toMatchObject({
      stageLabel: '확인 대기',
      primaryButtonLabel: '파트너 확인 요청',
      recommendedVisibility: 'partner_visible',
      recommendedStatus: '답변완료',
      tone: 'warning',
    })
    expect(command.inputPrompt).toContain('확인 여부')
    expect(command.suggestedBody).toContain('이전 THEKIE 답변 확인')
    expect(command.suggestedBody).toContain('확인 완료')
    expect(command.warningItems).toEqual([])
  })
})

function opportunity(input: Partial<Parameters<typeof recommendAdminResponseAgent>[1]> = {}): Parameters<typeof recommendAdminResponseAgent>[1] {
  return {
    localGovernment: '성남시',
    ownerDepartment: '시설관리과',
    procurementChannel: '조달청',
    bidStatus: '입찰 전',
    expectedCloseDate: '2026-07-05',
    dealAmountKrw: 420_000_000,
    winProbability: 62,
    budgetRange: '3억~5억',
    ministry: '국토부',
    certificationType: '본인증',
    ...input,
  }
}

function inboxItem(input: Partial<Parameters<typeof summarizeAdminResponseAgentWorkloads>[0][number]> = {}): Parameters<typeof summarizeAdminResponseAgentWorkloads>[0][number] {
  return {
    boardItemId: 1,
    opportunityId: 1,
    opportunityTitle: 'OO공장 전기요금 절감 문의',
    partnerId: 1,
    partnerName: '그린컨설팅',
    partnerType: '영업 파트너',
    title: '고객 설명용 EMS 자료 요청',
    body: '고객에게 줄 자료가 필요합니다.',
    requestType: '자료 요청',
    supportStatus: '접수',
    status: '미답변',
    responseCount: 0,
    acknowledged: false,
    createdAt: '2026-06-23T09:00:00.000Z',
    requestedDueDate: '2026-06-25',
    expectedCloseDate: '2026-07-05',
    dealAmountKrw: 120_000_000,
    winProbability: 40,
    priority: '보통',
    bidStatus: '입찰 전',
    localGovernment: '성남시',
    ownerDepartment: '시설관리과',
    ...input,
  }
}

function boardItem(input: Partial<BoardItemRecord>): BoardItemRecord {
  return {
    id: 1,
    opportunityId: 1,
    partnerId: 1,
    partnerName: '그린컨설팅',
    type: 'support_request',
    visibility: 'partner_visible',
    title: '지원 요청',
    body: '지원이 필요합니다.',
    chips: [],
    requestType: '기타',
    supportStatus: '접수',
    createdBy: 1,
    createdByRole: 'partner',
    createdAt: '2026-06-23T08:00:00.000Z',
    updatedAt: '2026-06-23T08:00:00.000Z',
    ...input,
  }
}
