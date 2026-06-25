export type PartnerActionCompletionKind = 'salesMemo' | 'supportRequest' | 'progressResult'

export type PartnerActionCompletion = {
  title: string
  description: string
  primaryActionLabel: string
  secondaryActionLabel: string
  homeActionLabel: string
}

export function createPartnerActionCompletion(kind: PartnerActionCompletionKind, opportunityTitle: string): PartnerActionCompletion {
  if (kind === 'supportRequest') {
    return {
      title: '지원 요청이 접수되었습니다',
      description: `THEKIE가 ${opportunityTitle} 영업건의 요청을 확인하고 게시판에 답변합니다.`,
      primaryActionLabel: '요청 보기',
      secondaryActionLabel: '같은 영업건에 추가 작성',
      homeActionLabel: '홈으로 가기',
    }
  }

  if (kind === 'progressResult') {
    return {
      title: '진행 결과가 공유되었습니다',
      description: `${opportunityTitle} 영업건의 금액, 일정, 수주 확률이 THEKIE에 공유되었습니다.`,
      primaryActionLabel: '결과 보기',
      secondaryActionLabel: '같은 영업건에 추가 작성',
      homeActionLabel: '홈으로 가기',
    }
  }

  return {
    title: '게시글이 등록되었습니다',
    description: `${opportunityTitle} 영업건 게시판에 영업 메모가 남았습니다.`,
    primaryActionLabel: '게시글 보기',
    secondaryActionLabel: '같은 영업건에 추가 작성',
    homeActionLabel: '홈으로 가기',
  }
}
