import { useState } from 'react'
import { LockKeyhole, Mail, Send } from 'lucide-react'
import type { AdminView, Memo, MemoStatus } from '../types/domain'
import type { InternalMemoNote } from '../types/productionContracts'
import { AdminHeader, PanelHead } from '../components/AdminLayoutParts'
import { AdminMemoTable } from '../components/AdminSharedWidgets'
import { StatusPill } from '../components/SharedUi'

export function AdminMemoDetail({
  memoList,
  selectedMemo,
  setSelectedMemoId,
  addMemoComment,
  changeMemoStatus,
  createInternalMemoNote,
  internalMemoNotes,
  convertMemoToOpportunity,
  convertMemoToZebCase,
}: {
  memoList: Memo[]
  selectedMemo: Memo
  setSelectedMemoId: (id: number) => void
  addMemoComment: (memo: Memo, body: string, role?: 'partner' | 'admin') => void
  changeMemoStatus: (memo: Memo, status: MemoStatus) => void
  createInternalMemoNote: (memo: Memo, body: string) => Promise<void>
  internalMemoNotes: InternalMemoNote[]
  convertMemoToOpportunity: (memo: Memo) => Promise<void>
  convertMemoToZebCase: (memo: Memo) => Promise<void>
  setActive?: (view: AdminView) => void
}) {
  const [adminComment, setAdminComment] = useState('')
  const [internalNoteBody, setInternalNoteBody] = useState('')
  const sendAdminComment = () => {
    if (!adminComment.trim()) return
    addMemoComment(selectedMemo, adminComment.trim(), 'admin')
    setAdminComment('')
  }
  const saveInternalNote = () => {
    if (!internalNoteBody.trim()) return
    void createInternalMemoNote(selectedMemo, internalNoteBody.trim())
    setInternalNoteBody('')
  }

  return (
    <>
      <AdminHeader title="공유 메모 상세" desc="관리자는 메모 중심으로 검토하고, 필요하면 ZEB 검토 또는 영업기회로 전환합니다." />
      <div className="admin-two-col">
        <section className="admin-panel">
          <PanelHead title="공유 메모 목록" desc="상태별로 빠르게 선택합니다." />
          <AdminMemoTable memoList={memoList} onPick={setSelectedMemoId} />
        </section>
        <section className="admin-panel detail-admin">
          <StatusPill status={selectedMemo.status} />
          <h2>{selectedMemo.title}</h2>
          <p>{selectedMemo.originalBody || selectedMemo.body}</p>
          <div className="admin-meta-grid">
            <span>파트너: {selectedMemo.partner}</span>
            <span>구분: {selectedMemo.partnerType}</span>
            <span>첨부: {selectedMemo.attachments.length}개</span>
            <span>변경: {selectedMemo.changed}</span>
            <span>공유시각: {selectedMemo.sharedAt ?? '미공유'}</span>
            <span>버전: {selectedMemo.versions.length}개</span>
          </div>
          <div className="admin-ai">
            <strong>공유 요약</strong>
            <p>{selectedMemo.aiSummary || '고객 니즈, 요청 유형, 부족정보, 추천 분류를 정리했습니다. 부족정보가 많으면 신뢰도 낮음으로 표시됩니다.'}</p>
          </div>
          <div className="memo-version-box">
            <strong>메모 버전 이력</strong>
            {selectedMemo.versions.slice().reverse().map((version) => (
              <article key={version.version}>
                <small>v{version.version} · {version.event} · {version.actor} · {version.at}</small>
                <p>{version.aiSummary}</p>
              </article>
            ))}
          </div>
          <div className="admin-actions-row">
            <button type="button" onClick={() => changeMemoStatus(selectedMemo, '제안 준비')}>상태 변경</button>
            <button type="button" onClick={() => { void convertMemoToZebCase(selectedMemo) }}>ZEB 검토 전환</button>
            <button type="button" onClick={() => { void convertMemoToOpportunity(selectedMemo) }}>영업기회 전환</button>
            <button type="button" onClick={() => sendAdminComment()}><Mail size={16} />댓글+이메일 발송</button>
          </div>
          <div className="comment-thread admin-thread">
            <strong>대화형 댓글</strong>
            {selectedMemo.comments.map((comment) => (
              <article className={comment.role} key={`${comment.author}-${comment.time}`}>
                <small>{comment.author} · {comment.time}</small>
                <p>{comment.body}</p>
              </article>
            ))}
            <div className="reply-box"><input aria-label="관리자 댓글" placeholder="파트너에게 보낼 댓글" value={adminComment} onChange={(event) => setAdminComment(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') sendAdminComment() }} /><button type="button" onClick={sendAdminComment}><Send size={16} /></button></div>
          </div>
          <div className="internal-note-box">
            <div>
              <strong>THEKIE 내부 메모</strong>
              <small>파트너 앱과 이메일에 노출되지 않습니다.</small>
            </div>
            <textarea aria-label="내부 메모" placeholder="검토 판단, 고객 온도감, 다음 액션을 내부용으로 기록" value={internalNoteBody} onChange={(event) => setInternalNoteBody(event.target.value)} />
            <button type="button" onClick={saveInternalNote}><LockKeyhole size={15} />내부 저장</button>
            <div className="internal-note-list">
              {internalMemoNotes.length ? internalMemoNotes.map((note) => (
                <article key={note.id}>
                  <small>actor {note.createdBy} · {note.createdAt}</small>
                  <p>{note.body}</p>
                </article>
              )) : <span>아직 내부 메모가 없습니다.</span>}
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
