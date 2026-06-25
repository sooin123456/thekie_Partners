import { useState, type ReactNode } from 'react'
import { CheckCircle2, Send } from 'lucide-react'
import { createPartnerActionCompletion, type PartnerActionCompletionKind } from '../client/partnerActionCompletion'
import {
  buildPartnerProgressResultComposer,
  buildPartnerSalesMemoComposer,
  buildPartnerSupportRequestComposer,
  buildProgressResultAgentCheck,
  buildSalesMemoAgentCheck,
  buildSupportRequestAgentGuide,
  buildSupportRequestClassification,
  buildSupportRequestCompletenessCheck,
  buildSupportRequestDueSuggestion,
  progressResultTemplate,
  salesMemoTemplates,
  supportRequestTemplate,
} from '../client/partnerActionTemplates'
import type { PartnerView } from '../types/domain'
import type { BoardItemRecord, OpportunityRecord, ProgressResultStatus, SupportRequestType } from '../types/productionContracts'
import { ProgressComposerCard } from './ProgressComposerCard'
import { appendLine, parseOptionalNumber } from './partnerActionFormUtils'

export type CreateOpportunityMemoAction = (opportunityId: number, input: { title?: string; body: string; chips: string[] }) => Promise<BoardItemRecord>
export type CreateOpportunitySupportAction = (opportunityId: number, input: { title: string; body: string; requestType: SupportRequestType; requestedDueDate?: string }) => Promise<BoardItemRecord>
export type CreateOpportunityProgressAction = (opportunityId: number, input: { resultStatus: ProgressResultStatus; amountKrw?: number; expectedCloseDate?: string; winProbability?: number; body: string }) => Promise<BoardItemRecord>

type OpportunityActionFormProps = {
  opportunity: OpportunityRecord
  openPartner: (view: PartnerView) => void
}

export function OpportunityMemoAction({
  opportunity,
  createOpportunityMemoAction,
  openPartner,
}: OpportunityActionFormProps & {
  createOpportunityMemoAction: CreateOpportunityMemoAction
}) {
  const chipOptions = ['담당자 반응', '예산 확인', '일정 확인', '자료 요청 예정', '경쟁사 언급', '자료 전달 완료']
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [chips, setChips] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [completedItem, setCompletedItem] = useState<BoardItemRecord | null>(null)
  const memoCheck = buildSalesMemoAgentCheck(body, chips)
  const memoComposer = buildPartnerSalesMemoComposer(body, chips)

  const submit = async () => {
    if (!body.trim()) return
    setSubmitting(true)
    try {
      const item = await createOpportunityMemoAction(opportunity.id, { title: title.trim() || undefined, body: body.trim(), chips })
      setCompletedItem(item)
    } finally {
      setSubmitting(false)
    }
  }

  if (completedItem) {
    return <ActionCompleteScreen kind="salesMemo" opportunity={opportunity} openPartner={openPartner} onWriteAnother={() => {
      setCompletedItem(null)
      setTitle('')
      setBody('')
      setChips([])
    }} />
  }

  const applyMemoComposer = () => {
    setTitle((current) => current.trim() ? current : memoComposer.title)
    setChips((current) => Array.from(new Set([...current, ...memoComposer.recommendedChips])))
    setBody((current) => current.trim() === memoComposer.suggestedBody.trim() ? current : memoComposer.suggestedBody)
  }

  return (
    <ActionFormScreen title="메모 남기기" opportunity={opportunity} openPartner={openPartner}>
      <label>제목<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="비워두면 영업 메모로 저장" /></label>
      <QuickTemplateButtons
        title="빠른 메모"
        items={salesMemoTemplates.map((template) => ({ label: template.label, body: template.body }))}
        onSelect={(templateBody) => setBody((current) => current ? `${current}\n\n${templateBody}` : templateBody)}
      />
      <ChipPicker options={chipOptions} selected={chips} onChange={setChips} />
      <div className={`sales-memo-composer-agent tone-${memoComposer.tone}`}>
        <div>
          <strong>{memoComposer.agentName}</strong>
          <span>{memoComposer.saveReadiness}</span>
          <small>{memoComposer.title}</small>
        </div>
        <div>
          {memoComposer.missingFields.length ? memoComposer.missingFields.map((field) => <span key={field}>{field}</span>) : <span>바로 저장 가능</span>}
        </div>
        <div>
          <button type="button" onClick={applyMemoComposer}>{memoComposer.primaryActionLabel}</button>
          {memoComposer.quickQuestions.map((question) => (
            <button type="button" key={question} onClick={() => setBody((current) => appendLine(current, question))}>{question}</button>
          ))}
        </div>
      </div>
      <div className={`sales-memo-agent-check tone-${memoCheck.tone}`}>
        <div>
          <strong>{memoCheck.agentName}</strong>
          <span>{memoCheck.score}점</span>
          <small>{memoCheck.summary}</small>
        </div>
        <div>
          {memoCheck.missingFields.length ? memoCheck.missingFields.map((field) => <span key={field}>{field}</span>) : <span>메모 공유 항목 반영 완료</span>}
        </div>
        <div>
          {memoCheck.recommendedChips.map((chip) => (
            <button type="button" key={chip} disabled={chips.includes(chip)} onClick={() => setChips((current) => current.includes(chip) ? current : [...current, chip])}>{chip}</button>
          ))}
          {memoCheck.bodyPatch && <button type="button" onClick={() => setBody((current) => current.trim() ? `${current.trim()}\n\n${memoCheck.bodyPatch}` : memoCheck.bodyPatch)}>부족 항목 넣기</button>}
        </div>
      </div>
      <label>메모<textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="고객이 말한 내용, 담당자 반응, 다음 약속을 그대로 적어주세요." /></label>
      <button type="button" onClick={() => { void submit() }} disabled={submitting || !body.trim()}><Send size={16} />{submitting ? '저장 중' : '메모 저장'}</button>
    </ActionFormScreen>
  )
}

