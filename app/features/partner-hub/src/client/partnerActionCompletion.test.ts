import { describe, expect, it } from 'vitest'
import { createPartnerActionCompletion } from './partnerActionCompletion'

describe('partner action completion', () => {
  it('creates a clear board post completion state for sales memos', () => {
    expect(createPartnerActionCompletion('salesMemo', '성남시청 ZEB')).toEqual({
      title: '게시글이 등록되었습니다',
      description: '성남시청 ZEB 영업건 게시판에 영업 메모가 남았습니다.',
      primaryActionLabel: '게시글 보기',
      secondaryActionLabel: '같은 영업건에 추가 작성',
      homeActionLabel: '홈으로 가기',
    })
  })

  it('creates a clear support request completion state', () => {
    expect(createPartnerActionCompletion('supportRequest', 'OO공장 EMS')).toEqual({
      title: '지원 요청이 접수되었습니다',
      description: 'THEKIE가 OO공장 EMS 영업건의 요청을 확인하고 게시판에 답변합니다.',
      primaryActionLabel: '요청 보기',
      secondaryActionLabel: '같은 영업건에 추가 작성',
      homeActionLabel: '홈으로 가기',
    })
  })

  it('creates a clear progress share completion state', () => {
    expect(createPartnerActionCompletion('progressResult', '국립시설 개선')).toEqual({
      title: '진행 결과가 공유되었습니다',
      description: '국립시설 개선 영업건의 금액, 일정, 수주 확률이 THEKIE에 공유되었습니다.',
      primaryActionLabel: '결과 보기',
      secondaryActionLabel: '같은 영업건에 추가 작성',
      homeActionLabel: '홈으로 가기',
    })
  })
})
