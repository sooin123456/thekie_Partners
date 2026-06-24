import { useState } from 'react'
import type { AdminOpportunityCreateInput } from '../client/apiClient'
import type { AdminPartnerAccount, OpportunityRecord } from '../types/productionContracts'
import { parseOptionalNumber } from './partnerActionFormUtils'

export function AdminOpportunityCreateForm({
  partnerAccounts,
  createOpportunity,
}: {
  partnerAccounts: AdminPartnerAccount[]
  createOpportunity: (input: AdminOpportunityCreateInput) => Promise<void>
}) {
  const approvedPartners = partnerAccounts.filter((partner) => partner.status === 'approved')
  const fallbackPartnerId = approvedPartners[0]?.id ?? partnerAccounts[0]?.id ?? 1
  const [form, setForm] = useState({
    partnerId: String(fallbackPartnerId),
    title: '',
    sourceBody: '',
    localGovernment: '',
    ownerDepartment: '',
    contactPerson: '',
    certificationType: '해당없음' as OpportunityRecord['certificationType'],
    budgetRange: '',
    procurementChannel: '조달청' as OpportunityRecord['procurementChannel'],
    ministry: '지자체' as OpportunityRecord['ministry'],
    bidStatus: '입찰 전' as OpportunityRecord['bidStatus'],
    projectStartDate: '',
    projectEndDate: '',
    expectedCloseDate: '',
    dealAmountKrw: '',
    winProbability: '50',
    internalNote: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const updateForm = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const submit = async () => {
    if (!form.title.trim()) {
      setError('영업건 제목을 입력해주세요.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await createOpportunity({
        partnerId: Number(form.partnerId),
        title: form.title.trim(),
        sourceBody: form.sourceBody.trim() || undefined,
        localGovernment: form.localGovernment.trim() || undefined,
        ownerDepartment: form.ownerDepartment.trim() || undefined,
        contactPerson: form.contactPerson.trim() || undefined,
        certificationType: form.certificationType,
        budgetRange: form.budgetRange.trim() || undefined,
        procurementChannel: form.procurementChannel,
        ministry: form.ministry,
        bidStatus: form.bidStatus,
        projectStartDate: form.projectStartDate || undefined,
        projectEndDate: form.projectEndDate || undefined,
        expectedCloseDate: form.expectedCloseDate || undefined,
        dealAmountKrw: parseOptionalNumber(form.dealAmountKrw),
        winProbability: parseOptionalNumber(form.winProbability),
        internalNote: form.internalNote.trim() || undefined,
      })
      setForm((current) => ({
        ...current,
        title: '',
        sourceBody: '',
        localGovernment: '',
        ownerDepartment: '',
        contactPerson: '',
        budgetRange: '',
        projectStartDate: '',
        projectEndDate: '',
        expectedCloseDate: '',
        dealAmountKrw: '',
        winProbability: '50',
        internalNote: '',
      }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="opportunity-create-form">
      <div className="form-grid tight">
        <label>부여 파트너<select value={form.partnerId} onChange={(event) => updateForm('partnerId', event.target.value)}>
          {(approvedPartners.length ? approvedPartners : partnerAccounts).map((partner) => <option key={partner.id} value={partner.id}>{partner.partnerName} · {partner.partnerType}</option>)}
        </select></label>
        <label>영업건 제목<input value={form.title} onChange={(event) => updateForm('title', event.target.value)} placeholder="예: 성남시 공공청사 EMS 제안" /></label>
        <label>지자체/기관<input value={form.localGovernment} onChange={(event) => updateForm('localGovernment', event.target.value)} placeholder="성남시" /></label>
        <label>담당부서<input value={form.ownerDepartment} onChange={(event) => updateForm('ownerDepartment', event.target.value)} placeholder="시설관리과" /></label>
        <label>담당자<input value={form.contactPerson} onChange={(event) => updateForm('contactPerson', event.target.value)} placeholder="김담당" /></label>
        <label>예산범위<input value={form.budgetRange} onChange={(event) => updateForm('budgetRange', event.target.value)} placeholder="3억~5억" /></label>
        <label>예비/본인증<select value={form.certificationType} onChange={(event) => updateForm('certificationType', event.target.value)}>
          {(['예비인증', '본인증', '해당없음'] as const).map((item) => <option key={item} value={item}>{item}</option>)}
        </select></label>
        <label>조달 구분<select value={form.procurementChannel} onChange={(event) => updateForm('procurementChannel', event.target.value)}>
          {(['조달청', '수의/직접', '민간', '기타'] as const).map((item) => <option key={item} value={item}>{item}</option>)}
        </select></label>
        <label>소관/발주<select value={form.ministry} onChange={(event) => updateForm('ministry', event.target.value)}>
          {(['국방부', '국토부', '산업부', '환경부', '지자체', '기타'] as const).map((item) => <option key={item} value={item}>{item}</option>)}
        </select></label>
        <label>입찰 전/후<select value={form.bidStatus} onChange={(event) => updateForm('bidStatus', event.target.value)}>
          {(['입찰 전', '입찰 후', '수의 검토', '미정'] as const).map((item) => <option key={item} value={item}>{item}</option>)}
        </select></label>
        <label>시작일<input type="date" value={form.projectStartDate} onChange={(event) => updateForm('projectStartDate', event.target.value)} /></label>
        <label>종료일<input type="date" value={form.projectEndDate} onChange={(event) => updateForm('projectEndDate', event.target.value)} /></label>
        <label>예상 마감일<input type="date" value={form.expectedCloseDate} onChange={(event) => updateForm('expectedCloseDate', event.target.value)} /></label>
        <label>금액<input inputMode="numeric" value={form.dealAmountKrw} onChange={(event) => updateForm('dealAmountKrw', event.target.value)} placeholder="300000000" /></label>
        <label>수주확률<input inputMode="numeric" value={form.winProbability} onChange={(event) => updateForm('winProbability', event.target.value)} placeholder="0-100" /></label>
        <label>내부 노트<input value={form.internalNote} onChange={(event) => updateForm('internalNote', event.target.value)} placeholder="관리자 참고 메모" /></label>
      </div>
      <label className="wide-textarea">상담 원문/출처<textarea value={form.sourceBody} onChange={(event) => updateForm('sourceBody', event.target.value)} placeholder="전화/미팅에서 들은 내용을 그대로 남기면 파트너 메모로 보존됩니다." /></label>
      {error && <p className="form-error">{error}</p>}
      <button type="button" onClick={() => { void submit() }} disabled={submitting}>{submitting ? '등록 중' : '영업건 등록'}</button>
    </div>
  )
}
