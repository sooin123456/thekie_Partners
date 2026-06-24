import { useCallback, useEffect, useRef, useState } from 'react'
import {
  buildAdminAgentActionLog,
  buildAdminAgentHandoffNote,
  buildAdminBoardResponseCommand,
  buildAdminResponseQualityCheck,
  buildAdminResponseQualityPatch,
  buildAdminSupportRequestStatusPlan,
  recommendAdminResponseAgent,
} from '../client/adminResponseAgents'
import { buildAdminResponseActionPack, buildAdminResponseDraft } from '../client/adminResponseDrafts'
import type { BoardItemRecord, BoardItemVisibility, OpportunityRecord, SupportRequestStatus } from '../types/productionContracts'
import { boardItemTypeLabel } from './partnerOpportunityBoardUtils'

export function AdminOpportunityBoard({
  opportunity,
  listBoardItems,
  createBoardResponse,
  changeBoardItemStatus,
  onBoardChanged,
  focusedBoardItemId,
}: {
  opportunity: OpportunityRecord
  listBoardItems: (opportunityId: number) => Promise<BoardItemRecord[]>
  createBoardResponse: (opportunityId: number, input: { parentBoardItemId?: number; body: string; visibility?: BoardItemVisibility }) => Promise<void>
  changeBoardItemStatus: (boardItemId: number, status: SupportRequestStatus, internalNote?: string) => Promise<void>
  onBoardChanged?: () => void
  focusedBoardItemId?: number
}) {
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [boardItems, setBoardItems] = useState<BoardItemRecord[]>([])
  const [selectedParentId, setSelectedParentId] = useState<number | undefined>()
  const [responseBody, setResponseBody] = useState('')
  const [statusNote, setStatusNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const supportRequests = boardItems.filter((item) => item.type === 'support_request')
  const selectedParent = supportRequests.find((item) => item.id === selectedParentId)
  const selectedParentRelatedItems = selectedParent ? boardItems.filter((item) => item.parentBoardItemId === selectedParent.id) : []
  const selectedParentResponseCount = selectedParentRelatedItems.filter((item) => item.type === 'admin_response').length
  const selectedParentAcknowledged = selectedParentRelatedItems.some((item) => item.type === 'status_change' && item.title.includes('확인'))
  const responseAgent = recommendAdminResponseAgent(selectedParent, opportunity)
  const statusPlan = selectedParent ? buildAdminSupportRequestStatusPlan(selectedParent, opportunity) : undefined
  const agentActionLogs = buildAdminAgentActionLog(boardItems, opportunity)
  const responseQualityCheck = buildAdminResponseQualityCheck(selectedParent, opportunity, responseBody)
  const responseActionPack = buildAdminResponseActionPack(selectedParent, opportunity, responseBody)
  const responseCommand = buildAdminBoardResponseCommand(selectedParent, opportunity, responseBody, undefined, {
    responseCount: selectedParentResponseCount,
    acknowledged: selectedParentAcknowledged,
  })

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const nextItems = await listBoardItems(opportunity.id)
      setBoardItems(nextItems)
      setSelectedParentId((current) => (
        focusedBoardItemId !== undefined && nextItems.some((item) => item.id === focusedBoardItemId && item.type === 'support_request')
          ? focusedBoardItemId
          : current ?? nextItems.find((item) => item.type === 'support_request')?.id
      ))
    } catch {
      setBoardItems([])
      setSelectedParentId(undefined)
    } finally {
      setLoading(false)
    }
  }, [focusedBoardItemId, listBoardItems, opportunity.id])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void refresh()
    }, 0)
    return () => window.clearTimeout(timeout)
  }, [refresh])

  useEffect(() => {
    if (focusedBoardItemId === undefined) return
    if (!boardItems.some((item) => item.id === focusedBoardItemId && item.type === 'support_request')) return
    const timeout = window.setTimeout(() => {
      panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 120)
    return () => window.clearTimeout(timeout)
  }, [boardItems, focusedBoardItemId])

  const submitResponse = async () => {
    if (!responseBody.trim()) return
    setSubmitting(true)
    try {
      await createBoardResponse(opportunity.id, {
        parentBoardItemId: selectedParentId,
        body: responseBody.trim(),
        visibility: responseCommand.recommendedVisibility,
      })
      setResponseBody('')
      await refresh()
      onBoardChanged?.()
    } finally {
      setSubmitting(false)
    }
  }

  const updateSupportStatus = async (boardItemId: number, status: SupportRequestStatus) => {
    await changeBoardItemStatus(boardItemId, status, statusNote.trim() || undefined)
    setStatusNote('')
    await refresh()
    onBoardChanged?.()
  }

  const insertDraftResponse = () => {
    const draft = responseActionPack.replyDraft || buildAdminResponseDraft(selectedParent, opportunity)
    setResponseBody((current) => current.trim() ? `${current.trim()}\n\n${draft}` : draft)
  }

  const insertCommandSuggestion = () => {
    setResponseBody((current) => current.trim() ? `${current.trim()}\n\n${responseCommand.suggestedBody}` : responseCommand.suggestedBody)
  }

  const insertQualityPatch = () => {
    const patch = responseActionPack.qualityPatch || buildAdminResponseQualityPatch(selectedParent, opportunity, responseBody)
    if (!patch) return
    setResponseBody((current) => current.trim() ? `${current.trim()}\n\n${patch}` : patch)
  }

  const insertAgentHandoffNote = () => {
    const handoffNote = buildAdminAgentHandoffNote(responseAgent)
    setStatusNote((current) => current.trim() ? `${current.trim()}\n\n${handoffNote}` : handoffNote)
  }

  const insertStatusPlanNote = () => {
    if (!statusPlan) return
    setStatusNote((current) => current.trim() ? `${current.trim()}\n\n${statusPlan.internalNote}` : statusPlan.internalNote)
  }

  const applyRecommendedStatus = async () => {
    if (!selectedParent || !statusPlan) return
    await updateSupportStatus(selectedParent.id, statusPlan.recommendedStatus)
  }

  return (
    <div className={focusedBoardItemId !== undefined && boardItems.some((item) => item.id === focusedBoardItemId) ? 'admin-board-panel focused' : 'admin-board-panel'} ref={panelRef}>
      <div className="admin-board-panel-head">
        <div>
          <strong>파트너 보드 대응</strong>
          <small>지원 요청에 답변하면 파트너 앱 타임라인에 바로 표시됩니다.</small>
        </div>
        <button type="button" onClick={() => { void refresh() }} disabled={loading}>{loading ? '확인 중' : '새로고침'}</button>
      </div>
      <div className="admin-board-response">
        <select value={selectedParentId ?? ''} onChange={(event) => setSelectedParentId(event.target.value ? Number(event.target.value) : undefined)}>
          <option value="">영업건 전체 답변</option>
          {supportRequests.map((item) => (
            <option key={item.id} value={item.id}>{item.title} · {item.supportStatus ?? '접수'}</option>
          ))}
        </select>
        {selectedParent && (
          <div className="admin-selected-request">
            <div>
              <strong>{selectedParent.title}</strong>
              <span>{selectedParent.requestType ?? '지원 요청'} · {selectedParent.supportStatus ?? '접수'} · 회신 {selectedParent.requestedDueDate || '협의 필요'}</span>
            </div>
            <p>{selectedParent.body}</p>
          </div>
        )}
        <div className={`admin-response-command tone-${responseCommand.tone}`}>
          <div>
            <span>{responseCommand.stageLabel}</span>
            <strong>{responseCommand.primaryButtonLabel}</strong>
            <small>{responseCommand.inputPrompt}</small>
          </div>
          <p>{responseCommand.operatorHint}</p>
          <div>
            <span>{responseCommand.recommendedVisibility === 'partner_visible' ? '파트너 공개' : '내부 기록'}</span>
            <span>권장 상태 {responseCommand.recommendedStatus}</span>
            {responseCommand.warningItems.map((item) => <span key={item}>{item}</span>)}
          </div>
          <button type="button" onClick={insertCommandSuggestion}>권장 문구 넣기</button>
        </div>
        <div className="admin-action-pack">
          <div>
            <strong>에이전트 추천 대응</strong>
            <span>{responseActionPack.agentName}</span>
            <small>{responseActionPack.primaryActionLabel} · {responseActionPack.statusActionLabel}</small>
          </div>
          <div>
            {responseActionPack.checklist.map((item) => <span key={item}>{item}</span>)}
          </div>
          <div>
            <button type="button" onClick={insertDraftResponse}>추천 초안</button>
            <button type="button" onClick={insertStatusPlanNote}>상태 메모</button>
            {responseActionPack.qualityPatch && <button type="button" onClick={insertQualityPatch}>부족 항목 보강</button>}
            {statusPlan && <button type="button" onClick={() => { void applyRecommendedStatus() }}>{responseActionPack.statusActionLabel}</button>}
          </div>
        </div>
        <div className={`admin-response-agent tone-${responseAgent.tone}`}>
          <div>
            <strong>{responseAgent.agentName}</strong>
            <span>{responseAgent.slaLabel} · {responseAgent.handoffNote}</span>
            <p>{responseAgent.responseGoal}</p>
          </div>
          <div>
            {responseAgent.checklist.map((item) => <span key={item}>{item}</span>)}
          </div>
          <button type="button" onClick={insertAgentHandoffNote}>인계 메모 넣기</button>
        </div>
        {statusPlan && (
          <div className={`admin-status-plan tone-${statusPlan.tone}`}>
            <div>
              <strong>권장 상태</strong>
              <span>{statusPlan.recommendedStatus}</span>
              <small>{statusPlan.actionLabel}</small>
            </div>
            <div>
              <button type="button" onClick={insertStatusPlanNote}>상태 메모 넣기</button>
              <button type="button" onClick={() => { void applyRecommendedStatus() }}>{statusPlan.actionLabel}</button>
            </div>
          </div>
        )}
        <textarea value={responseBody} onChange={(event) => setResponseBody(event.target.value)} placeholder={responseCommand.inputPrompt} />
        <div className={`admin-response-quality tone-${responseQualityCheck.tone}`}>
          <div>
            <strong>답변 품질 체크</strong>
            <span>{responseQualityCheck.score}점</span>
            <small>{responseQualityCheck.summary}</small>
          </div>
          <div>
            {responseQualityCheck.missingItems.length ? responseQualityCheck.missingItems.map((item) => <span key={item}>{item}</span>) : <span>필수 항목 반영 완료</span>}
          </div>
          {responseQualityCheck.missingItems.length > 0 && <button type="button" onClick={insertQualityPatch}>누락 항목 보강</button>}
        </div>
        <button type="button" className="draft" onClick={insertDraftResponse}>초안 넣기</button>
        <button type="button" onClick={() => { void submitResponse() }} disabled={submitting || !responseBody.trim()}>{submitting ? '전송 중' : responseCommand.primaryButtonLabel}</button>
      </div>
      {supportRequests.length > 0 && (
        <div className="admin-support-status">
          <input value={statusNote} onChange={(event) => setStatusNote(event.target.value)} placeholder="내부 메모 선택 입력" />
          {supportRequests.slice(0, 3).map((item) => (
            <div key={item.id} className={item.id === focusedBoardItemId ? 'focused' : ''}>
              <span>{item.title}</span>
              {(['접수', '답변중', '답변완료', '보류'] as SupportRequestStatus[]).map((status) => (
                <button type="button" className={item.supportStatus === status ? 'active' : ''} key={status} onClick={() => { void updateSupportStatus(item.id, status) }}>{status}</button>
              ))}
            </div>
          ))}
        </div>
      )}
      {agentActionLogs.length > 0 && (
        <div className="admin-agent-action-log">
          <strong>에이전트 처리 이력</strong>
          {agentActionLogs.slice(0, 4).map((log) => (
            <button type="button" key={log.boardItemId} className={`tone-${log.tone}`} onClick={() => setSelectedParentId(log.boardItemId)}>
              <span>{log.agentName.replace(' 에이전트', '')}</span>
              <div>
                <b>{log.requestTitle}</b>
                <small>{log.supportStatus} · 답변 {log.responseCount}건 · 내부메모 {log.internalNoteCount}건 · {log.nextAction}</small>
              </div>
            </button>
          ))}
        </div>
      )}
      <div className="admin-board-timeline">
        {boardItems.slice(0, 5).map((item) => (
          <article key={item.id} className={item.id === focusedBoardItemId ? 'focused' : ''}>
            <span>{boardItemTypeLabel(item.type)}{item.supportStatus ? ` · ${item.supportStatus}` : ''}</span>
            <strong>{item.title}</strong>
            <p>{item.body}</p>
          </article>
        ))}
        {boardItems.length === 0 && <p className="empty-text">아직 파트너 보드 항목이 없습니다.</p>}
      </div>
    </div>
  )
}
