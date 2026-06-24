import { CheckCircle2, FileCheck2, ShieldCheck, Trash2 } from 'lucide-react'
import { zebCase } from '../data/mockData'
import type { AdminZebCaseView, ReviewFile } from '../types/productionContracts'
import { scanLabel } from '../lib/fileUtils'
import { AdminHeader, PanelHead } from '../components/AdminLayoutParts'

export function AdminZebDetail({
  adminZebCases,
  refreshAdminZebCases,
  setReviewFileScanStatus,
  downloadReviewFile,
  deleteReviewFile,
}: {
  adminZebCases: AdminZebCaseView[]
  refreshAdminZebCases: () => Promise<void>
  setReviewFileScanStatus: (file: ReviewFile, scanStatus: ReviewFile['scanStatus']) => Promise<void>
  downloadReviewFile: (file: ReviewFile) => Promise<void>
  deleteReviewFile: (file: ReviewFile) => Promise<void>
}) {
  const selectedCase = adminZebCases.at(-1)
  const meteringItems = selectedCase?.meteringRecommendation.length
    ? selectedCase.meteringRecommendation
    : ['파트너가 ZEB 검토를 실행하면 관제점 추천 후보가 표시됩니다.']

  return (
    <>
      <AdminHeader title="ZEB 검토 상세" desc="파트너에게는 간단 결과만, 관리자에게는 계산 근거와 관제점/공사비를 보여줍니다." />
      <div className="admin-two-col">
        <section className="admin-panel">
          <PanelHead title="AI 추출/분류" desc="업로드 파일에서 추출한 값을 검토자가 확인합니다." action="새로고침" onAction={() => { void refreshAdminZebCases() }} />
          <div className="extract-grid">
            {selectedCase?.files.length ? selectedCase.files.map((file) => (
              <article className="file-review-row" key={file.id}>
                <div>
                  <strong>{file.fileName}</strong>
                  <small>{file.extension.toUpperCase()} · {(file.byteSize / 1024 / 1024).toFixed(1)}MB · {file.extractionStatus}</small>
                </div>
                <div className="file-actions">
                  <span className={`scan-${file.scanStatus}`}>{scanLabel(file.scanStatus)}</span>
                  <button type="button" aria-label={`${file.fileName} 정상 처리`} onClick={() => { void setReviewFileScanStatus(file, 'clean') }}>
                    <CheckCircle2 size={14} />
                  </button>
                  <button type="button" aria-label={`${file.fileName} 차단 처리`} onClick={() => { void setReviewFileScanStatus(file, 'blocked') }}>
                    <ShieldCheck size={14} />
                  </button>
                  <button type="button" aria-label={`${file.fileName} 다운로드`} disabled={file.scanStatus !== 'clean'} onClick={() => { void downloadReviewFile(file) }}>
                    <FileCheck2 size={14} />
                  </button>
                  <button type="button" aria-label={`${file.fileName} 삭제`} onClick={() => { void deleteReviewFile(file) }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            )) : (
              <>
                <span>등록된 파일 없음</span>
                <span>파트너 ZEB 화면에서 파일 등록 시 표시</span>
              </>
            )}
          </div>
          <div className="field-grid admin-fields">
            <label>파트너<input value={selectedCase?.partnerName ?? '대기 중'} readOnly /></label>
            <label>주소<input value={selectedCase?.address ?? zebCase.address} readOnly /></label>
            <label>용도<input value={selectedCase?.buildingUse ?? zebCase.use} readOnly /></label>
            <label>연면적<input value={selectedCase ? `${selectedCase.areaM2}㎡` : zebCase.area} readOnly /></label>
            <label>층수<input value={selectedCase?.floors ?? zebCase.floors} readOnly /></label>
            <label>상태<input value={selectedCase?.status ?? '파트너 제출 대기'} readOnly /></label>
          </div>
        </section>
        <section className="admin-panel">
          <PanelHead title="비공개 검토 결과" desc="계산식, 공사비, 관제점 추천은 관리자 전용입니다." />
          <div className="zeb-result admin-result">
            <div className="score-ring"><strong>{selectedCase?.confidence ?? zebCase.confidence}점</strong><span>검토 신뢰도</span></div>
            <div><h2>{selectedCase?.expectedGrade ?? zebCase.expectedGrade} / {selectedCase?.status ?? zebCase.status}</h2><p>{selectedCase?.privateFormula ?? '파트너가 ZEB 검토를 실행하면 내부 계산 근거가 표시됩니다.'}</p></div>
          </div>
          <div className="private-box">{selectedCase?.privateCost ?? '관리자 참고 공사비 범위 대기'}</div>
          <div className="point-table">
            {meteringItems.map((point) => <span key={point}>{point}</span>)}
          </div>
        </section>
      </div>
    </>
  )
}
