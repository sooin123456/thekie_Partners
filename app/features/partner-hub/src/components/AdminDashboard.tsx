import { useEffect, useState } from 'react'
import { Bell, CheckCircle2, ChevronRight, Gauge, ShieldCheck, Upload } from 'lucide-react'
import { launchChecks } from '../data/mockData'
import { buildAdminBoardInboxWorkSignals, countAdminBoardInboxDueStates, sortAdminBoardInboxItems } from '../client/adminBoardInboxFilters'
import { buildAdminAgentEscalationBriefing, buildAdminAgentEscalations, buildAdminBoardInboxTriagePlan, summarizeAdminAgentOperations, summarizeAdminResponseAgentWorkloads } from '../client/adminResponseAgents'
import { buildAdminAgentDailyBriefing } from '../client/adminAgentBriefing'
import { buildAdminPartnerPerformanceReports } from '../client/adminPartnerPerformance'
import type { AdminView, Memo } from '../types/domain'
import type { AdminBoardInboxItem, AdminPartnerAccount, BoardItemRecord, OpportunityRecord, PartnerRequestRecord } from '../types/productionContracts'
import { emptyOpportunityBoardSummary, summarizeOpportunityBoard, type OpportunityBoardSummary } from './adminOpportunityUtils'
import { AdminHeader, PanelHead } from './AdminLayoutParts'
import { AdminMemoTable, PartnerRequestInbox } from './AdminSharedWidgets'

