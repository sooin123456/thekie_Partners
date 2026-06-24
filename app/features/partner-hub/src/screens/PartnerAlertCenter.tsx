import { useState } from 'react'
import { Bell, ChevronRight } from 'lucide-react'
import { countPendingOpportunityAlerts, filterPartnerAlerts, partnerAlertFilters, sortPartnerAlerts, type PartnerAlertFilter } from '../client/partnerAlerts'
import type { AlertItem, PartnerView } from '../types/domain'
import { PageTitle } from '../components/SharedUi'

export function AlertCenter({ alerts, openPartner, openOpportunity, markAlertRead }: { alerts: AlertItem[]; openPartner: (view: PartnerView) => void; openOpportunity: (id: number) => void; markAlertRead: (alert: AlertItem) => void }) {
  const [activeFilter, setActiveFilter] = useState<PartnerAlertFilter>(() => (countPendingOpportunityAlerts(alerts) > 0 ? '처리 필요' : '전체'))
  const alertCounts: Record<PartnerAlertFilter, number> = {
    '처리 필요': countPendingOpportunityAlerts(alerts),
    전체: alerts.length,
    읽음: alerts.filter((alert) => alert.read).length,
  }
  const visibleAlerts = sortPartnerAlerts(filterPartnerAlerts(alerts, activeFilter))
  const runAlertAction = (alert: AlertItem) => {
    if (!alert.action) return
    markAlertRead(alert)
    if (alert.action.type === 'opportunity' && alert.action.opportunityId !== undefined) {
      openOpportunity(alert.action.opportunityId)
      return
    }
    if (alert.action.type === 'partnerView' && alert.action.view) {
      openPartner(alert.action.view)
    }
  }

  return (
    <div className="alert-screen">
      <PageTitle title="알림센터" desc="관리자 댓글, 추가자료 요청, 상태 변경은 앱 알림과 이메일로 함께 전달됩니다." />
      <div className="alert-filter-row" aria-label="알림 필터">
        {partnerAlertFilters.map((filter) => (
          <button type="button" className={activeFilter === filter ? 'active' : ''} key={filter} onClick={() => setActiveFilter(filter)}>
            {filter}<span>{alertCounts[filter]}</span>
          </button>
        ))}
      </div>
      <div className="alert-list">
        {visibleAlerts.length ? visibleAlerts.map((alert) => (
          <button type="button" className={[alert.action ? 'actionable' : '', alert.read ? 'read' : ''].filter(Boolean).join(' ')} key={`${alert.title}-${alert.meta}`} onClick={() => runAlertAction(alert)} disabled={!alert.action}>
            <Bell size={18} />
            <div>
              <strong>{alert.title}</strong>
              <p>{alert.body}</p>
              <span>{alert.action?.label ?? alert.meta}</span>
            </div>
            {alert.action && <ChevronRight size={16} />}
          </button>
        )) : (
          <div className="alert-empty-state">
            <strong>{activeFilter} 알림이 없습니다</strong>
            <p>새로운 THEKIE 답변이나 요청이 생기면 이곳에 표시됩니다.</p>
            {activeFilter !== '전체' && <button type="button" onClick={() => setActiveFilter('전체')}>전체 보기</button>}
          </div>
        )}
      </div>
      <section className="summary-only">
        <strong>이메일 발송 기준</strong>
        <p>추가정보 요청, 관리자 댓글, 상태 변경, ZEB 검토 결과 갱신 시 파트너 담당자 이메일로 발송합니다.</p>
        <button type="button" onClick={() => openPartner('memo')}>공유 메모 확인</button>
      </section>
    </div>
  )
}
