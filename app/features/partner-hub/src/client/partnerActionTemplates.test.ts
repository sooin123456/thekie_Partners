import { describe, expect, it } from 'vitest'
import { buildPartnerProgressResultComposer, buildPartnerSalesMemoComposer, buildPartnerSupportRequestComposer, buildProgressResultAgentCheck, buildSalesMemoAgentCheck, buildSupportRequestAgentGuide, buildSupportRequestClassification, buildSupportRequestCompletenessCheck, buildSupportRequestDueSuggestion, progressResultTemplate, salesMemoTemplates, supportRequestTemplate } from './partnerActionTemplates'

describe('partner action templates', () => {
  it('provides quick memo bodies for partners who only know rough sales context', () => {
    expect(salesMemoTemplates.map((template) => template.label)).toContain('첫 통화')
    expect(salesMemoTemplates[0].body).toContain('예산/일정')
  })

  it('checks rough sales memo quality before partners save opportunity notes', () => {
    const check = buildSalesMemoAgentCheck(
      '예산은 3억 정도라고 했고 자료를 먼저 보고 싶다고 했습니다.',
      ['예산 확인'],
    )

    expect(check.agentName).toBe('메모 정리 에이전트')
    expect(check.score).toBe(20)
    expect(check.tone).toBe('warning')
    expect(check.summary).toContain('4개 항목 보완')
    expect(check.coveredFields).toEqual(['예산'])
    expect(check.missingFields).toEqual(['고객/기관', '담당자', '일정', '입찰상태'])
    expect(check.recommendedChips).toEqual(expect.arrayContaining(['예산 확인', '자료 요청 예정']))
    expect(check.bodyPatch).toContain('[담당자]')
    expect(check.bodyPatch).toContain('[입찰상태]')
  })

  it('composes rough sales memo text into title, chips, body patch, and save readiness', () => {
    const composer = buildPartnerSalesMemoComposer(
      '성남시 시설관리과 김현장 주무관이 예산은 3억 정도고 다음 주 통화 때 자료를 보고 싶다고 했습니다. 입찰 전입니다.',
      [],
    )

    expect(composer).toMatchObject({
      agentName: '메모 정리 에이전트',
      title: '성남시 시설관리과 영업 메모',
      primaryActionLabel: '정리된 메모로 저장',
      saveReadiness: '저장 가능',
      tone: 'info',
    })
    expect(composer.recommendedChips).toEqual(expect.arrayContaining(['예산 확인', '일정 확인', '자료 요청 예정']))
    expect(composer.suggestedBody).toContain('성남시 시설관리과 김현장 주무관')
    expect(composer.missingFields).toEqual([])
  })

  it('keeps sparse sales memo drafts in supplement mode with a structured body patch', () => {
    const composer = buildPartnerSalesMemoComposer('자료 달라고 함', [])

    expect(composer).toMatchObject({
      primaryActionLabel: '부족 항목 보완',
      saveReadiness: '보완 필요',
      tone: 'danger',
    })
    expect(composer.title).toBe('영업 메모')
    expect(composer.missingFields).toEqual(['고객/기관', '담당자', '예산', '일정', '입찰상태'])
    expect(composer.suggestedBody).toContain('[고객/기관]')
    expect(composer.quickQuestions).toEqual(expect.arrayContaining(['고객/기관은 어디인가요?', '입찰 전/후 또는 조달 방식은 무엇인가요?']))
  })

  it('returns support request copy for a selected request type', () => {
    expect(supportRequestTemplate('견적 방향')).toContain('예산 범위')
  })

  it('builds an agent guide for partners before they submit support requests', () => {
    const guide = buildSupportRequestAgentGuide('기술 검토')

    expect(guide.agentName).toBe('기술 검토 에이전트')
    expect(guide.titlePlaceholder).toBe('기술 검토 지원 요청')
    expect(guide.requiredFields).toEqual(expect.arrayContaining(['현장 조건', '계량기 설치 현황', '도면/설비자료 보유 여부']))
    expect(guide.questionButtons[0]).toContain('현장 조건')
    expect(guide.bodyTemplate).toContain('[현장 조건]')
  })

  it('keeps proposal requests aligned to the proposal agent checklist', () => {
    const guide = buildSupportRequestAgentGuide('제안서 방향')

    expect(guide.agentName).toBe('견적/제안 에이전트')
    expect(guide.requiredFields).toEqual(['발주처 의사결정 기준', '핵심 제안 메시지', '사례/제도 근거'])
  })

  it('checks whether a partner support request covers required fields', () => {
    const check = buildSupportRequestCompletenessCheck(
      '기술 검토',
      '[현장 조건]\n수배전반 위치는 확인했습니다.\n\n[계량기 설치 현황]\n미설치 상태입니다.',
    )

    expect(check.score).toBe(67)
    expect(check.coveredFields).toEqual(['현장 조건', '계량기 설치 현황'])
    expect(check.missingFields).toEqual(['도면/설비자료 보유 여부'])
    expect(check.tone).toBe('warning')
    expect(check.summary).toContain('1개 항목 보완')
  })

  it('classifies rough partner support text into an agent request type with missing fields', () => {
    const classification = buildSupportRequestClassification(
      '분전반 사진은 있는데 도면이 없고 계량기 설치가 가능한지 모르겠습니다. 현장 확인을 도와주세요.',
      '자료 요청',
    )

    expect(classification.recommendedRequestType).toBe('기술 검토')
    expect(classification.agentName).toBe('기술 검토 에이전트')
    expect(classification.confidenceLabel).toBe('높음')
    expect(classification.actionLabel).toBe('기술 검토로 전환')
    expect(classification.reason).toContain('계량기')
    expect(classification.missingFields).toContain('현장 조건')
    expect(classification.bodyPatch).toContain('[현장 조건]')
  })

  it('composes a partner support request from rough text into a title, request type, and next action', () => {
    const composer = buildPartnerSupportRequestComposer(
      '분전반 사진은 있는데 도면이 없고 계량기 설치가 가능한지 모르겠습니다. 현장 확인을 도와주세요.',
      '자료 요청',
      { bidStatus: '입찰 전', expectedCloseDate: '2026-06-25', dealAmountKrw: 420_000_000, winProbability: 62 },
      '2026-06-23',
    )

    expect(composer).toMatchObject({
      agentName: '기술 검토 에이전트',
      recommendedRequestType: '기술 검토',
      title: '기술 검토 지원 요청',
      urgencyLabel: '오늘 회신',
      urgencyDate: '2026-06-23',
      primaryActionLabel: '기술 검토로 전환하고 보완',
      submitReadiness: '보완 필요',
      tone: 'danger',
    })
    expect(composer.suggestedBody).toContain('[현장 조건]')
    expect(composer.suggestedBody).toContain('[도면/설비자료 보유 여부]')
    expect(composer.quickQuestions).toEqual(expect.arrayContaining(['현장 조건을 어디까지 확인했나요?', '도면이나 설비 목록을 받을 수 있나요?']))
  })

  it('marks a complete partner support request ready to submit with a direct submit action', () => {
    const composer = buildPartnerSupportRequestComposer(
      '[예산 범위]\n3억~5억\n[조달 방식]\n조달청\n[필수/선택 구성]\n스마트미터 필수, 관제 화면 선택',
      '견적 방향',
      { bidStatus: '입찰 후', expectedCloseDate: '2026-07-20', dealAmountKrw: 80_000_000, winProbability: 30 },
      '2026-06-23',
    )

    expect(composer).toMatchObject({
      agentName: '견적/제안 에이전트',
      recommendedRequestType: '견적 방향',
      primaryActionLabel: '이대로 지원 요청',
      submitReadiness: '제출 가능',
      tone: 'info',
    })
    expect(composer.suggestedBody).toContain('[예산 범위]')
    expect(composer.missingFields).toEqual([])
  })

  it('marks support request completeness complete when all guide fields are present', () => {
    const check = buildSupportRequestCompletenessCheck(
      '견적 방향',
      '[예산 범위]\n3억~5억\n[조달 방식]\n조달청\n[필수/선택 구성]\n스마트미터는 필수입니다.',
    )

    expect(check.score).toBe(100)
    expect(check.missingFields).toEqual([])
    expect(check.tone).toBe('info')
    expect(check.summary).toContain('요청 항목 반영 완료')
  })

  it('suggests a same-day reply date for urgent technical or quote requests before bidding', () => {
    const suggestion = buildSupportRequestDueSuggestion(
      '기술 검토',
      { bidStatus: '입찰 전', expectedCloseDate: '2026-06-25', dealAmountKrw: 420_000_000, winProbability: 62 },
      '2026-06-23',
    )

    expect(suggestion.date).toBe('2026-06-23')
    expect(suggestion.label).toBe('오늘 회신')
    expect(suggestion.reason).toContain('입찰 전')
  })

  it('suggests a next-day reply date for material requests without urgent bid pressure', () => {
    const suggestion = buildSupportRequestDueSuggestion(
      '자료 요청',
      { bidStatus: '입찰 후', expectedCloseDate: '2026-07-20', dealAmountKrw: 80_000_000, winProbability: 30 },
      '2026-06-23',
    )

    expect(suggestion.date).toBe('2026-06-24')
    expect(suggestion.label).toBe('내일 회신')
    expect(suggestion.reason).toContain('자료 준비')
  })

  it('returns progress result copy for a selected status', () => {
    expect(progressResultTemplate('실패')).toContain('실패 사유')
  })

  it('checks sales result sharing quality before partners submit progress results', () => {
    const check = buildProgressResultAgentCheck({
      resultStatus: '수주',
      amountKrw: undefined,
      expectedCloseDate: '',
      winProbability: 90,
      body: '수주 가능성이 높습니다.',
    })

    expect(check.agentName).toBe('영업 실적 공유 에이전트')
    expect(check.score).toBe(25)
    expect(check.tone).toBe('danger')
    expect(check.summary).toContain('3개 항목 보완')
    expect(check.missingFields).toEqual(['금액', '종료/착수 일정', '계약/착수 근거'])
    expect(check.bodyPatch).toContain('[금액]')
    expect(check.bodyPatch).toContain('[계약/착수 근거]')
  })

  it('composes progress result sharing into amount, close date, probability, and body readiness', () => {
    const composer = buildPartnerProgressResultComposer({
      resultStatus: '수주',
      amountKrw: undefined,
      expectedCloseDate: '',
      winProbability: undefined,
      body: '구두로 진행 의사 확인. 계약은 다음 주 착수 예정입니다.',
    }, {
      dealAmountKrw: 420_000_000,
      expectedCloseDate: '2026-07-05',
      winProbability: 62,
    })

    expect(composer).toMatchObject({
      agentName: '영업 실적 공유 에이전트',
      primaryActionLabel: '실적 정보 보완',
      shareReadiness: '보완 필요',
      suggestedAmountKrw: 420_000_000,
      suggestedExpectedCloseDate: '2026-07-05',
      suggestedWinProbability: 90,
      tone: 'warning',
    })
    expect(composer.suggestedBody).toContain('[금액]')
    expect(composer.suggestedBody).toContain('구두로 진행 의사 확인')
    expect(composer.quickQuestions).toEqual(expect.arrayContaining(['계약/착수 근거가 무엇인가요?', '최종 금액은 얼마인가요?']))
  })

  it('marks complete progress result sharing ready for direct submission', () => {
    const composer = buildPartnerProgressResultComposer({
      resultStatus: '견적제출',
      amountKrw: 300_000_000,
      expectedCloseDate: '2026-07-15',
      winProbability: 70,
      body: '고객 반응은 긍정적이고 다음 액션은 다음 주 예산 회의 후 연락입니다.',
    }, {
      dealAmountKrw: 420_000_000,
      expectedCloseDate: '2026-07-05',
      winProbability: 62,
    })

    expect(composer).toMatchObject({
      primaryActionLabel: '이대로 실적 공유',
      shareReadiness: '제출 가능',
      tone: 'info',
    })
    expect(composer.missingFields).toEqual([])
  })
})
