import { useState } from 'react'
import { Archive, ChevronRight } from 'lucide-react'
import type { MaterialItem, NewsItem } from '../types/domain'
import { filterPartnerMaterials, partnerMaterialFilters, sortPartnerNews, type PartnerMaterialFilter } from './partnerMaterialCenterUtils'
import { PageTitle, SectionHead } from './SharedUi'

export function MaterialCenter({ materialList, newsList }: { materialList: MaterialItem[]; newsList: NewsItem[] }) {
  const sortedNews = sortPartnerNews(newsList)
  const [activeFilter, setActiveFilter] = useState<PartnerMaterialFilter>('전체')
  const [selectedNewsId, setSelectedNewsId] = useState(sortedNews[0]?.id ?? 0)
  const selectedNews = sortedNews.find((item) => item.id === selectedNewsId) ?? sortedNews[0]
  const visibleMaterials = filterPartnerMaterials(materialList, activeFilter)

  return (
    <div className="material-screen">
      <PageTitle title="자료실" desc="고객 설명용, 파트너 필요용, 공지, 정책 트렌드, 제도 사례를 모아둡니다." />
      <section className="home-section end-news">
        <SectionHead title="공지·정책 트렌드·제도 사례" />
        <div className="content-board">
          <div className="content-board-list">
            {sortedNews.map((item) => (
              <button type="button" className={selectedNews?.id === item.id ? 'active' : ''} key={item.id} onClick={() => setSelectedNewsId(item.id)}>
                <span>{item.pinned ? '고정 공지' : item.category ?? item.meta}</span>
                <strong>{item.title}</strong>
                <small>{item.excerpt ?? item.meta}</small>
              </button>
            ))}
          </div>
          {selectedNews && (
            <article className="content-board-detail">
              <div>
                <Archive size={17} />
                <span>{selectedNews.category ?? selectedNews.meta}</span>
              </div>
              <strong>{selectedNews.title}</strong>
              <p>{selectedNews.body ?? selectedNews.excerpt ?? selectedNews.meta}</p>
              <small>{selectedNews.updatedAt ?? '앱 안에서 보기'} · 외부 링크 없이 파트너 포털에서만 확인</small>
            </article>
          )}
        </div>
        <div className="legacy-news-list">
          {sortedNews.slice(0, 2).map((item) => (
            <article key={item.id}>
              <Archive size={17} />
              <div><span>{item.category ?? item.meta}</span><strong>{item.title}</strong></div>
            </article>
          ))}
        </div>
      </section>
      <section className="home-section material-library-section">
        <SectionHead title="파트너 자료" />
        <div className="filter-row">
          {partnerMaterialFilters.map((filter) => (
            <button type="button" className={activeFilter === filter ? 'active' : ''} key={filter} onClick={() => setActiveFilter(filter)}>{filter}</button>
          ))}
        </div>
        <div className="material-list compact-materials">
          {visibleMaterials.map((item) => (
            <article key={item.title}>
              <span>{item.type}</span>
              <strong>{item.title}</strong>
              <p>{item.desc}</p>
              <button type="button">앱 안에서 보기<ChevronRight size={16} /></button>
            </article>
          ))}
          {visibleMaterials.length === 0 && (
            <article className="summary-only">
              <strong>{activeFilter} 자료가 없습니다</strong>
              <p>다른 구분을 선택하거나 관리자에게 자료 등록을 요청하세요.</p>
            </article>
          )}
        </div>
      </section>
    </div>
  )
}
