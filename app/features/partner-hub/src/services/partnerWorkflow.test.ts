import { describe, expect, it } from 'vitest'
import { memos } from '../data/mockData'
import {
  addCommentToMemo,
  createMemoDraft,
  generateShareSummary,
  shareMemoWithThekie,
  updateMemoStatus,
} from './partnerWorkflow'

describe('partner memo workflow', () => {
  it('creates a private memo draft from a quick note', () => {
    const draft = createMemoDraft('OO빌딩에서 전기요금이 높고 태양광 설치 가능 여부를 물어봄')

    expect(draft.shared).toBe(false)
    expect(draft.status).toBe('내 메모')
    expect(draft.tags).toContain('고객소개')
    expect(draft.body).toContain('태양광')
    expect(draft.originalBody).toBe('OO빌딩에서 전기요금이 높고 태양광 설치 가능 여부를 물어봄')
    expect(draft.aiSummary).toContain('태양광')
    expect(draft.versions).toHaveLength(1)
    expect(draft.versions[0]).toMatchObject({
      version: 1,
      event: 'created',
      body: 'OO빌딩에서 전기요금이 높고 태양광 설치 가능 여부를 물어봄',
    })
  })

  it('generates a share summary with missing information instead of blocking unknown users', () => {
    const summary = generateShareSummary('ZEB 가능성 궁금. 주소는 아직 모름. 도면도 나중에 받기로 함')

    expect(summary.category).toBe('ZEB 검토')
    expect(summary.missing).toContain('주소')
    expect(summary.missing).toContain('도면 또는 현장 사진')
    expect(summary.canShare).toBe(true)
  })

  it('shares a memo with THEKIE and creates a partner-visible alert', () => {
    const result = shareMemoWithThekie(memos[3], 'AI가 고객소개와 탄소관리 상담으로 정리함')

    expect(result.memo.shared).toBe(true)
    expect(result.memo.status).toBe('접수됨')
    expect(result.memo.sharedAt).toContain('오늘')
    expect(result.memo.aiSummary).toBe('AI가 고객소개와 탄소관리 상담으로 정리함')
    expect(result.memo.originalBody).toBe(memos[3].body)
    expect(result.memo.versions.at(-1)).toMatchObject({
      version: (memos[3].versions?.length ?? 1) + 1,
      event: 'shared',
      aiSummary: 'AI가 고객소개와 탄소관리 상담으로 정리함',
    })
    expect(result.memo.comments[0].body).toContain('THEKIE 공유')
    expect(result.alert.title).toBe('THEKIE 공유 접수')
  })

  it('adds partner/admin comments and emits email-aware alert copy', () => {
    const result = addCommentToMemo(memos[0], {
      author: 'THEKIE 운영팀',
      role: 'admin',
      body: '고객에게 12개월 전기요금 자료를 요청해주세요.',
    })

    expect(result.memo.comments).toHaveLength(memos[0].comments.length + 1)
    expect(result.alert.meta).toContain('이메일')
  })

  it('updates status with audit-friendly notification text', () => {
    const result = updateMemoStatus(memos[0], '제안 준비')

    expect(result.memo.status).toBe('제안 준비')
    expect(result.alert.body).toContain('제안 준비')
  })
})
