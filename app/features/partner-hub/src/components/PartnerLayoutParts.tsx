import { Bell, ClipboardCheck, FileText, Home, MessageSquareText, UserRound } from 'lucide-react'
import { getPartnerActiveTab, getPartnerTabItems } from '../client/partnerNavigationPresentation'
import type { PartnerView } from '../types/domain'

export function PartnerHeader({ partnerName, openPartner, pendingAlertCount }: { partnerName: string; openPartner: (view: PartnerView) => void; pendingAlertCount: number }) {
  return (
    <header className="phone-header">
      <div>
        <span>THEKIE Partners</span>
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
  const icons = {
    home: Home,
    opportunities: ClipboardCheck,
    board: MessageSquareText,
    materials: FileText,
    my: UserRound,
  }
  const tabs = getPartnerTabItems()
  const activeTab = getPartnerActiveTab(active)
  return (
    <nav className="tabbar" aria-label="파트너 하단 탭">
      {tabs.map((tab) => {
        const Icon = icons[tab.id]
        return (
          <button type="button" className={activeTab === tab.id ? 'active' : ''} key={tab.id} onClick={() => openPartner(tab.id)}>
            <Icon size={20} />
            {tab.label}
          </button>
        )
      })}
    </nav>
  )
}
