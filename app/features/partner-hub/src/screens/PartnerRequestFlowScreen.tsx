import { useMemo, useState } from 'react'
import { ArrowLeft, CheckCircle2, ClipboardCheck, FileText, Send } from 'lucide-react'
import {
  createCompletedPartnerRequestFlow,
  getPartnerRequestFlowSteps,
  getPartnerRequestNextStep,
  getPartnerRequestPreviousStep,
  type PartnerRequestFlowKind,
  type PartnerRequestFlowStep,
} from '../client/partnerRequestFlowSteps'
import type { PartnerView } from '../types/domain'
import type { PartnerRequestKind } from '../types/productionContracts'
import { PageTitle } from '../components/SharedUi'

type PartnerRequestFlowScreenProps = {
  kind: PartnerRequestFlowKind
  createPartnerRequest: (input: { kind: PartnerRequestKind; title: string; body: string; customerName?: string }) => Promise<void>
  openPartner: (view: PartnerView) => void
}

type FlowDraft = {
  customerName: string
  companyCode: string
  contactPerson: string
  contact: string
  industry: string
  region: string
  need: string
  product: string
  quantity: string
  budgetHint: string
  dueDate: string
  note: string
}

const emptyDraft: FlowDraft = {
  customerName: '',
  companyCode: '',
  contactPerson: '',
  contact: '',
  industry: '',
  region: '',
  need: 'EMS',
  product: 'CxEMS',
  quantity: '',
  budgetHint: '',
  dueDate: '',
  note: '',
}

