import { evaluateZebReview } from './zebReviewEngine'
import { assertAdmin, assertKnownSession, assertPartner, findPartner } from './productionAccess'
import { findMemo, findMemoForPartner, findMemoOwner } from './productionMemoWorkflow'
import type {
  AdminZebCaseView,
  PartnerZebResult,
  ProductionRuntime,
  ReviewFile,
  RuntimeSession,
  ZebCaseRecord,
} from './productionTypes'
import {
  allowedExtensions,
  maxFileSize,
  nextId,
  partnerZebDisclaimer,
  partnerZebNextStepNotice,
} from './productionWorkflowUtils'

type ReviewFileInput = Pick<ReviewFile, 'fileName' | 'byteSize' | 'linkedType' | 'linkedId'> & Partial<Pick<ReviewFile, 'storageKey' | 'sha256'>>

type ZebCaseInput = Pick<ZebCaseRecord, 'address' | 'buildingUse' | 'areaM2' | 'floors' | 'buildingType'> & Partial<Pick<ZebCaseRecord, 'primaryDemandKwhM2Year' | 'primaryProductionKwhM2Year' | 'hasEnergyManagementSystem'>>
type AdminMemoZebInput = Partial<Pick<ZebCaseRecord, 'address' | 'buildingUse' | 'areaM2' | 'floors' | 'buildingType' | 'primaryDemandKwhM2Year' | 'primaryProductionKwhM2Year' | 'hasEnergyManagementSystem'>>

export function convertMemoToZebCaseForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  memoId: number,
  input: AdminMemoZebInput,
): { zebCase: ZebCaseRecord; created: boolean } {
  assertAdmin(session)
  const memo = findMemo(runtime, memoId)
  if (!memo.shared) {
    throw new Error('공유된 메모만 ZEB 검토로 전환할 수 있습니다.')
  }

  const existing = runtime.zebCases.find((item) => item.sourceMemoId === memoId)
  if (existing) {
    return { zebCase: existing, created: false }
  }

  const partner = findMemoOwner(runtime, memo)

  const evaluationInput = {
    address: input.address?.trim() || '주소 보완 필요',
    buildingUse: input.buildingUse?.trim() || '용도 보완 필요',
    areaM2: input.areaM2 ?? 0,
    floors: input.floors?.trim() || '층수 보완 필요',
    buildingType: input.buildingType?.trim() || '건물유형 보완 필요',
    primaryDemandKwhM2Year: input.primaryDemandKwhM2Year,
    primaryProductionKwhM2Year: input.primaryProductionKwhM2Year,
    hasEnergyManagementSystem: input.hasEnergyManagementSystem ?? false,
  }
  const evaluation = evaluateZebReview(evaluationInput)
  const zebCase: ZebCaseRecord = {
    id: nextId(runtime.zebCases),
    partnerId: partner.id,
    sourceMemoId: memo.id,
    ...evaluationInput,
    energyIndependenceRate: evaluation.energyIndependenceRate,
    confidence: evaluation.confidence,
    expectedGrade: evaluation.expectedGrade,
    status: evaluation.status,
    missing: evaluation.missing,
    privateCost: evaluation.privateCost,
    privateFormula: evaluation.privateFormula,
    meteringRecommendation: evaluation.meteringRecommendation,
  }

  runtime.zebCases.push(zebCase)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'zeb_case.converted_from_memo',
    targetType: 'zeb_case',
    targetId: zebCase.id,
    metadata: { sourceMemoId: memo.id, confidence: zebCase.confidence, status: zebCase.status },
  })

  return { zebCase, created: true }
}

export function registerFileForReview(runtime: ProductionRuntime, session: RuntimeSession, input: ReviewFileInput): ReviewFile {
  assertKnownSession(session)
  const extension = input.fileName.split('.').pop()?.toLowerCase() ?? ''

  if (!allowedExtensions.has(extension)) {
    throw new Error('허용되지 않는 파일 형식입니다.')
  }

  if (input.byteSize > maxFileSize) {
    throw new Error('파일 용량은 30MB 이하만 허용됩니다.')
  }

  assertReviewFileTarget(runtime, session, input.linkedType, input.linkedId)

  const file: ReviewFile = {
    id: nextId(runtime.files),
    fileName: input.fileName,
    storageKey: input.storageKey ?? `pending/${nextId(runtime.files)}-${input.fileName}`,
    sha256: input.sha256,
    extension,
    byteSize: input.byteSize,
    linkedType: input.linkedType,
    linkedId: input.linkedId,
    scanStatus: 'queued',
    extractionStatus: 'pending',
  }

  runtime.files.push(file)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'file.registered',
    targetType: 'file',
    targetId: file.id,
    metadata: { extension, byteSize: input.byteSize },
  })

  return file
}

