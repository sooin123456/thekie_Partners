import { describe, expect, it } from 'vitest'
import { evaluateZebReview } from './zebReviewEngine'

describe('ZEB review engine', () => {
  it('calculates energy independence rate and expected ZEB grade from official thresholds', () => {
    const result = evaluateZebReview({
      address: '서울시 강서구 공항대로',
      buildingUse: '공공업무시설',
      areaM2: 7800,
      floors: '지상 6층 / 지하 1층',
      buildingType: '기축 리모델링',
      primaryDemandKwhM2Year: 86,
      primaryProductionKwhM2Year: 42,
      hasEnergyManagementSystem: true,
    })

    expect(result.energyIndependenceRate).toBe(49)
    expect(result.expectedGrade).toBe('예상 ZEB 4등급')
    expect(result.status).toBe('검토 가능')
    expect(result.missing).toEqual([])
    expect(result.privateFormula).toContain('42 / 86 × 100 = 48.8%')
  })

  it('does not invent a grade when required energy inputs or BEMS evidence are missing', () => {
    const result = evaluateZebReview({
      address: '서울시 강서구 공항대로',
      buildingUse: '공공업무시설',
      areaM2: 7800,
      floors: '지상 6층 / 지하 1층',
      buildingType: '기축 리모델링',
      hasEnergyManagementSystem: false,
    })

    expect(result.expectedGrade).toBe('산정 보류')
    expect(result.status).toBe('보완 필요')
    expect(result.confidence).toBeLessThan(70)
    expect(result.missing).toContain('연간 단위면적당 1차에너지소요량')
    expect(result.missing).toContain('BEMS 또는 원격검침전자식 계량기 설치 확인')
  })

  it('blocks legal-minimum passing status below ZEB 5 or without energy management evidence', () => {
    const result = evaluateZebReview({
      address: '서울시 강서구 공항대로',
      buildingUse: '공공업무시설',
      areaM2: 7800,
      floors: '지상 6층 / 지하 1층',
      buildingType: '기축 리모델링',
      primaryDemandKwhM2Year: 132,
      primaryProductionKwhM2Year: 18,
      hasEnergyManagementSystem: true,
    })

    expect(result.energyIndependenceRate).toBe(14)
    expect(result.expectedGrade).toBe('인증 기준 미달')
    expect(result.status).toBe('검토 불가')
    expect(result.missing).toContain('에너지자립률 20% 이상')
  })
})
