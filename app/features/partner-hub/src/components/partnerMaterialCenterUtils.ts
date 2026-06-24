import type { MaterialItem, NewsItem } from '../types/domain'

export const partnerMaterialFilters = ['전체', '고객 설명용', '파트너 필요용', '공지', '정책 트렌드', '제도 사례'] as const
export type PartnerMaterialFilter = (typeof partnerMaterialFilters)[number]

export function filterPartnerMaterials(materials: MaterialItem[], activeFilter: PartnerMaterialFilter) {
  if (activeFilter === '전체') return materials
  return materials.filter((material) => material.type === activeFilter)
}

export function sortPartnerNews(newsList: NewsItem[]) {
  return [...newsList].sort((left, right) => Number(Boolean(right.pinned)) - Number(Boolean(left.pinned)))
}
