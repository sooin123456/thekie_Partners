import { describe, expect, it } from 'vitest'
import type { Memo } from '../types/domain'
import { filterPartnerMemos, partnerMemoFilters } from './partnerMemoInboxUtils'

describe('partner memo inbox utils', () => {
  it('keeps the memo inbox filter labels stable for the mobile UI', () => {
    expect(partnerMemoFilters).toEqual(['전체', '내 메모', 'THEKIE 공유', '추가정보', '완료'])
  })

  it('filters partner memos by sharing and response status', () => {
    const draft = memo({ id: 1, shared: false, status: '내 메모', title: '임시 메모' })
    const shared = memo({ id: 2, shared: true, status: '검토중', title: '공유 메모' })
    const needsInfo = memo({ id: 3, shared: true, status: '추가정보 요청', title: '추가정보 메모' })
    const done = memo({ id: 4, shared: true, status: '완료', title: '완료 메모' })
    const memos = [draft, shared, needsInfo, done]

    expect(filterPartnerMemos(memos, '전체').map((item) => item.id)).toEqual([1, 2, 3, 4])
    expect(filterPartnerMemos(memos, '내 메모').map((item) => item.id)).toEqual([1])
    expect(filterPartnerMemos(memos, 'THEKIE 공유').map((item) => item.id)).toEqual([2, 3, 4])
    expect(filterPartnerMemos(memos, '추가정보').map((item) => item.id)).toEqual([3])
    expect(filterPartnerMemos(memos, '완료').map((item) => item.id)).toEqual([4])
  })
})

function memo(input: Partial<Memo>): Memo {
  return {
    id: 1,
    title: 'OO공장 메모',
    body: '고객이 EMS 자료를 요청했습니다.',
    originalBody: '고객이 EMS 자료를 요청했습니다.',
    aiSummary: 'EMS 자료 요청',
    tags: ['자료 요청'],
    status: '내 메모',
    shared: false,
    date: '오늘 14:20',
    partner: '그린컨설팅',
    partnerType: '영업 파트너',
    comments: [],
    attachments: [],
    changed: '방금',
    versions: [],
    ...input,
  }
}