export function OpportunitySupportAction({
  opportunity,
  createOpportunitySupportAction,
  openPartner,
}: OpportunityActionFormProps & {
  createOpportunitySupportAction: CreateOpportunitySupportAction
}) {
  const requestTypes: SupportRequestType[] = ['자료 요청', '기술 검토', '견적 방향', '제안서 방향', '동행 미팅', '기타']
  const [requestType, setRequestType] = useState<SupportRequestType>('자료 요청')
  const [title, setTitle] = useState('')
  const [requestedDueDate, setRequestedDueDate] = useState('')
  const [body, setBody] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [completedItem, setCompletedItem] = useState<BoardItemRecord | null>(null)
  const agentGuide = buildSupportRequestAgentGuide(requestType)
  const classification = buildSupportRequestClassification(body, requestType)
  const completenessCheck = buildSupportRequestCompletenessCheck(requestType, body)
  const dueSuggestion = buildSupportRequestDueSuggestion(requestType, opportunity)
  const composer = buildPartnerSupportRequestComposer(body, requestType, opportunity)

  const submit = async () => {
    if (!body.trim()) return
    setSubmitting(true)
    try {
      const item = await createOpportunitySupportAction(opportunity.id, {
        title: title.trim() || `${requestType} 지원 요청`,
        body: body.trim(),
        requestType,
        requestedDueDate: requestedDueDate || undefined,
      })
      setCompletedItem(item)
    } finally {
      setSubmitting(false)
    }
  }

  if (completedItem) {
    return <ActionCompleteScreen kind="supportRequest" opportunity={opportunity} openPartner={openPartner} onWriteAnother={() => {
      setCompletedItem(null)
      setTitle('')
      setRequestedDueDate('')
      setBody('')
    }} />
  }

  const applyComposer = () => {
    setRequestType(composer.recommendedRequestType)
    setTitle((current) => current.trim() ? current : composer.title)
    setRequestedDueDate((current) => current || composer.urgencyDate)
    setBody((current) => current.trim() === composer.suggestedBody.trim() ? current : composer.suggestedBody)
  }

  return (
    <ActionFormScreen title="THEKIE에 지원 요청" opportunity={opportunity} openPartner={openPartner}>
      <div className="chip-picker">
        {requestTypes.map((item) => (
          <button type="button" className={requestType === item ? 'active' : ''} key={item} onClick={() => setRequestType(item)}>{item}</button>
        ))}
      </div>
      <div className="support-agent-guide">
        <div>
          <strong>{agentGuide.agentName}</strong>
          <span>빠른 처리를 위해 필요한 항목</span>
        </div>
        <div>
          {agentGuide.requiredFields.map((field) => <span key={field}>{field}</span>)}
        </div>
        <div>
          {agentGuide.questionButtons.map((question) => (
            <button type="button" key={question} onClick={() => setBody((current) => appendLine(current, question))}>{question}</button>
          ))}
        </div>
      </div>
      <div className={`support-classification confidence-${classification.confidenceLabel}`}>
        <div>
          <strong>요청 분류 에이전트</strong>
          <span>{classification.agentName}</span>
          <small>{classification.confidenceLabel} · {classification.reason}</small>
        </div>
        <div>
          <button type="button" disabled={classification.recommendedRequestType === requestType} onClick={() => setRequestType(classification.recommendedRequestType)}>{classification.actionLabel}</button>
          {classification.bodyPatch && <button type="button" onClick={() => setBody((current) => current.trim() ? `${current.trim()}\n\n${classification.bodyPatch}` : classification.bodyPatch)}>부족 항목 넣기</button>}
        </div>
      </div>
      <div className={`support-composer-agent tone-${composer.tone}`}>
        <div>
          <strong>요청 작성 에이전트</strong>
          <span>{composer.agentName}</span>
          <small>{composer.urgencyLabel} · {composer.submitReadiness}</small>
        </div>
        <p>{composer.title}</p>
        <div>
          {composer.missingFields.length ? composer.missingFields.map((field) => <span key={field}>{field}</span>) : <span>바로 제출 가능</span>}
        </div>
        <div>
          <button type="button" onClick={applyComposer}>{composer.primaryActionLabel}</button>
          {composer.quickQuestions.map((question) => (
            <button type="button" key={question} onClick={() => setBody((current) => appendLine(current, question))}>{question}</button>
          ))}
        </div>
      </div>
      <label>요청 제목<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={agentGuide.titlePlaceholder} /></label>
      <div className="support-due-suggestion">
        <div>
          <strong>추천 회신일</strong>
          <span>{dueSuggestion.label}</span>
          <small>{dueSuggestion.reason}</small>
        </div>
        <button type="button" onClick={() => setRequestedDueDate(dueSuggestion.date)}>{dueSuggestion.date} 적용</button>
      </div>
      <label>희망 회신일<input type="date" value={requestedDueDate} onChange={(event) => setRequestedDueDate(event.target.value)} /></label>
      <QuickTemplateButtons
        title="요청 뼈대"
        items={[{ label: `${requestType} 예시`, body: supportRequestTemplate(requestType) }, { label: '필수 항목 넣기', body: agentGuide.bodyTemplate }]}
        onSelect={(templateBody) => setBody((current) => current ? `${current}\n\n${templateBody}` : templateBody)}
      />
      <div className={`support-completeness tone-${completenessCheck.tone}`}>
        <div>
          <strong>요청 완성도</strong>
          <span>{completenessCheck.score}점</span>
          <small>{completenessCheck.summary}</small>
        </div>
        <div>
          {completenessCheck.missingFields.length ? completenessCheck.missingFields.map((field) => <span key={field}>{field}</span>) : <span>필수 항목 반영 완료</span>}
        </div>
      </div>
      <label>요청 내용<textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="필요한 자료, 검토 범위, 고객에게 답해야 할 질문을 적어주세요." /></label>
      <button type="button" onClick={() => { void submit() }} disabled={submitting || !body.trim()}><Send size={16} />{submitting ? '요청 중' : '지원 요청 보내기'}</button>
    </ActionFormScreen>
  )
}

