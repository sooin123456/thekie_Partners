import { ChevronRight, MessageSquareText } from 'lucide-react'
import type { AdminView, Memo } from '../types/domain'
import type { PartnerRequestRecord } from '../types/productionContracts'
import { StatusPill } from './SharedUi'

export function PartnerRequestInbox({
  partnerRequests,
  setSelectedMemoId,
  setActive,
  compact = false,
}: {
  partnerRequests: PartnerRequestRecord[]
  setSelectedMemoId: (id: number) => void
  setActive: (view: AdminView) => void
  compact?: boolean
}) {
  if (!partnerRequests.length) {
    return (
      <div className="empty-opportunity">
        <MessageSquareText size={28} />
        <strong>접수된 파트너 문의가 없습니다.</strong>
        <p>파트너 앱 마이페이지에서 빠른 문의를 접수하면 이곳에 표시됩니다.</p>
      </div>
    )
  }

  return (
    <div className={compact ? 'partner-request-list compact' : 'partner-request-list'}>
      {partnerRequests.slice(0, compact ? 3 : 12).map((request) => (
        <article key={request.id}>
          <div>
            <span>{request.kind} · {request.status}</span>
            <strong>{request.title}</strong>
            <small>{request.partnerName} · {request.partnerType} · 메모 #{request.sourceMemoId}</small>
            {!compact && <p>{request.body}</p>}
          </div>
          <button type="button" onClick={() => {
            setSelectedMemoId(request.sourceMemoId)
            setActive('sharedMemo')
          }}>메모 열기<ChevronRight size={15} /></button>
        </article>
      ))}
    </div>
  )
}

export function AdminMemoTable({ memoList, compact, onPick }: { memoList: Memo[]; compact?: boolean; onPick?: (id: number) => void }) {
  const list = compact ? memoList.slice(0, 4) : memoList
  return (
    <div className="admin-table">
      <div className="admin-table-head"><span>메모</span><span>파트너</span><span>구분</span><span>상태</span></div>
      {list.map((memo) => (
        <button type="button" className="admin-table-row" key={memo.id} onClick={() => onPick?.(memo.id)}>
          <strong>{memo.title}</strong>
          <span>{memo.partner}</span>
          <span>{memo.partnerType}</span>
          <StatusPill status={memo.status} />
        </button>
      ))}
    </div>
  )
}
