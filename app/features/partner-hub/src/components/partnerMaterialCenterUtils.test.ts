import { describe, expect, it } from 'vitest'
import type { MaterialItem, NewsItem } from '../types/domain'
import { filterPartnerMaterials, partnerMaterialFilters, sortPartnerNews } from './partnerMaterialCenterUtils'

describe('partner material center utils', () => {
  it('keeps partner material filters aligned with launch categories', () => {
    expect(partnerMaterialFilters).toEqual(['전체', '고객 설명용', '파트너 필요용', '공지', '정책 트렌드', '제도 사례'])
  })

  it('filters materials by the selected partner-facing category', () => {
    const materials = [
      material({ id: 1, title: '고객 요약', type: '고객 설명용' }),
      material({ id: 2, title: '파트너 가이드', type: '파트너 필요용' }),
      material({ id: 3, title: '입찰 기준', type: '공지' }),
    ]

    expect(filterPartnerMaterials(materials, '전체').map((item) => item.title)).toEqual(['고객 요약', '파트너 가이드', '입찰 기준'])
    expect(filterPartnerMaterials(materials, '고객 설명용').map((item) => item.title)).toEqual(['고객 요약'])
    expect(filterPartnerMaterials(materials, '파트너 필요용').map((item) => item.title)).toEqual(['파트너 가이드'])
    expect(filterPartnerMaterials(materials, '공지').map((item) => item.title)).toEqual(['입찰 기준'])
  })

  it('places pinned news before ordinary policy and case posts', () => {
    const news = [
      newsItem({ id: 2, title: '제도 사례', pinned: false }),
      newsItem({ id: 1, title: '고정 공지', pinned: true }),
      newsItem({ id: 3, title: '정책 트렌드', pinned: false }),
    ]

    expect(sortPartnerNews(news).map((item) => item.title)).toEqual(['고정 공지', '제도 사례', '정책 트렌드'])
  })
})

function material(input: Partial<MaterialItem>): MaterialItem {
  return {
    id: 1,
    title: '자료',
    type: '고객 설명용',
    desc: '설명',
    published: true,
    ...input,
  }
}

function newsItem(input: Partial<NewsItem>): NewsItem {
  return {
    id: 1,
    title: '공지',
    meta: '정책',
    category: '공지',
    published: true,
    ...input,
  }
}