export function OpportunityProgressAction({
  opportunity,
  createOpportunityProgressAction,
  openPartner,
}: OpportunityActionFormProps & {
  createOpportunityProgressAction: CreateOpportunityProgressAction
}) {
  const statuses: ProgressResultStatus[] = ['상담중', '견적제출', '수주', '실패', '보류']
  const [resultStatus, setResultStatus] = useState<ProgressResultStatus>('상담중')
  const [amountKrw, setAmountKrw] = useState(opportunity.dealAmountKrw ? String(opportunity.dealAmountKrw) : '')
  const [expectedCloseDate, setExpectedCloseDate] = useState(opportunity.expectedCloseDate)
  const [winProbability, setWinProbability] = useState(String(opportunity.winProbability))
  const [body, setBody] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [completedItem, setCompletedItem] = useState<BoardItemRecord | null>(null)
  const progressCheck = buildProgressResultAgentCheck({
    resultStatus,
    amountKrw: parseOptionalNumber(amountKrw),
    expectedCloseDate,
    winProbability: parseOptionalNumber(winProbability),
    body,
  })
  const progressComposer = buildPartnerProgressResultComposer({
    resultStatus,
    amountKrw: parseOptionalNumber(amountKrw),
    expectedCloseDate,
    winProbability: parseOptionalNumber(winProbability),
    body,
  }, opportunity)

  const submit = async () => {
    if (!body.trim()) return
    setSubmitting(true)
    try {
      const item = await createOpportunityProgressAction(opportunity.id, {
        resultStatus,
        amountKrw: parseOptionalNumber(amountKrw),
        expectedCloseDate: expectedCloseDate || undefined,
        winProbability: parseOptionalNumber(winProbability),
        body: body.trim(),
      })
      setCompletedItem(item)
    } finally {
      setSubmitting(false)
    }
  }

  if (completedItem) {
    return <ActionCompleteScreen kind="progressResult" opportunity={opportunity} openPartner={openPartner} onWriteAnother={() => {
      setCompletedItem(null)
      setBody('')
    }} />
  }

  const applyProgressComposer = () => {
    if (progressComposer.suggestedAmountKrw !== undefined) setAmountKrw(String(progressComposer.suggestedAmountKrw))
    if (progressComposer.suggestedExpectedCloseDate) setExpectedCloseDate(progressComposer.suggestedExpectedCloseDate)
    if (progressComposer.suggestedWinProbability !== undefined) setWinProbability(String(progressComposer.suggestedWinProbability))
    setBody((current) => current.trim() === progressComposer.suggestedBody.trim() ? current : progressComposer.suggestedBody)
  }

  return (
    <ActionFormScreen title="진행 결과 입력" opportunity={opportunity} openPartner={openPartner}>
      <div className="chip-picker">
        {statuses.map((item) => (
          <button type="button" className={resultStatus === item ? 'active' : ''} key={item} onClick={() => setResultStatus(item)}>{item}</button>
        ))}
      </div>
      <label>예상/확정 금액<input inputMode="numeric" value={amountKrw} onChange={(event) => setAmountKrw(event.target.value)} placeholder="예: 30000000" /></label>
      <label>예상 마감일<input type="date" value={expectedCloseDate} onChange={(event) => setExpectedCloseDate(event.target.value)} /></label>
      <label>수주 확률<input inputMode="numeric" value={winProbability} onChange={(event) => setWinProbability(event.target.value)} placeholder="0-100" /></label>
      <QuickTemplateButtons
        title="결과 뼈대"
        items={[{ label: `${resultStatus} 예시`, body: progressResultTemplate(resultStatus) }]}
        onSelect={(templateBody) => setBody((current) => current ? `${current}\n\n${templateBody}` : templateBody)}
      />
      <ProgressComposerCard
        composer={progressComposer}
        onApply={applyProgressComposer}
        onQuestion={(question) => setBody((current) => appendLine(current, question))}
      />
      <div className={`progress-agent-check tone-${progressCheck.tone}`}>
        <div>
          <strong>{progressCheck.agentName}</strong>
          <span>{progressCheck.score}점</span>
          <small>{progressCheck.summary}</small>
        </div>
        <div>
          {progressCheck.missingFields.length ? progressCheck.missingFields.map((field) => <span key={field}>{field}</span>) : <span>실적 공유 항목 반영 완료</span>}
        </div>
        {progressCheck.bodyPatch && <button type="button" onClick={() => setBody((current) => current.trim() ? `${current.trim()}\n\n${progressCheck.bodyPatch}` : progressCheck.bodyPatch)}>부족 항목 넣기</button>}
      </div>
      <label>결과 내용<textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="진행 상태가 바뀐 이유, 고객 반응, 다음 액션을 적어주세요." /></label>
      <button type="button" onClick={() => { void submit() }} disabled={submitting || !body.trim()}><Send size={16} />{submitting ? '공유 중' : '진행 결과 공유'}</button>
    </ActionFormScreen>
  )
}

