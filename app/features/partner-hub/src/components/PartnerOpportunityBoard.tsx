import { useEffect, useRef, useState } from 'react'
import { BookOpenCheck, ChevronRight, ClipboardCheck, FileText, History, MessageSquareText, UserPlus } from 'lucide-react'
import { filterPartnerBoardItems, partnerBoardFilters, type PartnerBoardFilter } from '../client/partnerBoardFilters'
import { findUnacknowledgedAdminResponses } from '../client/partnerBoardTimeline'
import { filterPartnerOpportunities, partnerOpportunityFilters, type PartnerOpportunityFilter } from '../client/partnerOpportunityFilters'
import type { MemoStatus, NewsItem, PartnerView } from '../types/domain'
import type { BoardItemRecord, OpportunityRecord, PartnerOpportunityBoardSummary } from '../types/productionContracts'
import { boardItemTypeLabel, comparePartnerOpportunities, formatKrw, isOpportunityDueSoon } from './partnerOpportunityBoardUtils'
import { PageTitle, SectionHead, StatusPill } from './SharedUi'

type PartnerHomeMemo = {
  id: number
  title: string
  date: string
  shared: boolean
  status: MemoStatus
}

export function PartnerHome({
  memoList,
  newsList,
  partnerOpportunities,
  boardSummaries,
  openPartner,
  openPartnerOpportunities,
  openOpportunity,
  setSelectedMemoId,
}: {
  memoList: PartnerHomeMemo[]
  newsList: NewsItem[]
  partnerOpportunities: OpportunityRecord[]
  boardSummaries: Record<number, PartnerOpportunityBoardSummary>
  openPartner: (view: PartnerView) => void
  openPartnerOpportunities: (filter?: PartnerOpportunityFilter) => void
  openOpportunity: (id: number) => void
  setSelectedMemoId: (id: number) => void
}) {
  const firstSharedMemo = memoList.find((memo) => memo.shared) ?? memoList[0]
  const needsAttentionCount = partnerOpportunities.reduce((total, opportunity) => total + (boardSummaries[opportunity.id]?.unacknowledgedAdminResponseCount ?? 0), 0)
  const dueSoonCount = partnerOpportunities.filter((opportunity) => isOpportunityDueSoon(opportunity)).length
  const progressShareCount = partnerOpportunities.filter((opportunity) => ['상담 예정', '견적 준비', '제안 진행'].includes(opportunity.stage)).length

  return (
    <div className="home-screen partner-board-home">
      <section className="board-home-hero">
        <div className="hero-line">
        <span>THEKIE Partners</span>
          <button type="button" onClick={() => openPartnerOpportunities('전체')}>전체 영업건</button>
        </div>
        <h1>오늘 처리할 영업건을 확인합니다</h1>
        <p>게시판에 문의, 지원 요청, 진행 공유를 남기고 THEKIE 답변을 영업건별로 이어갑니다.</p>
      </section>

      <section className="board-status-grid" aria-label="영업건 상태 요약">
        <button type="button" onClick={() => openPartnerOpportunities('전체')}><span>내 배정 영업건</span><strong>{partnerOpportunities.length}</strong></button>
        <button type="button" onClick={() => openPartnerOpportunities('답변 확인')}><span>답변/확인 필요</span><strong>{needsAttentionCount}</strong></button>
        <button type="button" onClick={() => openPartnerOpportunities('마감 임박')}><span>마감 임박</span><strong>{dueSoonCount}</strong></button>
        <button type="button" onClick={() => openPartnerOpportunities('결과 공유')}><span>실적 공유 필요</span><strong>{progressShareCount}</strong></button>
      </section>

      <section className="quick-actions">
        <button type="button" aria-label="영업건 등록" onClick={() => openPartner('customerRegistration')}>
          <span><UserPlus size={21} /></span>
          <div><strong>영업건 등록</strong><small>새 고객/사업 기회를 게시</small></div>
          <ChevronRight size={18} />
        </button>
        <button type="button" aria-label="견적 요청 게시글 작성" onClick={() => openPartner('quoteRequest')}>
          <span><FileText size={21} /></span>
          <div><strong>견적 요청</strong><small>필요 내용을 확인 후 게시</small></div>
          <ChevronRight size={18} />
        </button>
        <button type="button" aria-label="영업건 목록 보기" onClick={() => openPartnerOpportunities('전체')}>
          <span><ClipboardCheck size={21} /></span>
          <div><strong>영업건</strong><small>배정 건과 진행 상태 확인</small></div>
          <ChevronRight size={18} />
        </button>
        <button type="button" aria-label="게시판 보기" onClick={() => openPartner('board')}>
          <span><MessageSquareText size={21} /></span>
          <div><strong>게시판</strong><small>문의와 THEKIE 답변 확인</small></div>
          <ChevronRight size={18} />
        </button>
        <button type="button" aria-label="자료실 보기" onClick={() => openPartner('materials')}>
          <span><FileText size={21} /></span>
          <div><strong>자료실</strong><small>고객 설명용·파트너 필요용 자료</small></div>
          <ChevronRight size={18} />
        </button>
      </section>

      <section className="home-section">
        <SectionHead title="최근 배정 영업건" action="전체" onAction={() => openPartnerOpportunities('전체')} />
        <div className="opportunity-list compact">
          {partnerOpportunities.slice(0, 3).map((opportunity) => (
            <OpportunityCard key={opportunity.id} opportunity={opportunity} boardSummary={boardSummaries[opportunity.id]} onOpen={() => openOpportunity(opportunity.id)} />
          ))}
          {partnerOpportunities.length === 0 && <p className="empty-text">아직 배정된 영업건이 없습니다.</p>}
        </div>
      </section>

      <section className="home-section home-feed">
        <SectionHead title="최근 게시글" action="전체" onAction={() => openPartner('board')} />
        {firstSharedMemo && (
          <button type="button" className="feed-memo" onClick={() => { setSelectedMemoId(firstSharedMemo.id); openPartner('board') }}>
            <div>
              <strong>{firstSharedMemo.title}</strong>
              <small>{firstSharedMemo.date} · {firstSharedMemo.shared ? 'THEKIE 공유' : '내 게시글'}</small>
            </div>
            <StatusPill status={firstSharedMemo.status} />
          </button>
        )}
        <div className="feed-news-head">
          <strong>공지·정책 트렌드</strong>
          <button type="button" onClick={() => openPartner('materials')}>더보기<ChevronRight size={14} /></button>
        </div>
        <div className="feed-news-list">
          {newsList.slice(0, 2).map((item) => (
            <article key={item.title}>
              <BookOpenCheck size={15} />
              <div><span>{item.meta}</span><strong>{item.title}</strong></div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

export function PartnerOpportunityList({ opportunities, boardSummaries, initialFilter, openOpportunity }: { opportunities: OpportunityRecord[]; boardSummaries: Record<number, PartnerOpportunityBoardSummary>; initialFilter: PartnerOpportunityFilter; openOpportunity: (id: number) => void }) {
  const [activeFilter, setActiveFilter] = useState<PartnerOpportunityFilter>(initialFilter)
  const filteredOpportunities = filterPartnerOpportunities(opportunities, boardSummaries, activeFilter)
    .sort(comparePartnerOpportunities)

  return (
    <div className="opportunity-screen">
      <PageTitle title="영업건" desc="THEKIE가 배정한 영업기회의 상태, 마감일, 다음 액션을 확인합니다." />
      <div className="filter-row">
        {partnerOpportunityFilters.map((item) => (
          <button type="button" className={activeFilter === item ? 'active' : ''} key={item} onClick={() => setActiveFilter(item)}>{item}</button>
        ))}
      </div>
      <div className="opportunity-list-summary">
        <strong>{filteredOpportunities.length}건</strong>
        <span>{activeFilter === '전체' ? '등록이 빠른 건과 마감 임박 건을 먼저 표시합니다.' : `${activeFilter} 조건으로 좁혀봤습니다.`}</span>
      </div>
      <section className="opportunity-list">
        {filteredOpportunities.map((opportunity) => (
          <OpportunityCard key={opportunity.id} opportunity={opportunity} boardSummary={boardSummaries[opportunity.id]} onOpen={() => openOpportunity(opportunity.id)} />
        ))}
        {filteredOpportunities.length === 0 && (
          <article className="summary-only">
            <strong>{opportunities.length ? '조건에 맞는 영업건 없음' : '배정된 영업건 없음'}</strong>
            <p>{opportunities.length ? '다른 필터를 선택하거나 전체 영업건에서 확인해주세요.' : '관리자가 공유 메모를 영업기회로 전환하고 파트너를 배정하면 이곳에 표시됩니다.'}</p>
          </article>
        )}
      </section>
    </div>
  )
}

export function PartnerOpportunityDetail({
  opportunity,
  boardItems,
  openPartner,
  acknowledgeAdminResponse,
}: {
  opportunity: OpportunityRecord
  boardItems: BoardItemRecord[]
  openPartner: (view: PartnerView) => void
  acknowledgeAdminResponse: (opportunityId: number, boardItemId: number) => Promise<void>
}) {
  return (
    <div className="opportunity-detail-screen">
      <PageTitle title="영업건 상세" desc="현장 정보와 게시판 타임라인을 확인한 뒤 필요한 액션만 선택합니다." />
      <section className="opportunity-detail-layout">
        <article className="opportunity-detail-card">
          <div className="detail-title">
            <BoardStagePill stage={opportunity.stage} />
            <h2>{opportunity.title}</h2>
            <p>{opportunity.localGovernment} · {opportunity.ownerDepartment} · {opportunity.contactPerson}</p>
          </div>
          <div className="opportunity-action-stack" aria-label="영업건 액션">
            <button type="button" onClick={() => openPartner('memoAction')}>
              <MessageSquareText size={18} />
              <div><strong>영업 메모 게시</strong><small>상담 내용, 담당자 반응, 현장 단서를 기록</small></div>
              <ChevronRight size={17} />
            </button>
            <button type="button" onClick={() => openPartner('supportAction')}>
              <FileText size={18} />
              <div><strong>THEKIE 지원 요청</strong><small>자료, 기술 검토, 동행 미팅 등 요청</small></div>
              <ChevronRight size={17} />
            </button>
            <button type="button" onClick={() => openPartner('progressAction')}>
              <ClipboardCheck size={18} />
              <div><strong>진행 결과 입력</strong><small>견적 제출, 수주, 실패 등 결과 공유</small></div>
              <ChevronRight size={17} />
            </button>
          </div>
          <div className="opportunity-field-grid">
            <span>파트너<b>{opportunity.partnerName}</b></span>
            <span>인증 유형<b>{opportunity.certificationType}</b></span>
            <span>조달 채널<b>{opportunity.procurementChannel}</b></span>
            <span>소관/발주<b>{opportunity.ministry}</b></span>
            <span>예산 범위<b>{opportunity.budgetRange}</b></span>
            <span>예상 금액<b>{formatKrw(opportunity.dealAmountKrw)}</b></span>
            <span>프로젝트 기간<b>{opportunity.projectStartDate} - {opportunity.projectEndDate}</b></span>
            <span>예상 마감<b>{opportunity.expectedCloseDate}</b></span>
          </div>
        </article>
        <BoardTimeline boardItems={boardItems} opportunityId={opportunity.id} openPartner={openPartner} acknowledgeAdminResponse={acknowledgeAdminResponse} />
      </section>
    </div>
  )
}

function OpportunityCard({ opportunity, boardSummary, onOpen }: { opportunity: OpportunityRecord; boardSummary?: PartnerOpportunityBoardSummary; onOpen: () => void }) {
  const unacknowledgedCount = boardSummary?.unacknowledgedAdminResponseCount ?? 0
  return (
    <button type="button" className={unacknowledgedCount > 0 ? 'opportunity-card needs-answer' : 'opportunity-card'} onClick={onOpen}>
      <div className="opportunity-card-main">
        <div>
          <BoardStagePill stage={opportunity.stage} />
          <strong>{opportunity.title}</strong>
          <p>{opportunity.localGovernment} · {opportunity.ownerDepartment} · {opportunity.contactPerson}</p>
        </div>
        <ChevronRight size={19} />
      </div>
      <div className="opportunity-meta-grid">
        <span>우선순위 <b>{opportunity.priority}</b></span>
        <span>입찰 <b>{opportunity.bidStatus}</b></span>
        <span>마감 <b>{opportunity.expectedCloseDate || '확인 필요'}</b></span>
        <span>확률 <b>{opportunity.winProbability}%</b></span>
      </div>
      <div className="opportunity-card-badges">
        {unacknowledgedCount > 0 && <span className="answer-needed">THEKIE 답변 {unacknowledgedCount}건 확인</span>}
        {isOpportunityDueSoon(opportunity) && <span>마감 임박</span>}
        {opportunity.bidStatus === '입찰 후' && <span>입찰 후</span>}
        {['상담 예정', '견적 준비', '제안 진행'].includes(opportunity.stage) && <span>진행 공유 필요</span>}
        {boardSummary?.latestTitle && <span>최근 {boardSummary.latestTitle}</span>}
      </div>
    </button>
  )
}

function BoardTimeline({
  boardItems,
  opportunityId,
  openPartner,
  acknowledgeAdminResponse,
}: {
  boardItems: BoardItemRecord[]
  opportunityId: number
  openPartner: (view: PartnerView) => void
  acknowledgeAdminResponse: (opportunityId: number, boardItemId: number) => Promise<void>
}) {
  const firstUnacknowledgedRef = useRef<HTMLElement | null>(null)
  const [activeFilter, setActiveFilter] = useState<PartnerBoardFilter>('전체')
  const [acknowledgingId, setAcknowledgingId] = useState<number | null>(null)
  const [lastAcknowledgedTitle, setLastAcknowledgedTitle] = useState('')
  const unacknowledgedResponses = findUnacknowledgedAdminResponses(boardItems)
  const unacknowledgedResponseIdList = unacknowledgedResponses.map((item) => item.id)
  const unacknowledgedResponseIds = new Set(unacknowledgedResponseIdList)
  const filteredBoardItems = filterPartnerBoardItems(boardItems, activeFilter, unacknowledgedResponseIdList)

  useEffect(() => {
    if (activeFilter !== '전체' || unacknowledgedResponses.length === 0) return
    const timer = window.setTimeout(() => {
      firstUnacknowledgedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 180)
    return () => window.clearTimeout(timer)
  }, [activeFilter, unacknowledgedResponses.length, opportunityId])

  const filterCounts: Record<PartnerBoardFilter, number> = {
    전체: boardItems.length,
    '답변 확인': unacknowledgedResponses.length,
    '지원 요청': filterPartnerBoardItems(boardItems, '지원 요청').length,
    '진행 결과': filterPartnerBoardItems(boardItems, '진행 결과').length,
    메모: filterPartnerBoardItems(boardItems, '메모').length,
  }

  const acknowledgeResponse = async (item: BoardItemRecord) => {
    setAcknowledgingId(item.id)
    try {
      await acknowledgeAdminResponse(opportunityId, item.id)
      setLastAcknowledgedTitle(item.title)
      setActiveFilter('전체')
    } finally {
      setAcknowledgingId(null)
    }
  }

  return (
    <section className="board-timeline">
      <SectionHead title="게시판 타임라인" />
      {lastAcknowledgedTitle && (
        <div className="board-ack-success">
          <div>
            <strong>확인 기록 완료</strong>
            <span>{lastAcknowledgedTitle} 답변 확인이 관리자에게 전달됐습니다.</span>
          </div>
          <button type="button" onClick={() => openPartner('progressAction')}>진행 결과 공유</button>
        </div>
      )}
      {unacknowledgedResponses.length > 0 && (
        <button type="button" className="board-answer-focus" onClick={() => setActiveFilter('답변 확인')}>
          <strong>확인할 THEKIE 답변 {unacknowledgedResponses.length}건</strong>
          <span>아래 강조된 답변을 확인하면 관리자에게 확인 기록이 남습니다.</span>
        </button>
      )}
      <div className="board-filter-row" aria-label="보드 타임라인 필터">
        {partnerBoardFilters.map((filter) => (
          <button type="button" className={activeFilter === filter ? 'active' : ''} key={filter} onClick={() => setActiveFilter(filter)}>
            {filter}<span>{filterCounts[filter]}</span>
          </button>
        ))}
      </div>
      {boardItems.length === 0 && <p className="empty-text">아직 이 영업건에 등록된 게시글이 없습니다.</p>}
      {boardItems.length > 0 && filteredBoardItems.length === 0 && (
        <div className="board-empty-filter">
          <strong>{activeFilter} 항목이 없습니다</strong>
          <p>다른 필터를 보거나 전체 타임라인으로 돌아가세요.</p>
          <button type="button" onClick={() => setActiveFilter('전체')}>전체 보기</button>
        </div>
      )}
      {filteredBoardItems.map((item) => {
        const needsAnswer = unacknowledgedResponseIds.has(item.id)
        return (
          <article
            className={needsAnswer ? 'board-event needs-answer' : 'board-event'}
            key={item.id}
            ref={needsAnswer && item.id === unacknowledgedResponses[0]?.id ? firstUnacknowledgedRef : undefined}
          >
            <div className="board-event-icon"><History size={16} /></div>
            <div>
              <div className="board-event-head">
                <strong>{item.title}</strong>
                <span>{boardItemTypeLabel(item.type)}</span>
              </div>
              <p>{item.body}</p>
              <div className="board-event-meta">
                <span>{item.createdAt}</span>
                {item.requestType && <span>{item.requestType}</span>}
                {item.supportStatus && <span>{item.supportStatus}</span>}
                {item.resultStatus && <span>{item.resultStatus}</span>}
                {item.amountKrw !== undefined && <span>{formatKrw(item.amountKrw)}</span>}
                {item.winProbability !== undefined && <span>{item.winProbability}%</span>}
                {item.chips.map((chip) => <span key={chip}>{chip}</span>)}
              </div>
              {item.type === 'admin_response' && (
                <div className="board-event-actions">
                  {needsAnswer ? (
                    <button type="button" onClick={() => { void acknowledgeResponse(item) }} disabled={acknowledgingId === item.id}>{acknowledgingId === item.id ? '확인 중' : '답변 확인'}</button>
                  ) : (
                    <span>확인 완료</span>
                  )}
                </div>
              )}
            </div>
          </article>
        )
      })}
    </section>
  )
}

function BoardStagePill({ stage }: { stage: OpportunityRecord['stage'] }) {
  return <span className={`board-stage-pill stage-${stage.replace(/\s/g, '-')}`}>{stage}</span>
}
