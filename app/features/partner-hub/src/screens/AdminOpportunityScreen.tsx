import { useCallback, useEffect, useState } from 'react'
import { ClipboardCheck } from 'lucide-react'
import type { AdminView } from '../types/domain'
import type { AdminBoardInboxItem, AdminPartnerAccount, BoardItemRecord, BoardItemVisibility, OpportunityRecord, PartnerRequestRecord, SupportRequestStatus } from '../types/productionContracts'
import type { AdminOpportunityCreateInput } from '../client/apiClient'
import { AdminBoardInbox } from '../components/AdminBoardInbox'
import { AdminOpportunityBoard } from '../components/AdminOpportunityBoard'
import { AdminOpportunityCreateForm } from '../components/AdminOpportunityCreateForm'
import { AdminHeader, PanelHead } from '../components/AdminLayoutParts'
import { PartnerRequestInbox } from '../components/AdminSharedWidgets'
import { compareAdminOpportunities, emptyOpportunityBoardSummary, summarizeOpportunityBoard, type OpportunityBoardSummary } from '../components/adminOpportunityUtils'
import { formatKrw } from '../components/partnerOpportunityBoardUtils'

export function AdminOpportunity({
  opportunities,
  adminBoardInbox,
  initialFocusItem,
  initialAgentFilter,
  refreshAdminBoardInbox,
  partnerRequests,
  refreshPartnerRequests,
  setSelectedMemoId,
  setActive,
  refreshOpportunities,
  updateOpportunity,
  createOpportunity,
  listBoardItems,
  createBoardResponse,
  changeBoardItemStatus,
  partnerAccounts,
}: {
  opportunities: OpportunityRecord[]
  adminBoardInbox: AdminBoardInboxItem[]
  initialFocusItem?: AdminBoardInboxItem
  initialAgentFilter?: string
  refreshAdminBoardInbox: () => Promise<void>
  partnerRequests: PartnerRequestRecord[]
  refreshPartnerRequests: () => Promise<void>
  setSelectedMemoId: (id: number) => void
  setActive: (view: AdminView) => void
  refreshOpportunities: () => Promise<void>
  updateOpportunity: (opportunityId: number, input: Partial<Omit<OpportunityRecord, 'id' | 'sourceMemoId' | 'assignedPartnerIds' | 'partnerName' | 'partnerType' | 'title' | 'createdBy' | 'createdAt' | 'daysSinceRegistered'>>) => Promise<void>
  createOpportunity: (input: AdminOpportunityCreateInput) => Promise<void>
  listBoardItems: (opportunityId: number) => Promise<BoardItemRecord[]>
  createBoardResponse: (opportunityId: number, input: { parentBoardItemId?: number; body: string; visibility?: BoardItemVisibility }) => Promise<void>
  changeBoardItemStatus: (boardItemId: number, status: SupportRequestStatus, internalNote?: string) => Promise<void>
  partnerAccounts: AdminPartnerAccount[]
}) {
  const stages: OpportunityRecord['stage'][] = ['상담 예정', '견적 준비', '제안 진행', '계약', '보류', '실패']
  const priorities: OpportunityRecord['priority'][] = ['낮음', '보통', '높음']
  const [query, setQuery] = useState(initialFocusItem?.opportunityTitle ?? '')
  const [stageFilter, setStageFilter] = useState<'전체' | OpportunityRecord['stage']>('전체')
  const [bidFilter, setBidFilter] = useState<'전체' | OpportunityRecord['bidStatus']>('전체')
  const [boardFilter, setBoardFilter] = useState<'전체' | '지원요청 미답변' | '실적 공유' | '답변완료' | '보드없음'>('전체')
  const [sortMode, setSortMode] = useState<'대응필요순' | '등록 빠른순' | '마감순' | '금액순'>('대응필요순')
  const [boardSummaries, setBoardSummaries] = useState<Record<number, OpportunityBoardSummary>>({})
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [focusedBoardItemId, setFocusedBoardItemId] = useState<number | undefined>(initialFocusItem?.boardItemId)
  const refreshOpportunitySummary = useCallback(async (opportunityId: number) => {
    try {
      const items = await listBoardItems(opportunityId)
      setBoardSummaries((current) => ({ ...current, [opportunityId]: summarizeOpportunityBoard(items) }))
    } catch {
      setBoardSummaries((current) => ({ ...current, [opportunityId]: emptyOpportunityBoardSummary() }))
    }
  }, [listBoardItems])

  useEffect(() => {
    let cancelled = false
    const loadSummaries = async () => {
      try {
        const entries = await Promise.all(opportunities.map(async (opportunity) => {
          const items = await listBoardItems(opportunity.id)
          return [opportunity.id, summarizeOpportunityBoard(items)] as const
        }))
        if (!cancelled) setBoardSummaries(Object.fromEntries(entries))
      } catch {
        if (!cancelled) setBoardSummaries({})
      }
    }
    void loadSummaries()
    return () => {
      cancelled = true
    }
  }, [listBoardItems, opportunities])

  const filteredOpportunities = opportunities.filter((opportunity) => {
    const summary = boardSummaries[opportunity.id] ?? emptyOpportunityBoardSummary()
    const queryText = query.trim().toLowerCase()
    const matchesQuery = !queryText || [
      opportunity.title,
      opportunity.partnerName,
      opportunity.localGovernment,
      opportunity.ownerDepartment,
      opportunity.contactPerson,
      opportunity.ministry,
      opportunity.procurementChannel,
      opportunity.internalNote,
    ].join(' ').toLowerCase().includes(queryText)
    const matchesStage = stageFilter === '전체' || opportunity.stage === stageFilter
    const matchesBid = bidFilter === '전체' || opportunity.bidStatus === bidFilter
    const matchesBoard = boardFilter === '전체'
      || (boardFilter === '지원요청 미답변' && summary.openSupportCount > 0)
      || (boardFilter === '실적 공유' && summary.progressResultCount > 0)
      || (boardFilter === '답변완료' && summary.doneSupportCount > 0)
      || (boardFilter === '보드없음' && summary.totalCount === 0)
    return matchesQuery && matchesStage && matchesBid && matchesBoard
  }).sort((left, right) => compareAdminOpportunities(left, right, boardSummaries, sortMode))

  return (
    <>
      <AdminHeader title="영업기회" desc="공유 메모에서 전환된 고객 소개와 상담 파이프라인을 관리합니다." />
      <section className="admin-panel board-inbox-panel">
        <PanelHead title="파트너 보드 대응함" desc="지원 요청, 답변 대기, 확인 완료 상태를 영업건과 함께 봅니다." action="새로고침" onAction={() => { void refreshAdminBoardInbox() }} />
        <AdminBoardInbox
          items={adminBoardInbox}
          initialAgentFilter={initialAgentFilter}
          focusOpportunity={(item) => {
            setQuery(item.opportunityTitle)
            setStageFilter('전체')
            setBidFilter('전체')
            setBoardFilter('전체')
            setFocusedBoardItemId(item.boardItemId)
          }}
        />
      </section>
      <section className="admin-panel partner-request-panel">
        <PanelHead title="문의 접수함" desc="파트너가 대충 남긴 상담 단서를 메모 상세에서 기회로 전환합니다." action="새로고침" onAction={() => { void refreshPartnerRequests() }} />
        <PartnerRequestInbox partnerRequests={partnerRequests} setSelectedMemoId={setSelectedMemoId} setActive={setActive} />
      </section>
      <section className="admin-panel">
        <PanelHead title="파이프라인 목록" desc="메모 원문은 파트너 앱에 남기고, 관리자는 기회 단계만 운영합니다." action="새로고침" onAction={() => { void refreshOpportunities() }} />
        <div className="opportunity-toolbar">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="고객/기관/현장/담당자 검색" />
          <select value={stageFilter} onChange={(event) => setStageFilter(event.target.value as typeof stageFilter)}>
            {(['전체', ...stages] as const).map((stage) => <option key={stage} value={stage}>{stage}</option>)}
          </select>
          <select value={bidFilter} onChange={(event) => setBidFilter(event.target.value as typeof bidFilter)}>
            {(['전체', '입찰 전', '입찰 후', '수의 검토', '미정'] as const).map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <select value={boardFilter} onChange={(event) => setBoardFilter(event.target.value as typeof boardFilter)}>
            {(['전체', '지원요청 미답변', '실적 공유', '답변완료', '보드없음'] as const).map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <select value={sortMode} onChange={(event) => setSortMode(event.target.value as typeof sortMode)}>
            {(['대응필요순', '등록 빠른순', '마감순', '금액순'] as const).map((mode) => <option key={mode} value={mode}>{mode}</option>)}
          </select>
          <button type="button" onClick={() => setShowCreateForm((current) => !current)}>{showCreateForm ? '등록 닫기' : '영업건 등록'}</button>
        </div>
        {showCreateForm && (
          <AdminOpportunityCreateForm
            partnerAccounts={partnerAccounts}
            createOpportunity={async (input) => {
              await createOpportunity(input)
              setShowCreateForm(false)
            }}
          />
        )}
        <div className="opportunity-board">
          {filteredOpportunities.length ? filteredOpportunities.map((opportunity) => {
            const summary = boardSummaries[opportunity.id] ?? emptyOpportunityBoardSummary()
            return (
            <article key={opportunity.id} className={[
              summary.openSupportCount > 0 ? 'needs-response' : '',
              focusedBoardItemId !== undefined && adminBoardInbox.some((item) => item.boardItemId === focusedBoardItemId && item.opportunityId === opportunity.id) ? 'focused-board-item' : '',
            ].filter(Boolean).join(' ')}>
              <div>
                <span>{opportunity.stage}</span>
                <strong>{opportunity.title}</strong>
                <small>{opportunity.partnerName} · {opportunity.partnerType} · 메모 #{opportunity.sourceMemoId}</small>
              </div>
              <div className="opportunity-board-summary">
                <span className={summary.openSupportCount > 0 ? 'attention' : ''}>미답변 {summary.openSupportCount}</span>
                <span>지원요청 {summary.supportCount}</span>
                <span className={summary.progressResultCount > 0 ? 'attention' : ''}>실적공유 {summary.progressResultCount}</span>
                <span>보드 {summary.totalCount}</span>
                <span>{summary.latestTitle || '최근 기록 없음'}</span>
              </div>
              <div className="opportunity-meta">
                <b>{formatKrw(opportunity.dealAmountKrw)}</b>
                <small>종료 {opportunity.projectEndDate} · 수주확률 {opportunity.winProbability}%</small>
              </div>
              <div className="opportunity-sales-grid">
                <span>등록 {opportunity.registeredAt} · D+{opportunity.daysSinceRegistered}</span>
                <span>{opportunity.localGovernment} · {opportunity.ownerDepartment}</span>
                <span>{opportunity.contactPerson}</span>
                <span>{opportunity.certificationType}</span>
                <span>{opportunity.procurementChannel} · {opportunity.bidStatus}</span>
                <span>{opportunity.ministry} · {opportunity.budgetRange}</span>
                <span>시작 {opportunity.projectStartDate}</span>
                <span>예상 마감 {opportunity.expectedCloseDate}</span>
                <span>부여 파트너 {opportunity.assignedPartnerIds.join(', ') || '없음'}</span>
                <span>{opportunity.internalNote || '내부 노트 없음'}</span>
              </div>
              <div className="opportunity-controls">
                <div>
                  {stages.map((stage) => (
                    <button type="button" className={opportunity.stage === stage ? 'active' : ''} key={stage} onClick={() => { void updateOpportunity(opportunity.id, { stage }) }}>{stage}</button>
                  ))}
                </div>
                <div>
                  {priorities.map((priority) => (
                    <button type="button" className={opportunity.priority === priority ? 'active' : ''} key={priority} onClick={() => { void updateOpportunity(opportunity.id, { priority }) }}>{priority}</button>
                  ))}
                </div>
                <div>
                  {(['입찰 전', '입찰 후', '수의 검토'] as const).map((bidStatus) => (
                    <button type="button" className={opportunity.bidStatus === bidStatus ? 'active' : ''} key={bidStatus} onClick={() => { void updateOpportunity(opportunity.id, { bidStatus }) }}>{bidStatus}</button>
                  ))}
                </div>
                <div>
                  {[30, 50, 70, 90].map((winProbability) => (
                    <button type="button" className={opportunity.winProbability === winProbability ? 'active' : ''} key={winProbability} onClick={() => { void updateOpportunity(opportunity.id, { winProbability }) }}>{winProbability}%</button>
                  ))}
                </div>
              </div>
              <AdminOpportunityBoard
                opportunity={opportunity}
                listBoardItems={listBoardItems}
                createBoardResponse={createBoardResponse}
                changeBoardItemStatus={changeBoardItemStatus}
                onBoardChanged={() => { void refreshOpportunitySummary(opportunity.id) }}
                focusedBoardItemId={focusedBoardItemId}
              />
            </article>
            )
          }) : (
            <div className="empty-opportunity">
              <ClipboardCheck size={28} />
              <strong>{opportunities.length ? '조건에 맞는 영업기회가 없습니다.' : '아직 전환된 영업기회가 없습니다.'}</strong>
              <p>{opportunities.length ? '검색어 또는 필터를 조정해주세요.' : '공유 메모 상세에서 전환하거나 관리자 등록으로 영업건을 만들 수 있습니다.'}</p>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
