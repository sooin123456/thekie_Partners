import { describe, expect, it } from 'vitest'
import {
  createCompletedPartnerRequestFlow,
  getPartnerRequestFlowSteps,
  getPartnerRequestNextStep,
  getPartnerRequestPreviousStep,
} from './partnerRequestFlowSteps'

describe('partner request flow steps', () => {
  it('keeps customer registration in a closed select-input-review-complete path', () => {
    expect(getPartnerRequestFlowSteps('customerRegistration')).toEqual(['select', 'input', 'review', 'complete'])
    expect(getPartnerRequestNextStep('select')).toBe('input')
    expect(getPartnerRequestNextStep('input')).toBe('review')
    expect(getPartnerRequestNextStep('review')).toBe('complete')
    expect(getPartnerRequestPreviousStep('review')).toBe('input')
  })

  it('builds a clear customer registration completion state with next actions', () => {
    expect(createCompletedPartnerRequestFlow('customerRegistration', 'OO공장')).toEqual({
      title: '영업건 등록 게시글이 접수되었습니다',
      description: 'OO공장 영업건을 기준으로 게시판에서 접촉 기록과 THEKIE 지원 요청을 이어갈 수 있습니다.',
      status: '등록 완료',
      primaryActionLabel: '게시판 보기',
      secondaryActionLabel: '추가 게시글 작성',
    })
  })

  it('builds a clear quote request completion state with THEKIE processing steps', () => {
    expect(createCompletedPartnerRequestFlow('quoteRequest', 'A사 CxEMS')).toEqual({
      title: '견적 요청 게시글이 접수되었습니다',
      description: 'THEKIE 담당자가 A사 CxEMS 요청을 검토하고 게시판에 답변합니다.',
      status: '검토 대기',
      primaryActionLabel: '게시판 보기',
      secondaryActionLabel: '같은 고객에 추가 작성',
    })
  })
})
