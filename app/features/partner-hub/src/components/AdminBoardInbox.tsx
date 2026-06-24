import { useState } from 'react'
import { ChevronRight, MessageSquareText } from 'lucide-react'
import { buildAdminBoardInboxWorkSignals, countAdminBoardInboxDueStates, filterAdminBoardInboxEscalations, filterAdminBoardInboxItems, sortAdminBoardInboxItems, type AdminBoardInboxDueFilter, type AdminBoardInboxSortMode, type AdminBoardInboxStatusFilter } from '../client/adminBoardInboxFilters'
import { buildAdminAgentEscalationBadge, buildAdminBoardInboxTriagePlan, filterAdminBoardInboxItemsByAgent, summarizeAdminResponseAgentWorkloads } from '../client/adminResponseAgents'
import type { AdminBoardInboxItem } from '../types/productionContracts'

export function AdminBoardInbox({ items, initialAgentFilter = '전체', focusOpportunity }: { items: AdminBoardInboxItem[]; initialAgentFilter?: string; focusOpportunity: (item: AdminBoardInboxItem) => void }) {
  const [statusFilter, setStatusFilter] = useState<AdminBoardInboxStatusFilter>('전체')
  const [dueFilter, setDueFilter] = useState<AdminBoardInboxDueFilter>('전체')
  const [escalationOnly, setEscalationOnly] = useState(false)
  const [agentFilter, setAgentFilter] = useState(initialAgentFilter)
  const [query, setQuery] = useState('')
  const [sortMode, setSortMode] = useState<AdminBoardInboxSortMode>('대응필요순')
  const counts = {
    unanswered: items.filter((item) => item.status === '미답변').length,
    awaitingAck: items.filter((item) => item.status === '확인대기').length,
    done: items.filter((item) => item.status === '확인완료').length,
    held: items.filter((item) => item.status === '보류').length,
  }
  const dueCounts = countAdminBoardInboxDueStates(items)
  const escalationItems = filterAdminBoardInboxEscalations(items)
  const agentWorkloads = summarizeAdminResponseAgentWorkloads(items)
  const baseItems = escalationOnly ? escalationItems : items
  const baseFilteredItems = filterAdminBoardInboxItems(baseItems, statusFilter, query, dueFilter)
  const filteredItems = sortAdminBoardInboxItems(filterAdminBoardInboxItemsByAgent(baseFilteredItems, agentFilter), sortMode)

  if (!items.length) {
    return (
      <div className="empty-opportunity">
        <MessageSquareText size={28} />
        <strong>파트너 보드 요청이 없습니다.</strong>
        <p>파트너가 영업건에서 지원 요청을 남기면 이곳에 대응 순서대로 표시됩니다.</p>
      </div>
    )
  }

  return (
    <div className="admin-board-inbox">
      <div className="board-inbox-summary">
        <button type="button" className={statusFilter === '미답변' ? 'active' : ''} onClick={() => setStatusFilter((current) => current === '미답변' ? '전체' : '미답변')}>미답변 <b>{counts.unanswered}</b></button>
        <button type="button" className={statusFilter === '확인대기' ? 'active' : ''} onClick={() => setStatusFilter((current) => current === '확인대기' ? '전체' : '확인대기')}>확인대기 <b>{counts.awaitingAck}</b></button>
        <button type="button" className={statusFilter === '확인완료' ? 'active' : ''} onClick={() => setStatusFilter((current) => current === '확인완료' ? '전체' : '확인완료')}>확인완료 <b>{counts.done}</b></button>
        <button type="button" className={statusFilter === '보류' ? 'active' : ''} onClick={() => setStatusFilter((current) => current === '보류' ? '전체' : '보류')}>보류 <b>{counts.held}</b></button>
      </div>
      <div className="board-inbox-due-filters">
        <button type="button" className={escalationOnly ? 'active danger' : ''} onClick={() => setEscalationOnly((current) => !current)}>에스컬레이션 <b>{escalationItems.length}</b></button>
        <button type="button" className={dueFilter === '회신지연' ? 'active danger' : ''} onClick={() => setDueFilter((current) => current === '회신지연' ? '전체' : '회신지연')}>회신지연 <b>{dueCounts.overdue}</b></button>
        <button type="button" className={dueFilter === '오늘회신' ? 'active' : ''} onClick={() => setDueFilter((current) => current === '오늘회신' ? '전체' : '오늘회신')}>오늘회신 <b>{dueCounts.today}</b></button>
        <button type="button" className={dueFilter === '회신미정' ? 'active' : ''} onClick={() => setDueFilter((current) => current === '회신미정' ? '전체' : '회신미정')}>회신미정 <b>{dueCounts.unset}</b></button>
      </div>
      <div className="board-inbox-agent-filters">
        <button type="button" className={agentFilter === '전체' ? 'active' : ''} onClick={() => setAgentFilter('전체')}>전체 에이전트 <b>{items.filter((item) => item.status !== '확인완료').length}</b></button>
        {agentWorkloads.map((agent) => (
          <button type="button" key={agent.agentName} className={agentFilter === agent.agentName ? `active tone-${agent.tone}` : `tone-${agent.tone}`} onClick={() => setAgentFilter((current) => current === agent.agentName ? '전체' : agent.agentName)}>
            {agent.agentName.replace(' 에이전트', '')} <b>{agent.openCount}</b>
          </button>
        ))}
      </div>
      <div className="board-inbox-tools">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="파트너/기관/영업건 검색" />
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as AdminBoardInboxStatusFilter)}>
          {(['전체', '미답변', '확인대기', '확인완료', '보류'] as const).map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
        <select value={sortMode} onChange={(event) => setSortMode(event.target.value as AdminBoardInboxSortMode)}>
          {(['대응필요순', '등록 최신순', '마감 임박순'] as const).map((mode) => <option key={mode} value={mode}>{mode}</option>)}
        </select>
      </div>
      <div className="board-inbox-list">
        {filteredItems.length ? filteredItems.slice(0, 10).map((item) => {
          const signals = buildAdminBoardInboxWorkSignals(item)
          const triagePlan = buildAdminBoardInboxTriagePlan(item)
          const escalationBadge = buildAdminAgentEscalationBadge(item)
          return (
            <button type="button" key={item.boardItemId} onClick={() => focusOpportunity(item)}>
              <span className={`board-inbox-status status-${item.status}`}>{item.status}</span>
              <div>
                <strong>{item.title}</strong>
                <small>{item.opportunityTitle} · {item.partnerName} · {item.requestType ?? '지원 요청'}</small>
                {escalationBadge && (
                  <div className={`board-inbox-escalation tone-${escalationBadge.tone}`}>
                    <span>{escalationBadge.label}</span>
                    <b>{escalationBadge.actionLabel}</b>
                    <small>{escalationBadge.message}</small>
                  </div>
                )}
                <div className="board-inbox-triage">
                  <span className={`tone-${triagePlan.tone}`}>{triagePlan.rankLabel}</span>
                  <b>{triagePlan.nextAction}</b>
                  <small>{triagePlan.agentName} · {triagePlan.checklistPreview.join(', ')}</small>
                </div>
                <div className="board-inbox-signals">
                  {signals.slice(0, 5).map((signal) => (
                    <span className={`tone-${signal.tone}`} key={`${item.boardItemId}-${signal.label}`}>{signal.label}</span>
                  ))}
                </div>
                <p>{item.localGovernment} · {item.ownerDepartment} · 프로젝트 {item.expectedCloseDate || '확인 필요'} · {item.priority}</p>
                <span className={isPastDate(item.requestedDueDate) ? 'board-inbox-due overdue' : 'board-inbox-due'}>회신 {item.requestedDueDate || '협의 필요'}</span>
              </div>
              <ChevronRight size={16} />
            </button>
          )
        }) : (
          <div className="board-inbox-empty">
            <strong>조건에 맞는 요청이 없습니다.</strong>
            <p>상태나 검색어를 조정하면 다른 보드 요청을 확인할 수 있습니다.</p>
          </div>
        )}
      </div>
    </div>
  )
}

function isPastDate(value: string | undefined) {
  if (!value) return false
  const target = Date.parse(`${value}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Number.isFinite(target) && target < today.getTime()
}
