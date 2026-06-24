import type { Memo } from '../types/domain'

export function cloneMemo(memo: Memo): Memo {
  const originalBody = memo.originalBody ?? memo.body
  const aiSummary = memo.aiSummary ?? `${memo.tags[0] ?? '고객소개'} 메모: ${memo.title}`
  const versions = memo.versions?.length
    ? memo.versions.map((version) => ({ ...version }))
    : [{
        version: 1,
        event: 'created' as const,
        actor: memo.partner,
        at: memo.date,
        body: originalBody,
        aiSummary,
      }]

  return {
    ...memo,
    originalBody,
    aiSummary,
    versions,
    sharedAt: memo.sharedAt ?? (memo.shared ? memo.changed : undefined),
    tags: [...memo.tags],
    attachments: [...memo.attachments],
    comments: memo.comments.map((comment) => ({ ...comment })),
  }
}

export function extractAddressHint(body: string) {
  const match = body.match(/([가-힣]+(?:시|도)\s?[가-힣]+(?:구|군|시)?)/)
  return match?.[1] ?? ''
}

export function extractBuildingUseHint(body: string) {
  if (/공장|제조/i.test(body)) return '공장'
  if (/업무|사무|오피스/i.test(body)) return '업무시설'
  if (/학교|교육/i.test(body)) return '교육연구시설'
  if (/병원|의료/i.test(body)) return '의료시설'
  if (/공공|관공서|청사/i.test(body)) return '공공업무시설'
  return ''
}
