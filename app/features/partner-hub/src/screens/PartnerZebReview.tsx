import { useState, type ChangeEvent } from 'react'
import { Calculator, FileCheck2, Upload } from 'lucide-react'
import { zebCase } from '../data/mockData'
import { buildReviewFileInput, validateReviewFiles, type RejectedFile } from '../client/fileSelection'
import { runtimeApiClient } from '../client/runtimeClient'
import { fileToBase64 } from '../lib/fileUtils'
import type { AlertItem, PartnerView } from '../types/domain'
import type { PartnerZebResult, ReviewFile } from '../types/productionContracts'
import { PageTitle, SectionHead } from '../components/SharedUi'

export function ZebReview({ partnerToken, addAlert, refreshAdminZebCases, openPartner }: { partnerToken: string; addAlert: (alert: AlertItem) => void; refreshAdminZebCases: () => Promise<void>; openPartner: (view: PartnerView) => void }) {
  const [form, setForm] = useState({
    address: zebCase.address,
    buildingUse: zebCase.use,
    areaM2: 7800,
    floors: zebCase.floors,
    buildingType: zebCase.buildingType,
    primaryDemandKwhM2Year: 86,
    primaryProductionKwhM2Year: 42,
    hasEnergyManagementSystem: true,
    note: 'BEMS 없음, 태양광 설치 가능성 있음',
  })
  const [result, setResult] = useState<PartnerZebResult | null>(null)
  const [reviewFiles, setReviewFiles] = useState<ReviewFile[]>([])
  const [rejectedFiles, setRejectedFiles] = useState<RejectedFile[]>([])
  const [submitting, setSubmitting] = useState(false)

  const updateForm = (key: keyof typeof form, value: string | boolean) => {
    setForm((current) => ({
      ...current,
      [key]: ['areaM2', 'primaryDemandKwhM2Year', 'primaryProductionKwhM2Year'].includes(key)
        ? Number(String(value).replace(/[^0-9.]/g, ''))
        : value,
    }))
  }

  const handleFileSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const selectedFiles = Array.from(input.files ?? [])
    const validation = validateReviewFiles(selectedFiles.map((file) => ({ name: file.name, size: file.size })))
    const registeredFiles: ReviewFile[] = []

    setRejectedFiles(validation.rejected)

    for (const file of validation.accepted) {
      const registeredFile = await runtimeApiClient.uploadFile(
        partnerToken,
        {
          ...buildReviewFileInput(file, 'zeb_case', result?.id ?? 1),
          contentBase64: await fileToBase64(selectedFiles.find((selectedFile) => selectedFile.name === file.name && selectedFile.size === file.size)),
        },
      )
      registeredFiles.push(registeredFile)
    }

    if (registeredFiles.length > 0) {
      setReviewFiles((current) => [...registeredFiles, ...current])
      addAlert({
        title: 'ZEB 파일 등록',
        body: `${registeredFiles.length}개 파일이 보안 검사 대기 상태로 등록되었습니다.`,
        meta: 'API 처리 + extraction queue 대기',
      })
    }

    if (validation.rejected.length > 0) {
      addAlert({
        title: 'ZEB 파일 등록 실패',
        body: `${validation.rejected.length}개 파일은 형식 또는 용량 기준을 충족하지 못했습니다.`,
        meta: '앱 검증에서 차단',
      })
    }

    await refreshAdminZebCases()
    input.value = ''
  }

  const submitZebReview = async () => {
    setSubmitting(true)
    try {
      const nextResult = await runtimeApiClient.createZebCase(partnerToken, {
        address: form.address,
        buildingUse: form.buildingUse,
        areaM2: form.areaM2,
        floors: form.floors,
        buildingType: form.buildingType,
        primaryDemandKwhM2Year: form.primaryDemandKwhM2Year,
        primaryProductionKwhM2Year: form.primaryProductionKwhM2Year,
        hasEnergyManagementSystem: form.hasEnergyManagementSystem,
      })
      setResult(nextResult)
      await refreshAdminZebCases()
      addAlert({
        title: 'ZEB 검토 접수',
        body: `${nextResult.expectedGrade} / ${nextResult.status} 결과가 생성되었습니다.`,
        meta: 'API 처리 + 관리자 비공개 근거 분리',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const visibleResult = result ?? {
    id: 0,
    confidence: zebCase.confidence,
    expectedGrade: zebCase.expectedGrade,
    status: zebCase.status,
    missing: zebCase.missing,
    disclaimer: '입력자료 기반 예비 검토 결과이며, 최종 인증 판단이 아닙니다.',
    nextStepNotice: 'THEKIE 검토 후 확정 결과와 보완자료 요청을 안내합니다.',
  }

  return (
    <div className="zeb-screen">
      <PageTitle title="ZEB 검토 접수" desc="예비인증/본인증 여부, 담당자, 예산, 일정, 자료 보유 상태를 접수합니다." />
      <section className="zeb-form">
        <div className="field-grid">
          <label>주소<input value={form.address} onChange={(event) => updateForm('address', event.target.value)} /></label>
          <label>건물 용도<input value={form.buildingUse} onChange={(event) => updateForm('buildingUse', event.target.value)} /></label>
          <label>연면적<input value={`${form.areaM2}`} onChange={(event) => updateForm('areaM2', event.target.value)} /></label>
          <label>층수<input value={form.floors} onChange={(event) => updateForm('floors', event.target.value)} /></label>
          <label>신축/기축<input value={form.buildingType} onChange={(event) => updateForm('buildingType', event.target.value)} /></label>
          <label>1차에너지소요량<input value={`${form.primaryDemandKwhM2Year}`} onChange={(event) => updateForm('primaryDemandKwhM2Year', event.target.value)} /></label>
          <label>1차에너지생산량<input value={`${form.primaryProductionKwhM2Year}`} onChange={(event) => updateForm('primaryProductionKwhM2Year', event.target.value)} /></label>
          <label className="check-field"><input type="checkbox" checked={form.hasEnergyManagementSystem} onChange={(event) => updateForm('hasEnergyManagementSystem', event.target.checked)} />BEMS/원격검침 확인</label>
          <label>상담 메모<input value={form.note} onChange={(event) => updateForm('note', event.target.value)} /></label>
        </div>
        <label className="upload-zone">
          <input className="file-input" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls,.docx,.hwp" onChange={handleFileSelection} />
          <Upload size={20} />
          <strong>도면, 사진, 에너지 사용 자료 업로드</strong>
          <span>PDF, 이미지, 엑셀, 워드/한글 문서를 첨부합니다.</span>
        </label>
        <div className="zeb-action-row">
          <button type="button" onClick={submitZebReview} disabled={submitting}><Calculator size={16} />{submitting ? '접수 중' : '검토 접수'}</button>
        </div>
        {rejectedFiles.length > 0 && (
          <div className="file-reject-grid">
            {rejectedFiles.map((file) => (
              <span key={`${file.name}-${file.reason}`}>{file.name} · {file.reason}</span>
            ))}
          </div>
        )}
        {reviewFiles.length > 0 && (
          <div className="file-status-grid">
            {reviewFiles.map((file) => (
              <span key={file.id}><FileCheck2 size={14} />{file.fileName} · {file.scanStatus} · {file.extractionStatus}</span>
            ))}
          </div>
        )}
      </section>

      <section className="zeb-result">
        <div className="score-ring">
          <strong>{visibleResult.confidence}점</strong>
          <span>검토 신뢰도</span>
        </div>
        <div>
          <h2>{visibleResult.expectedGrade}</h2>
          <p>{visibleResult.status}</p>
          {'energyIndependenceRate' in visibleResult && visibleResult.energyIndependenceRate !== null && <small>에너지자립률 {visibleResult.energyIndependenceRate}% 기준</small>}
          <div className="zeb-disclaimer">
            <small>{visibleResult.disclaimer}</small>
            <small>{visibleResult.nextStepNotice}</small>
          </div>
        </div>
      </section>

      <section className="home-section">
        <SectionHead title="부족자료" />
        <div className="missing-list">
          {visibleResult.missing.map((item) => <span key={item}>{item}</span>)}
        </div>
      </section>

      <section className="summary-only">
        <strong>앱 안 고객 설명용 요약</strong>
        <p>외부 링크/PDF 없이 앱 화면에서만 보여주는 요약입니다. 예상 등급, 보완 필요 항목, THEKIE 상담 필요 안내만 포함합니다.</p>
        <button type="button" onClick={() => openPartner('memo')}>상담/견적 요청으로 연결</button>
      </section>
    </div>
  )
}
