export type ZebReviewEngineInput = {
  address: string
  buildingUse: string
  areaM2: number
  floors: string
  buildingType: string
  primaryDemandKwhM2Year?: number
  primaryProductionKwhM2Year?: number
  hasEnergyManagementSystem: boolean
}

export type ZebReviewEngineResult = {
  confidence: number
  expectedGrade: string
  status: '검토 가능' | '보완 필요' | '검토 불가'
  missing: string[]
  energyIndependenceRate: number | null
  privateFormula: string
  privateCost: string
  meteringRecommendation: string[]
}

type GradeCode = 'ZEB +' | 'ZEB 1' | 'ZEB 2' | 'ZEB 3' | 'ZEB 4' | 'ZEB 5' | 'below'

const gradeRank: Record<GradeCode, number> = {
  'ZEB +': 0,
  'ZEB 1': 1,
  'ZEB 2': 2,
  'ZEB 3': 3,
  'ZEB 4': 4,
  'ZEB 5': 5,
  below: 99,
}

export function evaluateZebReview(input: ZebReviewEngineInput): ZebReviewEngineResult {
  const missing = [
    input.address.trim() ? '' : '주소',
    input.buildingUse.trim() ? '' : '건물 용도',
    input.areaM2 > 0 ? '' : '연면적',
    input.floors.trim() ? '' : '층수',
    input.primaryDemandKwhM2Year && input.primaryDemandKwhM2Year > 0 ? '' : '연간 단위면적당 1차에너지소요량',
    input.primaryProductionKwhM2Year !== undefined && input.primaryProductionKwhM2Year >= 0 ? '' : '연간 단위면적당 1차에너지생산량',
    input.hasEnergyManagementSystem ? '' : 'BEMS 또는 원격검침전자식 계량기 설치 확인',
  ].filter(Boolean)

  const energyIndependenceRate = calculateEnergyIndependenceRate(input.primaryDemandKwhM2Year, input.primaryProductionKwhM2Year)

  if (missing.length > 0 || energyIndependenceRate === null || input.primaryDemandKwhM2Year === undefined) {
    return {
      confidence: Math.max(35, 82 - missing.length * 9),
      expectedGrade: '산정 보류',
      status: '보완 필요',
      missing,
      energyIndependenceRate,
      privateFormula: '관리자 참고: 필수 입력값이 부족하여 공식 산식을 확정 계산하지 않았습니다.',
      privateCost: '관리자 참고: 등급 산정 보류 상태에서는 공사비 범위를 제시하지 않습니다.',
      meteringRecommendation: recommendMetering(input),
    }
  }

  const independenceGrade = gradeByEnergyIndependence(energyIndependenceRate)
  const primaryDemandGrade = gradeByPrimaryDemand(input.primaryDemandKwhM2Year, isResidentialUse(input.buildingUse))
  const expectedGradeCode = gradeRank[independenceGrade] <= gradeRank[primaryDemandGrade] ? independenceGrade : primaryDemandGrade
  const legalMinimumMissing = legalMinimumGaps(input, energyIndependenceRate, primaryDemandGrade)
  const status = expectedGradeCode === 'below' || legalMinimumMissing.length > 0 ? '검토 불가' : '검토 가능'
  const expectedGrade = expectedGradeCode === 'below' ? '인증 기준 미달' : `예상 ${expectedGradeCode}등급`

  return {
    confidence: status === '검토 가능' ? 92 : 72,
    expectedGrade,
    status,
    missing: legalMinimumMissing,
    energyIndependenceRate: Math.round(energyIndependenceRate),
    privateFormula: [
      `에너지자립률 = ${input.primaryProductionKwhM2Year} / ${input.primaryDemandKwhM2Year} × 100 = ${energyIndependenceRate.toFixed(1)}%`,
      `자립률 기준 등급: ${formatGrade(independenceGrade)}`,
      `1차에너지소요량 기준 등급: ${formatGrade(primaryDemandGrade)}`,
    ].join(' · '),
    privateCost: estimateCostRange(input.areaM2, status),
    meteringRecommendation: recommendMetering(input),
  }
}

function calculateEnergyIndependenceRate(primaryDemand?: number, primaryProduction?: number) {
  if (!primaryDemand || primaryDemand <= 0 || primaryProduction === undefined || primaryProduction < 0) return null
  return (primaryProduction / primaryDemand) * 100
}

function gradeByEnergyIndependence(rate: number): GradeCode {
  if (rate >= 120) return 'ZEB +'
  if (rate >= 100) return 'ZEB 1'
  if (rate >= 80) return 'ZEB 2'
  if (rate >= 60) return 'ZEB 3'
  if (rate >= 40) return 'ZEB 4'
  if (rate >= 20) return 'ZEB 5'
  return 'below'
}

function gradeByPrimaryDemand(demand: number, residential: boolean): GradeCode {
  if (residential) {
    if (demand < -10) return 'ZEB +'
    if (demand < 10) return 'ZEB 1'
    if (demand < 30) return 'ZEB 2'
    if (demand < 50) return 'ZEB 3'
    if (demand < 70) return 'ZEB 4'
    if (demand < 90) return 'ZEB 5'
    return 'below'
  }

  if (demand < -70) return 'ZEB +'
  if (demand < -30) return 'ZEB 1'
  if (demand < 10) return 'ZEB 2'
  if (demand < 50) return 'ZEB 3'
  if (demand < 90) return 'ZEB 4'
  if (demand < 130) return 'ZEB 5'
  return 'below'
}

function legalMinimumGaps(input: ZebReviewEngineInput, energyIndependenceRate: number, primaryDemandGrade: GradeCode) {
  return [
    energyIndependenceRate >= 20 ? '' : '에너지자립률 20% 이상',
    primaryDemandGrade !== 'below' ? '' : `${isResidentialUse(input.buildingUse) ? '주거용' : '비주거용'} 1차에너지소요량 ZEB 5등급 이상`,
    input.hasEnergyManagementSystem ? '' : 'BEMS 또는 원격검침전자식 계량기 설치 확인',
  ].filter(Boolean)
}

function isResidentialUse(buildingUse: string) {
  return /주거|공동주택|기숙사|아파트|연립|다세대/.test(buildingUse)
}

function formatGrade(grade: GradeCode) {
  return grade === 'below' ? '기준 미달' : grade
}

function estimateCostRange(areaM2: number, status: ZebReviewEngineResult['status']) {
  if (status !== '검토 가능') return '관리자 참고: 인증 기준 미달 항목 보완 후 공사비 재산정 필요'
  const low = Math.round((areaM2 * 180_000) / 100_000_000) / 10
  const high = Math.round((areaM2 * 320_000) / 100_000_000) / 10
  return `관리자 참고: 약 ${low}억~${high}억 범위, 도면/설비표 확인 후 보정`
}

function recommendMetering(input: ZebReviewEngineInput) {
  const floorCount = Number(input.floors.match(/\d+/)?.[0] ?? 1)
  const floorMeters = Math.max(1, floorCount)
  const facilityMeters = input.areaM2 >= 5000 ? 4 : 2

  return [
    '메인 에너지원별 원격검침 계량 1식',
    `층별 또는 구역별 전력 계측 ${floorMeters}식`,
    `주요 열원/공조/급탕 설비 계측 ${facilityMeters}식`,
  ]
}