export function PartnerRequestFlowScreen({ kind, createPartnerRequest, openPartner }: PartnerRequestFlowScreenProps) {
  const [step, setStep] = useState<PartnerRequestFlowStep>('select')
  const [draft, setDraft] = useState<FlowDraft>(emptyDraft)
  const [submitting, setSubmitting] = useState(false)
  const completion = useMemo(() => createCompletedPartnerRequestFlow(kind, flowSubject(kind, draft)), [draft, kind])
  const title = kind === 'customerRegistration' ? '영업건 등록' : '견적 요청'
  const desc = kind === 'customerRegistration'
    ? '새 고객/사업 기회를 게시글로 등록하고 THEKIE와 후속 대응을 이어갑니다.'
    : '필요 정보만 입력하고 확인 후 THEKIE에 견적 요청 게시글을 등록합니다.'

  const updateDraft = (field: keyof FlowDraft, value: string) => setDraft((current) => ({ ...current, [field]: value }))

  const submit = async () => {
    setSubmitting(true)
    try {
      await createPartnerRequest(buildPartnerRequestInput(kind, draft))
      setStep('complete')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="request-flow-screen">
      <button type="button" className="back-link" onClick={() => openPartner('home')}>
        <ArrowLeft size={15} />닫기
      </button>
      <PageTitle title={title} desc={desc} />
      <FlowStepper activeStep={step} kind={kind} />

      {step === 'select' && (
        <section className="flow-choice-panel">
          <strong>무슨 작업을 진행할까요?</strong>
          <p>{kind === 'customerRegistration' ? '새 영업기회를 먼저 게시하고 게시판에서 접촉 기록이나 지원 요청으로 이어갑니다.' : '견적 요청은 입력, 확인, 접수 완료까지 별도 화면으로 진행합니다.'}</p>
          <div>
            <button type="button" className="active" onClick={() => setStep('input')}>
              <ClipboardCheck size={18} />
              <span>{title} 시작</span>
              <small>{kind === 'customerRegistration' ? '고객 기본정보와 니즈 입력' : '제품/수량/특이사항 입력'}</small>
            </button>
            <button type="button" onClick={() => openPartner('board')}>
              <FileText size={18} />
              <span>기존 게시글 확인</span>
              <small>접수된 요청과 THEKIE 답변은 게시판에서 확인</small>
            </button>
          </div>
        </section>
      )}

      {step === 'input' && (
        <section className="flow-form-panel">
          <FlowFormFields kind={kind} draft={draft} updateDraft={updateDraft} />
          <div className="flow-footer-actions">
            <button type="button" className="secondary" onClick={() => setStep(getPartnerRequestPreviousStep(step))}>이전</button>
            <button type="button" disabled={!isDraftReady(kind, draft)} onClick={() => setStep(getPartnerRequestNextStep(step))}>내용 확인</button>
          </div>
        </section>
      )}

      {step === 'review' && (
        <section className="flow-review-panel">
          <strong>제출 전 확인</strong>
          <p>{kind === 'customerRegistration' ? '아래 내용으로 영업건 등록 게시글을 올릴까요?' : '아래 내용으로 THEKIE에 견적 요청 게시글을 올릴까요?'}</p>
          <FlowReview kind={kind} draft={draft} />
          <div className="flow-footer-actions">
            <button type="button" className="secondary" onClick={() => setStep(getPartnerRequestPreviousStep(step))}>수정</button>
            <button type="button" disabled={submitting} onClick={() => { void submit() }}><Send size={15} />{submitting ? '접수 중' : '제출'}</button>
          </div>
        </section>
      )}

      {step === 'complete' && (
        <section className="flow-complete-panel">
          <span><CheckCircle2 size={24} /></span>
          <strong>{completion.title}</strong>
          <p>{completion.description}</p>
          <div className="complete-status-card">
            <small>현재 상태</small>
            <b>{completion.status}</b>
            <em>{kind === 'customerRegistration' ? '다음 단계: 게시판에서 고객 접촉 기록 또는 THEKIE 지원 요청' : '다음 단계: THEKIE 확인 -> 게시판 답변 -> 견적 진행'}</em>
          </div>
          <div className="flow-footer-actions complete-actions">
            <button type="button" onClick={() => openPartner('board')}>{completion.primaryActionLabel}</button>
            <button type="button" className="secondary" onClick={() => {
              setDraft({ ...emptyDraft, customerName: draft.customerName })
              setStep(kind === 'customerRegistration' ? 'input' : 'select')
            }}>{completion.secondaryActionLabel}</button>
            <button type="button" className="secondary wide" onClick={() => openPartner('home')}>홈으로 가기</button>
          </div>
        </section>
      )}
    </div>
  )
}

function FlowStepper({ activeStep, kind }: { activeStep: PartnerRequestFlowStep; kind: PartnerRequestFlowKind }) {
  const labels: Record<PartnerRequestFlowStep, string> = {
    select: '선택',
    input: '입력',
    review: '확인',
    complete: '완료',
  }
  const steps = getPartnerRequestFlowSteps(kind)
  const activeIndex = steps.indexOf(activeStep)
  return (
    <ol className="flow-stepper" aria-label="요청 진행 단계">
      {steps.map((step, index) => (
        <li key={step} className={index <= activeIndex ? 'active' : ''}>
          <span>{index + 1}</span>
          <b>{labels[step]}</b>
        </li>
      ))}
    </ol>
  )
}

function FlowFormFields({ kind, draft, updateDraft }: { kind: PartnerRequestFlowKind; draft: FlowDraft; updateDraft: (field: keyof FlowDraft, value: string) => void }) {
  return (
    <div className="flow-form-grid">
      <label>고객명<input value={draft.customerName} onChange={(event) => updateDraft('customerName', event.target.value)} placeholder="예: OO공장" /></label>
      <label>CODE<input value={draft.companyCode} onChange={(event) => updateDraft('companyCode', event.target.value)} placeholder="비워두면 자동 생성" /></label>
      <label>담당자<input value={draft.contactPerson} onChange={(event) => updateDraft('contactPerson', event.target.value)} placeholder="예: 김담당" /></label>
      <label>연락처/이메일<input value={draft.contact} onChange={(event) => updateDraft('contact', event.target.value)} placeholder="전화 또는 이메일" /></label>
      {kind === 'customerRegistration' ? (
        <>
          <label>업종<input value={draft.industry} onChange={(event) => updateDraft('industry', event.target.value)} placeholder="예: 제조업" /></label>
          <label>지역<input value={draft.region} onChange={(event) => updateDraft('region', event.target.value)} placeholder="예: 경기 성남" /></label>
          <label>고객 니즈<select value={draft.need} onChange={(event) => updateDraft('need', event.target.value)}>
            {['EMS', '스마트미터', 'RTU', 'ZEB', '탄소관리', '정부지원사업'].map((item) => <option key={item}>{item}</option>)}
          </select></label>
        </>
      ) : (
        <>
          <label>제품<select value={draft.product} onChange={(event) => updateDraft('product', event.target.value)}>
            {['CxEMS', 'REMS', '스마트미터', 'RTU', 'ZEB 컨설팅', '탄소관리'].map((item) => <option key={item}>{item}</option>)}
          </select></label>
          <label>수량/범위<input value={draft.quantity} onChange={(event) => updateDraft('quantity', event.target.value)} placeholder="예: 12개소 / 1개 건물" /></label>
          <label>예산/희망일<input value={draft.budgetHint} onChange={(event) => updateDraft('budgetHint', event.target.value)} placeholder="예: 5천만원 내외" /></label>
          <label>필요 마감일<input type="date" value={draft.dueDate} onChange={(event) => updateDraft('dueDate', event.target.value)} /></label>
        </>
      )}
      <label className="wide">특이사항<textarea value={draft.note} onChange={(event) => updateDraft('note', event.target.value)} placeholder={kind === 'customerRegistration' ? '고객이 말한 니즈, 현재 상황, 다음 접촉 일정을 적어주세요.' : '견적에 반영해야 할 구성, 설치 범위, 고객 요청사항을 적어주세요.'} /></label>
    </div>
  )
}

function FlowReview({ kind, draft }: { kind: PartnerRequestFlowKind; draft: FlowDraft }) {
  const rows = kind === 'customerRegistration'
    ? [
        ['고객명', draft.customerName],
        ['담당자', draft.contactPerson || '미입력'],
        ['업종/지역', `${draft.industry || '미입력'} / ${draft.region || '미입력'}`],
        ['니즈', draft.need],
        ['특이사항', draft.note || '미입력'],
      ]
    : [
        ['고객명', draft.customerName],
        ['제품', draft.product],
        ['수량/범위', draft.quantity || '미입력'],
        ['예산/마감', `${draft.budgetHint || '미입력'} / ${draft.dueDate || '미입력'}`],
        ['특이사항', draft.note || '미입력'],
      ]
  return (
    <div className="flow-review-list">
      {rows.map(([label, value]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
}

function buildPartnerRequestInput(kind: PartnerRequestFlowKind, draft: FlowDraft): { kind: PartnerRequestKind; title: string; body: string; customerName?: string } {
  if (kind === 'quoteRequest') {
    return {
      kind: '지원 요청',
      title: `${draft.customerName || '고객'} ${draft.product} 견적 요청`,
      customerName: draft.customerName || undefined,
      body: [
        `요청유형: 견적 요청`,
        `고객명: ${draft.customerName || '미입력'}`,
        `담당자: ${draft.contactPerson || '미입력'}`,
        `제품: ${draft.product}`,
        `수량/범위: ${draft.quantity || '미입력'}`,
        `예산/희망일: ${draft.budgetHint || '미입력'}`,
        `필요 마감일: ${draft.dueDate || '미입력'}`,
        `특이사항: ${draft.note || '미입력'}`,
      ].join('\n'),
    }
  }

  return {
    kind: '고객 소개',
    title: `${draft.customerName || '신규 고객'} 등록`,
    customerName: draft.customerName || undefined,
    body: [
        `요청유형: 영업건 등록`,
      `CODE: ${draft.companyCode || '자동 생성'}`,
      `고객명: ${draft.customerName || '미입력'}`,
      `담당자: ${draft.contactPerson || '미입력'}`,
      `연락처/이메일: ${draft.contact || '미입력'}`,
      `업종: ${draft.industry || '미입력'}`,
      `지역: ${draft.region || '미입력'}`,
      `고객 니즈: ${draft.need}`,
      `특이사항: ${draft.note || '미입력'}`,
    ].join('\n'),
  }
}

function isDraftReady(kind: PartnerRequestFlowKind, draft: FlowDraft) {
  if (!draft.customerName.trim()) return false
  if (kind === 'quoteRequest') return Boolean(draft.product.trim())
  return Boolean(draft.need.trim())
}

function flowSubject(kind: PartnerRequestFlowKind, draft: FlowDraft) {
  if (kind === 'quoteRequest') return `${draft.customerName || '고객'} ${draft.product}`.trim()
  return draft.customerName || '신규 고객'
}
