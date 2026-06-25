import { useState } from 'react'
import { ClipboardCheck, MessageSquareText, Paperclip, Send, Sparkles } from 'lucide-react'
import type { Memo, PartnerView } from '../types/domain'
import { filterPartnerMemos, partnerMemoFilters, type PartnerMemoFilter } from './partnerMemoInboxUtils'
import { PageTitle, StatusPill } from './SharedUi'

export function BoardInbox({
  memoList,
  selectedMemo,
  setSelectedMemoId,
  openPartner,
  createMemo,
  editMemo,
  shareMemo,
  addMemoComment,
}: {
  memoList: Memo[]
  selectedMemo: Memo
  setSelectedMemoId: (id: number) => void
  openPartner: (view: PartnerView) => void
  createMemo: (body: string) => void
  editMemo: (memo: Memo, body: string) => void
  shareMemo: (memo: Memo) => void
  addMemoComment: (memo: Memo, body: string) => void
}) {
  const [activeFilter, setActiveFilter] = useState<PartnerMemoFilter>('전체')
  const visibleMemos = filterPartnerMemos(memoList, activeFilter)
  const visibleSelectedMemo = visibleMemos.find((memo) => memo.id === selectedMemo.id) ?? visibleMemos[0] ?? selectedMemo

  return (
    <div className="memo-screen">
      <PageTitle title="게시판" desc="영업 문의, 견적 요청, 자료 요청, 진행 공유를 게시글로 남기고 THEKIE와 답변을 이어갑니다." />
      <BoardComposer createMemo={createMemo} />
      <div className="filter-row">
        {partnerMemoFilters.map((item) => (
          <button type="button" className={activeFilter === item ? 'active' : ''} key={item} onClick={() => setActiveFilter(item)}>{boardFilterLabel(item)}</button>
        ))}
      </div>
      <div className="keep-grid">
        {visibleMemos.map((memo) => (
          <button type="button" className={memo.id === visibleSelectedMemo.id ? 'memo-note active' : 'memo-note'} key={memo.id} onClick={() => setSelectedMemoId(memo.id)}>
            <div className="note-top">
              <StatusPill status={memo.shared ? memo.status : '내 메모'} />
              <span>{memo.attachments.length > 0 ? <Paperclip size={15} /> : null}</span>
            </div>
            <strong>{memo.title}</strong>
            <p>{memo.aiSummary || memo.body}</p>
            <div className="tag-row">{memo.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
            <small>{memo.sharedAt ? `${memo.sharedAt} 공유` : memo.changed}</small>
          </button>
        ))}
        {visibleMemos.length === 0 && (
          <article className="summary-only">
            <strong>{boardFilterLabel(activeFilter)} 게시글이 없습니다</strong>
            <p>필터를 바꾸거나 새 게시글을 남기면 이곳에 표시됩니다.</p>
          </article>
        )}
      </div>

      <BoardPostDetail key={`${visibleSelectedMemo.id}-${visibleSelectedMemo.versions.length}`} memo={visibleSelectedMemo} openPartner={openPartner} editMemo={editMemo} shareMemo={shareMemo} addMemoComment={addMemoComment} />
    </div>
  )
}

function BoardComposer({ createMemo }: { createMemo: (body: string) => void }) {
  const [body, setBody] = useState('')
  const submit = () => {
    if (!body.trim()) return
    createMemo(body.trim())
    setBody('')
  }

  return (
    <section className="composer-card">
      <input aria-label="빠른 게시글" placeholder="고객명, 현장, 요청 내용을 빠르게 게시..." value={body} onChange={(event) => setBody(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') submit() }} />
      <div className="composer-actions">
        <button type="button"><Paperclip size={16} />첨부</button>
        <button type="button" onClick={submit}><Sparkles size={16} />게시글 저장</button>
      </div>
    </section>
  )
}

function BoardPostDetail({ memo, openPartner, editMemo, shareMemo, addMemoComment }: { memo: Memo; openPartner: (view: PartnerView) => void; editMemo: (memo: Memo, body: string) => void; shareMemo: (memo: Memo) => void; addMemoComment: (memo: Memo, body: string) => void }) {
  const [comment, setComment] = useState('')
  const [draftBody, setDraftBody] = useState(memo.originalBody || memo.body)
  const categoryTag = memo.tags.find((tag) => tag !== '고객소개') ?? memo.tags[0]
  const submitComment = () => {
    if (!comment.trim()) return
    addMemoComment(memo, comment.trim())
    setComment('')
  }
  const submitEdit = () => {
    if (!draftBody.trim() || draftBody.trim() === (memo.originalBody || memo.body).trim()) return
    editMemo(memo, draftBody.trim())
  }

  return (
    <section className="detail-sheet">
      <div className="detail-title">
        <StatusPill status={memo.status} />
        <h2>{memo.title}</h2>
        <p>{memo.originalBody || memo.body}</p>
      </div>
      <div className="memo-edit-box">
        <strong>게시글 수정</strong>
        <textarea aria-label="게시글 원문 수정" value={draftBody} onChange={(event) => setDraftBody(event.target.value)} />
        <button type="button" onClick={submitEdit}><Sparkles size={15} />수정 저장</button>
      </div>
      <div className="ai-share-box">
        <strong><MessageSquareText size={17} /> THEKIE 게시판 공유</strong>
        <p>{memo.aiSummary || `게시글 유형은 ${categoryTag}입니다. 고객/기관/담당자와 예산, 일정, 요청사항을 확인한 뒤 THEKIE와 공유합니다.`}</p>
        <ul>
          <li>모르는 내용은 빈칸처럼 남겨도 됩니다.</li>
          <li>담당자, 예산, 마감일, 요청 유형이 있으면 대응이 빨라집니다.</li>
          <li>공유 후 댓글로 추가정보와 THEKIE 답변을 이어갑니다.</li>
        </ul>
        <div className="memo-history-strip">
          <span>원문 보존</span>
          <span>{memo.sharedAt ? `${memo.sharedAt} 공유` : '미공유'}</span>
          <span>버전 {memo.versions.length}</span>
        </div>
      </div>
      <div className="attachment-row">
        {memo.attachments.length ? memo.attachments.map((file) => <span key={file}><Paperclip size={14} />{file}</span>) : <span>첨부 없음</span>}
      </div>
      <div className="comment-thread">
        <strong>답변/댓글</strong>
        {memo.comments.length ? memo.comments.map((comment) => (
          <article className={comment.role} key={`${comment.author}-${comment.time}`}>
            <small>{comment.author} · {comment.time}</small>
            <p>{comment.body}</p>
          </article>
        )) : <p className="empty-text">아직 댓글이 없습니다.</p>}
        <div className="reply-box">
          <input aria-label="댓글 입력" placeholder="댓글 또는 추가정보 입력" value={comment} onChange={(event) => setComment(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') submitComment() }} />
          <button type="button" onClick={submitComment}><Send size={16} /></button>
        </div>
      </div>
      <div className="primary-row">
        <button type="button" onClick={() => shareMemo(memo)}><Send size={16} />THEKIE에 게시</button>
        <button type="button" onClick={() => openPartner('opportunities')}><ClipboardCheck size={16} />영업건 보기</button>
      </div>
    </section>
  )
}

function boardFilterLabel(filter: PartnerMemoFilter) {
  if (filter === '내 메모') return '내 게시글'
  if (filter === 'THEKIE 공유') return 'THEKIE 공유'
  if (filter === '추가정보') return '추가정보'
  if (filter === '완료') return '완료'
  return '전체'
}

export { BoardInbox as MemoInbox }
