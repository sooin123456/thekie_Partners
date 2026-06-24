import { describe, expect, it } from 'vitest'
import type { AlertItem } from '../types/domain'
import { countPendingOpportunityAlerts, filterPartnerAlerts, sortPartnerAlerts } from './partnerAlerts'

describe('partner alerts', () => {
  it('counts only unread opportunity alerts as pending work', () => {
    const alerts = [
      alert({ title: '답변 도착', action: { type: 'opportunity', opportunityId: 1 } }),
      alert({ title: '읽은 답변', read: true, action: { type: 'opportunity', opportunityId: 2 } }),
      alert({ title: '자료실', action: { type: 'partnerView', view: 'materials' } }),
    ]

    expect(countPendingOpportunityAlerts(alerts)).toBe(1)
  })

  it('filters pending and read alert buckets', () => {
    const unreadOpportunity = alert({ title: '답변 도착', action: { type: 'opportunity', opportunityId: 1 } })
    const readOpportunity = alert({ title: '읽은 답변', read: true, action: { type: 'opportunity', opportunityId: 2 } })
    const material = alert({ title: '자료실', action: { type: 'partnerView', view: 'materials' } })

    expect(filterPartnerAlerts([unreadOpportunity, readOpportunity, material], '처리 필요')).toEqual([unreadOpportunity])
    expect(filterPartnerAlerts([unreadOpportunity, readOpportunity, material], '읽음')).toEqual([readOpportunity])
  })

  it('sorts pending opportunity alerts before other actionable alerts', () => {
    const material = alert({ title: '자료실', action: { type: 'partnerView', view: 'materials' } })
    const unreadOpportunity = alert({ title: '답변 도착', action: { type: 'opportunity', opportunityId: 1 } })

    expect(sortPartnerAlerts([material, unreadOpportunity]).map((item) => item.title)).toEqual(['답변 도착', '자료실'])
  })
})

function alert(input: Partial<AlertItem>): AlertItem {
  return {
    title: '알림',
    body: '알림 내용',
    meta: '오늘',
    ...input,
  }
}