function QuickTemplateButtons({ title, items, onSelect }: { title: string; items: { label: string; body: string }[]; onSelect: (body: string) => void }) {
  return (
    <div className="quick-template-grid">
      <strong>{title}</strong>
      <div>
        {items.map((item) => (
          <button type="button" key={item.label} onClick={() => onSelect(item.body)}>{item.label}</button>
        ))}
      </div>
    </div>
  )
}

function ActionFormScreen({
  title,
  opportunity,
  openPartner,
  children,
}: {
  title: string
  opportunity: OpportunityRecord
  openPartner: (view: PartnerView) => void
  children: ReactNode
}) {
  return (
    <div className="action-form-screen">
      <button type="button" className="back-link" onClick={() => openPartner('opportunityDetail')}>상세로 돌아가기</button>
      <div className="section-title">
        <h1>{title}</h1>
        <p>{opportunity.title}에 기록됩니다.</p>
      </div>
      <section>
        <ActionStagePill stage={opportunity.stage} />
        <strong>{opportunity.localGovernment} · {opportunity.contactPerson}</strong>
      </section>
      <div className="action-form-fields">{children}</div>
    </div>
  )
}

function ActionCompleteScreen({
  kind,
  opportunity,
  openPartner,
  onWriteAnother,
}: {
  kind: PartnerActionCompletionKind
  opportunity: OpportunityRecord
  openPartner: (view: PartnerView) => void
  onWriteAnother: () => void
}) {
  const completion = createPartnerActionCompletion(kind, opportunity.title)
  return (
    <div className="action-form-screen action-complete-screen">
      <section className="flow-complete-panel">
        <span><CheckCircle2 size={24} /></span>
        <strong>{completion.title}</strong>
        <p>{completion.description}</p>
        <div className="complete-status-card">
          <small>등록 위치</small>
          <b>{opportunity.title}</b>
          <em>게시판 타임라인에서 THEKIE 답변과 후속 기록을 이어갑니다.</em>
        </div>
        <div className="flow-footer-actions complete-actions">
          <button type="button" onClick={() => openPartner('opportunityDetail')}>{completion.primaryActionLabel}</button>
          <button type="button" className="secondary" onClick={onWriteAnother}>{completion.secondaryActionLabel}</button>
          <button type="button" className="secondary wide" onClick={() => openPartner('home')}>{completion.homeActionLabel}</button>
        </div>
      </section>
    </div>
  )
}

function ChipPicker({ options, selected, onChange }: { options: string[]; selected: string[]; onChange: (chips: string[]) => void }) {
  const toggle = (chip: string) => {
    onChange(selected.includes(chip) ? selected.filter((item) => item !== chip) : [...selected, chip])
  }

  return (
    <div className="chip-picker">
      {options.map((chip) => (
        <button type="button" className={selected.includes(chip) ? 'active' : ''} key={chip} onClick={() => toggle(chip)}>{chip}</button>
      ))}
    </div>
  )
}

function ActionStagePill({ stage }: { stage: OpportunityRecord['stage'] }) {
  return <span className={`board-stage-pill stage-${stage.replace(/\s/g, '-')}`}>{stage}</span>
}
