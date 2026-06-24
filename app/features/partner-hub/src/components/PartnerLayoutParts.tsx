import { Bell, ClipboardCheck, FileText, Home, MessageSquareText, UserRound } from 'lucide-react'
import type { PartnerView } from '../types/domain'

export function PartnerHeader({ partnerName, openPartner, pendingAlertCount }: { partnerName: string; openPartner: (view: PartnerView) => void; pendingAlertCount: number }) {
  return (
    <header className="phone-header">
      <div>
        <span>마이 더키</span>
        <strong>{partnerName}</strong>
      </div>
      <div className="phone-header-actions">
        <button type="button" aria-label={`알림${pendingAlertCount > 0 ? ` ${pendingAlertCount}건` : ''}`} onClick={() => openPartner('alerts')}>
          <Bell size={19} />
          {pendingAlertCount > 0 && <span>{pendingAlertCount > 9 ? '9+' : pendingAlertCount}</span>}
        </button>
      </div>
    </header>
  )
}

export function PartnerTabs({ active, openPartner }: { active: PartnerView; openPartner: (view: PartnerView) => void }) {
  const tabs = [
    { id: 'home' as const, label: '홈', icon: Home },
    { id: 'opportunities' as const, label: '영업건', icon: ClipboardCheck },
    { id: 'memo' as const, label: '메모함', icon: MessageSquareText },
    { id: 'materials' as const, label: '자료실', icon: FileText },
    { id: 'my' as const, label: '마이', icon: UserRound },
  ]
  const activeTab = ['opportunityDetail', 'memoAction', 'supportAction', 'progressAction'].includes(active) ? 'opportunities' : active
  return (
    <nav className="tabbar" aria-label="파트너 하단 탭">
      {tabs.map((tab) => (
        <button type="button" className={activeTab === tab.id ? 'active' : ''} key={tab.id} onClick={() => openPartner(tab.id)}>
          <tab.icon size={20} />
          {tab.label}
        </button>
      ))}
    </nav>
  )
}