export function AdminDashboard({
  memoList,
  partnerRequests,
  opportunities,
  adminBoardInbox,
  partnerAccounts,
  listBoardItems,
  refreshPartnerRequests,
  refreshAdminBoardInbox,
  setSelectedMemoId,
  setActive,
  focusBoardItem,
  focusAgentWorkload,
}: {
  memoList: Memo[]
  partnerRequests: PartnerRequestRecord[]
  opportunities: OpportunityRecord[]
  adminBoardInbox: AdminBoardInboxItem[]
  partnerAccounts: AdminPartnerAccount[]
  listBoardItems: (opportunityId: number) => Promise<BoardItemRecord[]>
  refreshPartnerRequests: () => Promise<void>
  refreshAdminBoardInbox: () => Promise<void>
  setSelectedMemoId: (id: number) => void
  setActive: (view: AdminView) => void
  focusBoardItem: (item: AdminBoardInboxItem) => void
  focusAgentWorkload: (agentName: string) => void
}) {
  const boardCounts = {
    unanswered: adminBoardInbox.filter((item) => item.status === '미답변').length,
    waiting: adminBoardInbox.filter((item) => item.status === '확인대기').length,
    held: adminBoardInbox.filter((item) => item.status === '보류').length,
  }
  const dueCounts = countAdminBoardInboxDueStates(adminBoardInbox)
  const priorityBoardItems = sortAdminBoardInboxItems(adminBoardInbox, '대응필요순').slice(0, 3)
  const agentWorkloads = summarizeAdminResponseAgentWorkloads(adminBoardInbox).slice(0, 4)
  const agentOperationReports = summarizeAdminAgentOperations(adminBoardInbox).slice(0, 4)
  const agentEscalations = buildAdminAgentEscalations(adminBoardInbox).slice(0, 3)
  const agentEscalationBriefing = buildAdminAgentEscalationBriefing(adminBoardInbox)
  const [dashboardBoardSummaries, setDashboardBoardSummaries] = useState<Record<number, OpportunityBoardSummary>>({})
  const [dashboardBoardItems, setDashboardBoardItems] = useState<BoardItemRecord[]>([])
  const performanceOpportunities = opportunities.filter((opportunity) => (dashboardBoardSummaries[opportunity.id]?.progressResultCount ?? 0) > 0)
  const dashboardPartnerReports = buildAdminPartnerPerformanceReports(partnerAccounts, opportunities, dashboardBoardItems)
  const dailyBriefing = buildAdminAgentDailyBriefing(adminBoardInbox, dashboardPartnerReports, performanceOpportunities.length)

  useEffect(() => {
    let cancelled = false
    const loadSummaries = async () => {
      try {
        const entries = await Promise.all(opportunities.map(async (opportunity) => {
          const items = await listBoardItems(opportunity.id)
          return [opportunity.id, items, summarizeOpportunityBoard(items)] as const
        }))
        if (!cancelled) {
          setDashboardBoardItems(entries.flatMap((entry) => entry[1]))
          setDashboardBoardSummaries(Object.fromEntries(entries.map(([id, , summary]) => [id, summary])))
        }
      } catch {
        if (!cancelled) {
          setDashboardBoardItems([])
          setDashboardBoardSummaries({})
        }
      }
    }
    void loadSummaries()
    return () => {
      cancelled = true
    }
  }, [listBoardItems, opportunities])

  return (
    <>
      <AdminHeader title="관리자 대시보드" desc="파트너 게시글, 영업건, 요청 답변, 자료/공지 운영을 한 화면에서 관리합니다." />
      <section className="admin-kpis">
        {[
          ['보드 미답변', String(boardCounts.unanswered), dueCounts.overdue ? `회신지연 ${dueCounts.overdue}건` : '처리 대기 없음'],
          ['확인 대기', String(boardCounts.waiting), '파트너 확인 필요'],
          ['실적 공유', String(performanceOpportunities.length), '파트너 결과 보고'],
          ['파트너 문의', String(partnerRequests.length), '마이페이지 접수'],
        ].map(([label, value, meta]) => (
          <article key={label}><span>{label}</span><strong>{value}</strong><small>{meta}</small></article>
        ))}
      </section>
      <section className="admin-agent-briefing-panel">
        <div>
          <strong>{dailyBriefing.title}</strong>
          <span>{dailyBriefing.summary}</span>
        </div>
        <div>
          {dailyBriefing.actions.slice(0, 4).map((action) => (
            <button type="button" className={`tone-${action.tone}`} key={`${action.source}-${action.label}-${action.detail}`} onClick={() => {
              if (action.source === '보드 대응' || action.source === '영업기회') setActive('opportunity')
              if (action.source === '파트너 관리') setActive('partners')
            }}>
              <span>{action.source}</span>
              <strong>{action.label}</strong>
              <small>{action.detail}</small>
            </button>
          ))}
        </div>
      </section>
      <section className="admin-grid">
        <div className="admin-panel wide">
          <PanelHead title="보드 우선 처리 큐" desc="파트너 지원 요청과 답변 확인 상태를 대응 순서대로 봅니다." action="새로고침" onAction={() => { void refreshAdminBoardInbox() }} />
          <div className="dashboard-board-queue">
            {priorityBoardItems.length ? priorityBoardItems.map((item) => {
              const signals = buildAdminBoardInboxWorkSignals(item)
              const triagePlan = buildAdminBoardInboxTriagePlan(item)
              return (
                <button type="button" key={item.boardItemId} onClick={() => focusBoardItem(item)}>
                  <span className={`board-inbox-status status-${item.status}`}>{item.status}</span>
                  <div>
                    <strong>{item.title}</strong>
                    <small>{item.opportunityTitle} · {item.partnerName}</small>
                    <div className="board-inbox-triage">
                      <span className={`tone-${triagePlan.tone}`}>{triagePlan.rankLabel}</span>
                      <b>{triagePlan.nextAction}</b>
                      <small>{triagePlan.agentName}</small>
                    </div>
                    <div className="board-inbox-signals">
                      {signals.slice(0, 5).map((signal) => <span className={`tone-${signal.tone}`} key={`${item.boardItemId}-${signal.label}`}>{signal.label}</span>)}
                    </div>
                  </div>
                  <ChevronRight size={16} />
                </button>
              )
            }) : (
              <div className="board-inbox-empty">
                <strong>처리할 보드 요청이 없습니다.</strong>
                <p>파트너 지원 요청이 생기면 이곳에 우선순위대로 표시됩니다.</p>
              </div>
            )}
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="에이전트 워크로드" desc="지원 요청을 대응 성격별로 나눠 어느 영역이 밀렸는지 봅니다." action="영업기회 보기" onAction={() => setActive('opportunity')} />
          <div className="dashboard-agent-workloads">
            {agentWorkloads.length ? agentWorkloads.map((agent) => (
              <button type="button" key={agent.agentName} className={`tone-${agentOperationReports.find((report) => report.agentName === agent.agentName)?.tone ?? agent.tone}`} onClick={() => focusAgentWorkload(agent.agentName)}>
                <div>
                  <strong>{agent.agentName}</strong>
                  <small>{agent.topRequestTitle} · {agent.topHandoffNote}</small>
                  {(() => {
                    const report = agentOperationReports.find((item) => item.agentName === agent.agentName)
                    return report ? (
                      <div className="agent-operation-report">
                        <span>{report.riskLabel}</span>
                        <b>{report.actionLabel}</b>
                        <small>{report.operationSummary}</small>
                        <em>{report.qualityFocus.join(' · ')}</em>
                      </div>
                    ) : null
                  })()}
                  <div className="agent-workload-breakdown">
                    {agent.unansweredCount > 0 && <i>미답변 {agent.unansweredCount}</i>}
                    {agent.waitingCount > 0 && <i>확인대기 {agent.waitingCount}</i>}
                    {agent.heldCount > 0 && <i>보류 {agent.heldCount}</i>}
                  </div>
                </div>
                <span>{agent.openCount}건{agent.urgentCount > 0 ? ` · 긴급 ${agent.urgentCount}` : ''}</span>
              </button>
            )) : (
              <div className="board-inbox-empty">
                <strong>열린 에이전트 업무가 없습니다.</strong>
                <p>파트너 지원 요청이 들어오면 자료, 기술, 견적, 미팅 단위로 자동 분류됩니다.</p>
              </div>
            )}
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="에이전트 에스컬레이션" desc="회신 지연, 오늘 회신, 고액 미답변을 먼저 올립니다." action="영업기회 보기" onAction={() => setActive('opportunity')} />
          <div className="agent-escalation-list">
            <div className={agentEscalationBriefing.criticalCount > 0 ? 'agent-escalation-briefing critical' : 'agent-escalation-briefing'}>
              <strong>{agentEscalationBriefing.title}</strong>
              <span>{agentEscalationBriefing.summary}</span>
              {agentEscalationBriefing.body && <p>{agentEscalationBriefing.body.split('\n')[0]}</p>}
            </div>
            {agentEscalations.length ? agentEscalations.map((item) => {
              const target = adminBoardInbox.find((inboxItem) => inboxItem.boardItemId === item.boardItemId)
              return (
                <button type="button" key={item.boardItemId} className={item.severity} onClick={() => { if (target) focusBoardItem(target) }}>
                  <span>{item.severity === 'critical' ? '긴급' : '주의'}</span>
                  <div>
                    <strong>{item.title}</strong>
                    <small>{item.agentName} · {item.message}</small>
                    <b>{item.actionLabel}</b>
                  </div>
                  <ChevronRight size={16} />
                </button>
              )
            }) : (
              <div className="board-inbox-empty">
                <strong>에스컬레이션할 요청이 없습니다.</strong>
                <p>지연 또는 오늘 회신해야 할 미답변 요청이 생기면 이곳에 표시됩니다.</p>
              </div>
            )}
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="영업 실적 공유" desc="파트너가 수주확률, 금액, 결과 상태를 공유한 영업건입니다." action="파이프라인 보기" onAction={() => setActive('opportunity')} />
          <div className="dashboard-performance-list">
            {performanceOpportunities.length ? performanceOpportunities.slice(0, 3).map((opportunity) => {
              const summary = dashboardBoardSummaries[opportunity.id] ?? emptyOpportunityBoardSummary()
              return (
                <button type="button" key={opportunity.id} onClick={() => setActive('opportunity')}>
                  <div>
                    <strong>{opportunity.title}</strong>
                    <small>{opportunity.partnerName} · {opportunity.stage} · 수주확률 {opportunity.winProbability}%</small>
                  </div>
                  <span>{summary.progressResultCount}건</span>
                </button>
              )
            }) : (
              <div className="board-inbox-empty">
                <strong>공유된 실적이 없습니다.</strong>
                <p>파트너가 진행 결과를 남기면 수주확률과 금액 기준으로 이곳에 표시됩니다.</p>
              </div>
            )}
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="게시판 검토함" desc="게시글을 분류하고 댓글로 파트너와 대화합니다." action="전체 보기" onAction={() => setActive('sharedMemo')} />
          <AdminMemoTable memoList={memoList} compact />
        </div>
        <div className="admin-panel wide">
          <PanelHead title="파트너 문의 접수함" desc="파트너가 등록한 빠른 요청이 게시글로 전환된 항목입니다." action="새로고침" onAction={() => { void refreshPartnerRequests() }} />
          <PartnerRequestInbox partnerRequests={partnerRequests} setSelectedMemoId={setSelectedMemoId} setActive={setActive} compact />
        </div>
        <div className="admin-panel">
          <PanelHead title="ZEB 품질" desc="파트너에게 숨긴 계산/근거 영역입니다." />
          <div className="admin-score"><strong>82점</strong><span>평균 검토 신뢰도</span></div>
          <ul className="admin-list"><li>공사비 관리자 전용</li><li>관제점 추천 관리자 전용</li><li>계산식/근거 비공개</li></ul>
        </div>
        <div className="admin-panel">
          <PanelHead title="파트너 구분" desc="라벨과 필터로 관리합니다." />
          <div className="partner-type-grid"><span>전략적 5</span><span>영업 42</span><span>우수 8</span></div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="운영 바로가기" desc="런칭 기준 관리자 전원이 접근합니다." />
          <div className="admin-task-grid">
            <button type="button" onClick={() => setActive('content')}><Upload size={18} />자료 등록</button>
            <button type="button" onClick={() => setActive('content')}><Bell size={18} />공지 등록</button>
            <button type="button" onClick={() => setActive('adminZeb')}><Gauge size={18} />관제점 검토</button>
            <button type="button" onClick={() => setActive('partners')}><ShieldCheck size={18} />파트너 필터</button>
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="배포 전 필수 확인" desc="기능 잠금이 아니라 운영 안전장치 중심으로 확인합니다." action="설정 보기" onAction={() => setActive('settings')} />
          <div className="launch-check-grid">
            {launchChecks.slice(0, 4).map((item) => <span key={item}><CheckCircle2 size={16} />{item}</span>)}
          </div>
        </div>
      </section>
    </>
  )
}
