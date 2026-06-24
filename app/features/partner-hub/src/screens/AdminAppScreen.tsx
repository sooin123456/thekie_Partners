import { useState } from 'react'
import { Calculator, ClipboardCheck, FileText, LayoutDashboard, MessageSquareText, Settings, ShieldCheck } from 'lucide-react'
import { countAdminBoardInboxOpenWork } from '../client/adminBoardInboxFilters'
import type { AdminOpportunityCreateInput } from '../client/apiClient'
import type { AdminView, MaterialItem, Memo, MemoStatus, NewsItem, PartnerView } from '../types/domain'
import type { AdminBoardInboxItem, AdminPartnerAccount, AdminZebCaseView, AuditLogItem, BoardItemRecord, BoardItemVisibility, EmailOutboxItem, InternalMemoNote, OpportunityRecord, PartnerAccount, PartnerRequestRecord, ReviewFile, SupportRequestStatus } from '../types/productionContracts'
import type { RuntimeDoctorReport } from '../types/runtimeDoctor'
import { AdminContent } from '../components/AdminContent'
import { AdminDashboard } from '../components/AdminDashboard'
import { AdminPartners } from '../components/AdminPartners'
import { AdminSettings } from '../components/AdminSettings'
import { AdminMemoDetail } from './AdminMemoDetailScreen'
import { AdminOpportunity } from './AdminOpportunityScreen'
import { AdminZebDetail } from './AdminZebDetailScreen'