export function setFileScanStatus(runtime: ProductionRuntime, session: RuntimeSession, fileId: number, scanStatus: ReviewFile['scanStatus'], reason: string): ReviewFile {
  assertAdmin(session)
  const file = runtime.files.find((item) => item.id === fileId)
  if (!file) throw new Error('파일을 찾을 수 없습니다.')

  const updated = { ...file, scanStatus }
  runtime.files = runtime.files.map((item) => (item.id === fileId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'file.scan_status_changed',
    targetType: 'file',
    targetId: fileId,
    metadata: { scanStatus, reason },
  })

  return updated
}

export function getCleanReviewFileForAdmin(runtime: ProductionRuntime, session: RuntimeSession, fileId: number): ReviewFile {
  assertAdmin(session)
  const file = runtime.files.find((item) => item.id === fileId)
  if (!file) throw new Error('파일을 찾을 수 없습니다.')
  if (file.scanStatus !== 'clean') {
    throw new Error('보안 검사를 통과한 파일만 다운로드할 수 있습니다.')
  }
  return file
}

export function deleteReviewFileForAdmin(runtime: ProductionRuntime, session: RuntimeSession, fileId: number): ReviewFile {
  assertAdmin(session)
  const file = runtime.files.find((item) => item.id === fileId)
  if (!file) throw new Error('파일을 찾을 수 없습니다.')

  runtime.files = runtime.files.filter((item) => item.id !== fileId)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'file.deleted',
    targetType: 'file',
    targetId: fileId,
    metadata: {
      storageKey: file.storageKey,
      scanStatus: file.scanStatus,
      linkedType: file.linkedType,
      linkedId: file.linkedId,
    },
  })

  return file
}

export function createZebCaseForSession(runtime: ProductionRuntime, session: RuntimeSession, input: ZebCaseInput): ZebCaseRecord {
  assertPartner(session)
  const partnerId = session.partnerId
  const evaluation = evaluateZebReview({
    ...input,
    hasEnergyManagementSystem: input.hasEnergyManagementSystem ?? /bems|원격검침/i.test(input.buildingType),
  })

  const zebCase: ZebCaseRecord = {
    id: nextId(runtime.zebCases),
    partnerId,
    ...input,
    hasEnergyManagementSystem: input.hasEnergyManagementSystem ?? /bems|원격검침/i.test(input.buildingType),
    energyIndependenceRate: evaluation.energyIndependenceRate,
    confidence: evaluation.confidence,
    expectedGrade: evaluation.expectedGrade,
    status: evaluation.status,
    missing: evaluation.missing,
    privateCost: evaluation.privateCost,
    privateFormula: evaluation.privateFormula,
    meteringRecommendation: evaluation.meteringRecommendation,
  }

  runtime.zebCases.push(zebCase)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'zeb_case.created',
    targetType: 'zeb_case',
    targetId: zebCase.id,
    metadata: { confidence: zebCase.confidence, expectedGrade: zebCase.expectedGrade },
  })

  return zebCase
}

export function toPartnerZebResult(zebCase: ZebCaseRecord): PartnerZebResult {
  return {
    id: zebCase.id,
    confidence: zebCase.confidence,
    expectedGrade: zebCase.expectedGrade,
    status: zebCase.status,
    missing: [...zebCase.missing],
    energyIndependenceRate: zebCase.energyIndependenceRate,
    disclaimer: partnerZebDisclaimer,
    nextStepNotice: partnerZebNextStepNotice,
  }
}

export function listAdminZebCases(runtime: ProductionRuntime, session: RuntimeSession): AdminZebCaseView[] {
  assertAdmin(session)

  return runtime.zebCases.map((zebCase) => ({
    ...zebCase,
    partnerName: findPartner(runtime, zebCase.partnerId).partnerName,
    files: runtime.files.filter((file) => file.linkedType === 'zeb_case' && file.linkedId === zebCase.id),
  }))
}

function assertReviewFileTarget(runtime: ProductionRuntime, session: RuntimeSession, linkedType: ReviewFile['linkedType'], linkedId: number) {
  if (linkedType === 'memo') {
    if (session.role === 'partner') {
      findMemoForPartner(runtime, linkedId, session.partnerId)
      return
    }
    findMemo(runtime, linkedId)
    return
  }

  const zebCase = runtime.zebCases.find((item) => item.id === linkedId)
  if (!zebCase) throw new Error('검토 파일을 연결할 대상을 찾을 수 없습니다.')
  if (session.role === 'partner' && zebCase.partnerId !== session.partnerId) {
    throw new Error('본인 검토 파일만 등록할 수 있습니다.')
  }
}
