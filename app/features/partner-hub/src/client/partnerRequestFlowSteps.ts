export type PartnerRequestFlowKind = 'customerRegistration' | 'quoteRequest'
export type PartnerRequestFlowStep = 'select' | 'input' | 'review' | 'complete'

export type PartnerRequestCompletion = {
  title: string
  description: string
  status: string
  primaryActionLabel: string
  secondaryActionLabel: string
}

const flowSteps: PartnerRequestFlowStep[] = ['select', 'input', 'review', 'complete']

export function getPartnerRequestFlowSteps(_kind: PartnerRequestFlowKind): PartnerRequestFlowStep[] {
  return flowSteps
}

export function getPartnerRequestNextStep(step: PartnerRequestFlowStep): PartnerRequestFlowStep {
  const index = flowSteps.indexOf(step)
  return flowSteps[Math.min(index + 1, flowSteps.length - 1)]
}

export function getPartnerRequestPreviousStep(step: PartnerRequestFlowStep): PartnerRequestFlowStep {
  const index = flowSteps.indexOf(step)
  return flowSteps[Math.max(index - 1, 0)]
}

export function createCompletedPartnerRequestFlow(kind: PartnerRequestFlowKind, subject: string): PartnerRequestCompletion {
  if (kind === 'quoteRequest') {
    return {
      title: '견적 요청 게시글이 접수되었습니다',
      description: `THEKIE 담당자가 ${subject} 요청을 검토하고 게시판에 답변합니다.`,
      status: '검토 대기',
      primaryActionLabel: '게시판 보기',
      secondaryActionLabel: '같은 고객에 추가 작성',
    }
  }

  return {
    title: '영업건 등록 게시글이 접수되었습니다',
    description: `${subject} 영업건을 기준으로 게시판에서 접촉 기록과 THEKIE 지원 요청을 이어갈 수 있습니다.`,
    status: '등록 완료',
    primaryActionLabel: '게시판 보기',
    secondaryActionLabel: '추가 게시글 작성',
  }
}
