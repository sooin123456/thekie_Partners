import type { AlertItem, Comment, Memo, MemoStatus, MemoVersion, MemoVersionEvent } from '../types/domain'

export type ShareSummary = {
  title: string
  category: string
  tags: string[]
  missing: string[]
  canShare: boolean
}

type CommentInput = {
  author: string
  role: Comment['role']
  body: string
}

const nowLabel = () => {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

const todayLabel = () => `오늘 ${nowLabel()}`

function buildMemoSummary(summary: ShareSummary): string {
  const missingCopy = summary.missing.length ? `부족정보: ${summary.missing.join(', ')}` : '필수정보 대체로 확인'
  return `${summary.category} / ${summary.title}. ${missingCopy}`
}

function appendMemoVersion(memo: Memo, event: MemoVersionEvent, actor: string, body: string, aiSummary: string, at = todayLabel()): MemoVersion[] {
  const versions = memo.versions ?? []
  return [
    ...versions,
    {
      version: versions.length + 1,
      event,
      actor,
      at,
      body,
      aiSummary,
    },
  ]
}

export function generateShareSummary(body: string): ShareSummary {
  const normalized = body.toLowerCase()
  const isZeb = /zeb|제로|인증|등급|도면/.test(normalized)
  const isCarbon = /탄소|esg|배출/.test(normalized)
  const isMetering = /계량|계측|스마트미터|전기요금|ems|rtu|사용량/.test(normalized)
  const category = isZeb ? 'ZEB 검토' : isCarbon ? '탄소관리' : isMetering ? 'EMS/계측 상담' : '고객소개'
  const unknownPattern = /모름|아직|나중|미정|없음|확인 필요/
  const hasAddress = /서울|부산|대구|인천|광주|대전|울산|세종|시 |구 |군 |로 |길 /.test(body) && !/주소.{0,8}(모름|아직|미정|확인 필요)/.test(body)
  const hasDrawing = /pdf|xlsx|엑셀|첨부/.test(normalized) || (/도면|사진/.test(normalized) && !unknownPattern.test(normalized))
  const missing = [
    hasAddress ? '' : '주소',
    hasDrawing ? '' : '도면 또는 현장 사진',
    /연면적|㎡|m2|평|층/.test(normalized) ? '' : '연면적/층수',
  ].filter(Boolean)

  return {
    title: body.slice(0, 24) || '새 고객 메모',
    category,
    tags: ['고객소개', category].filter((tag, index, array) => array.indexOf(tag) === index),
    missing,
    canShare: true,
  }
}

export function createMemoDraft(body: string): Memo {
  const summary = generateShareSummary(body)
  const aiSummary = buildMemoSummary(summary)
  const createdAt = todayLabel()

  return {
    id: Date.now(),
    title: summary.title,
    body,
    originalBody: body,
    aiSummary,
    tags: summary.tags,
    status: '내 메모',
    shared: false,
    date: createdAt,
    partner: '그린컨설팅',
    partnerType: '영업 파트너',
    attachments: [],
    changed: `${createdAt} 작성`,
    comments: [],
    versions: [
      {
        version: 1,
        event: 'created',
        actor: '파트너',
        at: createdAt,
        body,
        aiSummary,
      },
    ],
  }
}

export function shareMemoWithThekie(memo: Memo, summaryText: string): { memo: Memo; alert: AlertItem } {
  const sharedAt = todayLabel()
  const originalBody = memo.originalBody ?? memo.body
  const aiSummary = summaryText.trim() || memo.aiSummary || buildMemoSummary(generateShareSummary(memo.body))
  const comment: Comment = {
    author: 'THEKIE 접수봇',
    role: 'admin',
    time: '방금',
    body: `THEKIE 공유가 접수되었습니다. ${aiSummary}`,
  }

  const baseMemo = {
    ...memo,
    originalBody,
    aiSummary,
  }

  return {
    memo: {
      ...baseMemo,
      shared: true,
      sharedAt,
      status: '접수됨',
      comments: [comment, ...memo.comments],
      changed: `${sharedAt} 공유`,
      versions: appendMemoVersion(baseMemo, 'shared', memo.partner, originalBody, aiSummary, sharedAt),
    },
    alert: {
      title: 'THEKIE 공유 접수',
      body: `${memo.title} 메모가 접수되었습니다.`,
      meta: '앱 알림 + 이메일 발송 예정',
    },
  }
}

export function addCommentToMemo(memo: Memo, input: CommentInput): { memo: Memo; alert: AlertItem } {
  const comment: Comment = {
    author: input.author,
    role: input.role,
    time: '방금',
    body: input.body,
  }

  return {
    memo: {
      ...memo,
      comments: [...memo.comments, comment],
      changed: `${todayLabel()} 댓글`,
      versions: appendMemoVersion(memo, 'commented', input.author, memo.originalBody ?? memo.body, memo.aiSummary ?? ''),
    },
    alert: {
      title: input.role === 'admin' ? '관리자 댓글' : '파트너 댓글',
      body: input.body,
      meta: '앱 알림 + 이메일 발송됨',
    },
  }
}

export function updateMemoStatus(memo: Memo, status: MemoStatus): { memo: Memo; alert: AlertItem } {
  return {
    memo: {
      ...memo,
      status,
      changed: `${todayLabel()} 상태 변경`,
      versions: appendMemoVersion(memo, 'status_changed', 'THEKIE 운영팀', memo.originalBody ?? memo.body, memo.aiSummary ?? ''),
    },
    alert: {
      title: '메모 상태 변경',
      body: `${memo.title} 상태가 ${status}(으)로 변경되었습니다.`,
      meta: '앱 알림 + 이메일 발송됨',
    },
  }
}