export function AdminApp({
  active,
  setActive,
  memoList,
  selectedMemo,
  setSelectedMemoId,
  openPartner,
  addMemoComment,
  changeMemoStatus,
  createInternalMemoNote,
  internalMemoNotes,
  convertMemoToOpportunity,
  convertMemoToZebCase,
  opportunities,
  refreshOpportunities,
  updateOpportunity,
  createOpportunity,
  listBoardItems,
  createBoardResponse,
  changeBoardItemStatus,
  adminBoardInbox,
  refreshAdminBoardInbox,
  partnerRequests,
  refreshPartnerRequests,
  partnerAccounts,
  refreshPartnerAccounts,
  createPartnerAccount,
  updatePartnerAccount,
  resetPartnerPassword,
  adminZebCases,
  refreshAdminZebCases,
  setReviewFileScanStatus,
  downloadReviewFile,
  deleteReviewFile,
  adminName,
  logoutAdmin,
  materialList,
  newsList,
  createMaterial,
  updateMaterial,
  createNews,
  updateNews,
  toggleMaterialPublished,
  toggleNewsPublished,
  dispatchEmails,
  emailDispatchSummary,
  emailOutboxItems,
  refreshEmailOutbox,
  auditLogs,
  refreshAuditLogs,
  runtimeDoctor,
  refreshRuntimeDoctor,
}: {
  active: AdminView
  setActive: (view: AdminView) => void
  memoList: Memo[]
  selectedMemo: Memo
  setSelectedMemoId: (id: number) => void
  openPartner: (view: PartnerView) => void
  addMemoComment: (memo: Memo, body: string, role?: 'partner' | 'admin') => void
  changeMemoStatus: (memo: Memo, status: MemoStatus) => void
  createInternalMemoNote: (memo: Memo, body: string) => Promise<void>
  internalMemoNotes: InternalMemoNote[]
  convertMemoToOpportunity: (memo: Memo) => Promise<void>
  convertMemoToZebCase: (memo: Memo) => Promise<void>
  opportunities: OpportunityRecord[]
  refreshOpportunities: () => Promise<void>
  updateOpportunity: (opportunityId: number, input: Partial<Omit<OpportunityRecord, 'id' | 'sourceMemoId' | 'assignedPartnerIds' | 'partnerName' | 'partnerType' | 'title' | 'createdBy' | 'createdAt' | 'daysSinceRegistered'>>) => Promise<void>
  createOpportunity: (input: AdminOpportunityCreateInput) => Promise<void>
  listBoardItems: (opportunityId: number) => Promise<BoardItemRecord[]>
  createBoardResponse: (opportunityId: number, input: { parentBoardItemId?: number; body: string; visibility?: BoardItemVisibility }) => Promise<void>
  changeBoardItemStatus: (boardItemId: number, status: SupportRequestStatus, internalNote?: string) => Promise<void>
  adminBoardInbox: AdminBoardInboxItem[]
  refreshAdminBoardInbox: () => Promise<void>
  partnerRequests: PartnerRequestRecord[]
  refreshPartnerRequests: () => Promise<void>
  partnerAccounts: AdminPartnerAccount[]
  refreshPartnerAccounts: () => Promise<void>
  createPartnerAccount: (input: Pick<PartnerAccount, 'partnerName' | 'email' | 'partnerType'>) => Promise<void>
  updatePartnerAccount: (partnerId: number, input: Partial<Pick<PartnerAccount, 'partnerType' | 'status'>>) => Promise<void>
  resetPartnerPassword: (partnerId: number) => Promise<void>
  adminZebCases: AdminZebCaseView[]
  refreshAdminZebCases: () => Promise<void>
  setReviewFileScanStatus: (file: ReviewFile, scanStatus: ReviewFile['scanStatus']) => Promise<void>
  downloadReviewFile: (file: ReviewFile) => Promise<void>
  deleteReviewFile: (file: ReviewFile) => Promise<void>
  adminName: string
  logoutAdmin: () => void
  materialList: MaterialItem[]
  newsList: NewsItem[]
  createMaterial: (input: Omit<MaterialItem, 'id'>) => Promise<void>
  updateMaterial: (material: MaterialItem, input: Partial<Omit<MaterialItem, 'id'>>) => Promise<void>
  createNews: (input: Omit<NewsItem, 'id'>) => Promise<void>
  updateNews: (newsItem: NewsItem, input: Partial<Omit<NewsItem, 'id'>>) => Promise<void>
  toggleMaterialPublished: (material: MaterialItem) => Promise<void>
  toggleNewsPublished: (newsItem: NewsItem) => Promise<void>
  dispatchEmails: () => Promise<void>
  emailDispatchSummary: { sent: number; failed: number } | null
  emailOutboxItems: EmailOutboxItem[]
  refreshEmailOutbox: () => Promise<void>
  auditLogs: AuditLogItem[]
  refreshAuditLogs: () => Promise<void>
  runtimeDoctor: RuntimeDoctorReport | null
  refreshRuntimeDoctor: () => Promise<void>
}) {
  const [dashboardFocusItem, setDashboardFocusItem] = useState<AdminBoardInboxItem | undefined>()
  const [dashboardAgentFilter, setDashboardAgentFilter] = useState('전체')
  const nav = [
    { id: 'dashboard' as const, label: '대시보드', icon: LayoutDashboard },
    { id: 'sharedMemo' as const, label: '공유 메모', icon: MessageSquareText },
    { id: 'adminZeb' as const, label: 'ZEB 검토', icon: Calculator },
    { id: 'opportunity' as const, label: '영업기회', icon: ClipboardCheck },
    { id: 'partners' as const, label: '파트너', icon: ShieldCheck },
    { id: 'content' as const, label: '자료/공지', icon: FileText },
    { id: 'settings' as const, label: '설정', icon: Settings },
  ]
  const openBoardWorkCount = countAdminBoardInboxOpenWork(adminBoardInbox)

  const selectAdminView = (view: AdminView) => {
    setDashboardFocusItem(undefined)
    setDashboardAgentFilter('전체')
    setActive(view)
    if (view === 'adminZeb') {
      void refreshAdminZebCases()
    }
    if (view === 'settings') {
      void refreshAuditLogs()
      void refreshEmailOutbox()
      void refreshRuntimeDoctor()
    }
    if (view === 'opportunity') {
      void refreshOpportunities()
      void refreshPartnerRequests()
      void refreshPartnerAccounts()
      void refreshAdminBoardInbox()
    }
    if (view === 'partners') {
      void refreshPartnerAccounts()
    }
    if (view === 'dashboard') {
      void refreshPartnerRequests()
      void refreshAdminBoardInbox()
    }
  }

  const focusBoardItemFromDashboard = (item: AdminBoardInboxItem) => {
    setDashboardFocusItem(item)
    setDashboardAgentFilter('전체')
    setActive('opportunity')
    void refreshOpportunities()
    void refreshPartnerRequests()
    void refreshPartnerAccounts()
    void refreshAdminBoardInbox()
  }

  const focusAgentWorkloadFromDashboard = (agentName: string) => {
    setDashboardFocusItem(undefined)
    setDashboardAgentFilter(agentName)
    setActive('opportunity')
    void refreshOpportunities()
    void refreshPartnerRequests()
    void refreshPartnerAccounts()
    void refreshAdminBoardInbox()
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <button type="button" className="admin-logo" onClick={() => openPartner('home')}>THEKIE</button>
        <div className="admin-account">
          <span>관리자</span>
          <strong>{adminName}</strong>
        </div>
        <nav>
          {nav.map((item) => (
            <button type="button" className={active === item.id ? 'active' : ''} key={item.id} onClick={() => selectAdminView(item.id)}>
              <item.icon size={18} />
              <span>{item.label}</span>
              {item.id === 'opportunity' && openBoardWorkCount > 0 && <b>{openBoardWorkCount > 99 ? '99+' : openBoardWorkCount}</b>}
            </button>
          ))}
        </nav>
        <button type="button" className="admin-back" onClick={() => openPartner('home')}>파트너 앱으로 이동</button>
        <button type="button" className="admin-back" onClick={logoutAdmin}>관리자 로그아웃</button>
      </aside>
      <main className="admin-main">
        {active === 'dashboard' && <AdminDashboard memoList={memoList} partnerRequests={partnerRequests} opportunities={opportunities} adminBoardInbox={adminBoardInbox} partnerAccounts={partnerAccounts} listBoardItems={listBoardItems} refreshPartnerRequests={refreshPartnerRequests} refreshAdminBoardInbox={refreshAdminBoardInbox} setSelectedMemoId={setSelectedMemoId} setActive={selectAdminView} focusBoardItem={focusBoardItemFromDashboard} focusAgentWorkload={focusAgentWorkloadFromDashboard} />}
        {active === 'sharedMemo' && <AdminMemoDetail memoList={memoList} selectedMemo={selectedMemo} setSelectedMemoId={setSelectedMemoId} addMemoComment={addMemoComment} changeMemoStatus={changeMemoStatus} createInternalMemoNote={createInternalMemoNote} internalMemoNotes={internalMemoNotes} convertMemoToOpportunity={convertMemoToOpportunity} convertMemoToZebCase={convertMemoToZebCase} />}
        {active === 'adminZeb' && <AdminZebDetail adminZebCases={adminZebCases} refreshAdminZebCases={refreshAdminZebCases} setReviewFileScanStatus={setReviewFileScanStatus} downloadReviewFile={downloadReviewFile} deleteReviewFile={deleteReviewFile} />}
        {active === 'opportunity' && <AdminOpportunity opportunities={opportunities} adminBoardInbox={adminBoardInbox} initialFocusItem={dashboardFocusItem} initialAgentFilter={dashboardAgentFilter} refreshAdminBoardInbox={refreshAdminBoardInbox} partnerRequests={partnerRequests} refreshPartnerRequests={refreshPartnerRequests} setSelectedMemoId={setSelectedMemoId} setActive={selectAdminView} refreshOpportunities={refreshOpportunities} updateOpportunity={updateOpportunity} createOpportunity={createOpportunity} listBoardItems={listBoardItems} createBoardResponse={createBoardResponse} changeBoardItemStatus={changeBoardItemStatus} partnerAccounts={partnerAccounts} />}
        {active === 'partners' && <AdminPartners partnerAccounts={partnerAccounts} opportunities={opportunities} listBoardItems={listBoardItems} refreshPartnerAccounts={refreshPartnerAccounts} createPartnerAccount={createPartnerAccount} updatePartnerAccount={updatePartnerAccount} resetPartnerPassword={resetPartnerPassword} />}
        {active === 'content' && <AdminContent materialList={materialList} newsList={newsList} createMaterial={createMaterial} updateMaterial={updateMaterial} createNews={createNews} updateNews={updateNews} toggleMaterialPublished={toggleMaterialPublished} toggleNewsPublished={toggleNewsPublished} />}
        {active === 'settings' && <AdminSettings dispatchEmails={dispatchEmails} emailDispatchSummary={emailDispatchSummary} emailOutboxItems={emailOutboxItems} refreshEmailOutbox={refreshEmailOutbox} auditLogs={auditLogs} refreshAuditLogs={refreshAuditLogs} runtimeDoctor={runtimeDoctor} refreshRuntimeDoctor={refreshRuntimeDoctor} />}
      </main>
    </div>
  )
}
