import { useState } from 'react'
import type { MaterialItem, NewsItem } from '../types/domain'
import { AdminHeader, PanelHead } from './AdminLayoutParts'

export function AdminContent({
  materialList,
  newsList,
  createMaterial,
  updateMaterial,
  createNews,
  updateNews,
  toggleMaterialPublished,
  toggleNewsPublished,
}: {
  materialList: MaterialItem[]
  newsList: NewsItem[]
  createMaterial: (input: Omit<MaterialItem, 'id'>) => Promise<void>
  updateMaterial: (material: MaterialItem, input: Partial<Omit<MaterialItem, 'id'>>) => Promise<void>
  createNews: (input: Omit<NewsItem, 'id'>) => Promise<void>
  updateNews: (newsItem: NewsItem, input: Partial<Omit<NewsItem, 'id'>>) => Promise<void>
  toggleMaterialPublished: (material: MaterialItem) => Promise<void>
  toggleNewsPublished: (newsItem: NewsItem) => Promise<void>
}) {
  const [materialForm, setMaterialForm] = useState<Omit<MaterialItem, 'id'>>({
    title: '고객 미팅용 ZEB 체크리스트',
    type: '고객 설명용',
    desc: '아무것도 모르는 영업 파트너도 고객에게 설명할 수 있는 체크리스트',
    published: true,
  })
  const [newsForm, setNewsForm] = useState<Omit<NewsItem, 'id'>>({
    title: 'ZEB 검토 접수 전 필수자료 안내',
    meta: '공지',
    category: '공지',
    excerpt: '주소, 용도, 연면적, 층수, 에너지 자료를 먼저 확인합니다.',
    body: '파트너는 고객 상담 전 기본정보와 도면/고지서 보유 여부를 게시판에 남겨주세요.',
    pinned: true,
    published: true,
  })
  const [editingMaterialId, setEditingMaterialId] = useState<number | null>(null)
  const [editingNewsId, setEditingNewsId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState<'material' | 'news' | ''>('')

  const editingMaterial = materialList.find((material) => material.id === editingMaterialId) ?? null
  const editingNews = newsList.find((newsItem) => newsItem.id === editingNewsId) ?? null

  const submitMaterial = async () => {
    if (!materialForm.title.trim() || !materialForm.desc.trim()) return
    setSubmitting('material')
    try {
      if (editingMaterial) {
        await updateMaterial(editingMaterial, materialForm)
        setEditingMaterialId(null)
        resetMaterialForm()
      } else {
        await createMaterial(materialForm)
      }
    } finally {
      setSubmitting('')
    }
  }

  const submitNews = async () => {
    if (!newsForm.title.trim() || !newsForm.meta.trim()) return
    setSubmitting('news')
    try {
      if (editingNews) {
        await updateNews(editingNews, newsForm)
        setEditingNewsId(null)
        resetNewsForm()
      } else {
        await createNews(newsForm)
      }
    } finally {
      setSubmitting('')
    }
  }

  const startMaterialEdit = (material: MaterialItem) => {
    setEditingMaterialId(material.id)
    setMaterialForm({
      title: material.title,
      type: material.type,
      desc: material.desc,
      published: material.published,
    })
  }

  const startNewsEdit = (newsItem: NewsItem) => {
    setEditingNewsId(newsItem.id)
    setNewsForm({
      title: newsItem.title,
      meta: newsItem.meta,
      category: newsItem.category ?? '정책 트렌드',
      excerpt: newsItem.excerpt ?? newsItem.meta,
      body: newsItem.body ?? newsItem.title,
      pinned: newsItem.pinned ?? false,
      published: newsItem.published,
    })
  }

  const cancelMaterialEdit = () => {
    setEditingMaterialId(null)
    resetMaterialForm()
  }

  const cancelNewsEdit = () => {
    setEditingNewsId(null)
    resetNewsForm()
  }

  const resetMaterialForm = () => {
    setMaterialForm({
      title: '고객 미팅용 ZEB 체크리스트',
      type: '고객 설명용',
      desc: '아무것도 모르는 영업 파트너도 고객에게 설명할 수 있는 체크리스트',
      published: true,
    })
  }

  const resetNewsForm = () => {
    setNewsForm({
      title: 'ZEB 검토 접수 전 필수자료 안내',
      meta: '공지',
      category: '공지',
      excerpt: '주소, 용도, 연면적, 층수, 에너지 자료를 먼저 확인합니다.',
      body: '파트너는 고객 상담 전 기본정보와 도면/고지서 보유 여부를 게시판에 남겨주세요.',
      pinned: true,
      published: true,
    })
  }

  return (
    <>
      <AdminHeader title="자료/공지" desc="고객 설명용, 파트너 필요용, 공지, 정책 트렌드, 제도 사례를 관리합니다." />
      <section className="admin-two-col">
        <div className="admin-panel">
          <PanelHead title={editingMaterial ? '자료 수정' : '자료 등록'} desc="앱 안에서 보기 전용 자료를 발행합니다." />
          <div className="content-form">
            <label>자료 제목<input value={materialForm.title} onChange={(event) => setMaterialForm((current) => ({ ...current, title: event.target.value }))} /></label>
            <label>구분<select value={materialForm.type} onChange={(event) => setMaterialForm((current) => ({ ...current, type: event.target.value as MaterialItem['type'] }))}><option>고객 설명용</option><option>파트너 필요용</option><option>공지</option><option>정책 트렌드</option><option>제도 사례</option></select></label>
            <label>설명<input value={materialForm.desc} onChange={(event) => setMaterialForm((current) => ({ ...current, desc: event.target.value }))} /></label>
            <label className="inline-check"><input type="checkbox" checked={materialForm.published} onChange={(event) => setMaterialForm((current) => ({ ...current, published: event.target.checked }))} />바로 발행</label>
            <div className="content-form-actions">
              <button type="button" onClick={submitMaterial} disabled={submitting === 'material'}>{submitting === 'material' ? '저장 중' : editingMaterial ? '자료 수정' : '자료 등록'}</button>
              {editingMaterial && <button type="button" className="ghost" onClick={cancelMaterialEdit}>취소</button>}
            </div>
          </div>
        </div>
        <div className="admin-panel">
          <PanelHead title={editingNews ? '공지/정책 수정' : '공지/정책 등록'} desc="홈과 자료실의 공지·정책 트렌드·제도 사례 영역에 노출합니다." />
          <div className="content-form">
            <label>제목<input value={newsForm.title} onChange={(event) => setNewsForm((current) => ({ ...current, title: event.target.value }))} /></label>
            <label>카테고리<select value={newsForm.category ?? '정책 트렌드'} onChange={(event) => setNewsForm((current) => ({ ...current, category: event.target.value as NewsItem['category'], meta: event.target.value }))}><option>공지</option><option>정책 트렌드</option><option>제도 사례</option><option>자료</option><option>사례</option><option>가이드</option></select></label>
            <label>요약<input value={newsForm.excerpt ?? ''} onChange={(event) => setNewsForm((current) => ({ ...current, excerpt: event.target.value }))} /></label>
            <label>본문<textarea value={newsForm.body ?? ''} onChange={(event) => setNewsForm((current) => ({ ...current, body: event.target.value }))} /></label>
            <label>메타<input value={newsForm.meta} onChange={(event) => setNewsForm((current) => ({ ...current, meta: event.target.value }))} /></label>
            <label className="inline-check"><input type="checkbox" checked={newsForm.pinned ?? false} onChange={(event) => setNewsForm((current) => ({ ...current, pinned: event.target.checked }))} />상단 고정</label>
            <label className="inline-check"><input type="checkbox" checked={newsForm.published} onChange={(event) => setNewsForm((current) => ({ ...current, published: event.target.checked }))} />바로 발행</label>
            <div className="content-form-actions">
              <button type="button" onClick={submitNews} disabled={submitting === 'news'}>{submitting === 'news' ? '저장 중' : editingNews ? '공지/정책 수정' : '공지/정책 등록'}</button>
              {editingNews && <button type="button" className="ghost" onClick={cancelNewsEdit}>취소</button>}
            </div>
          </div>
        </div>
      </section>
      <section className="admin-two-col">
        <div className="admin-panel">
          <PanelHead title="자료 목록" desc="비공개 자료는 파트너 앱에 표시되지 않습니다." />
          <div className="content-list">
            {materialList.map((material) => (
              <article key={material.id}>
                <div><span>{material.type}</span><strong>{material.title}</strong><p>{material.desc}</p></div>
                <div className="content-list-actions">
                  <button type="button" onClick={() => startMaterialEdit(material)}>수정</button>
                  <button type="button" onClick={() => { void toggleMaterialPublished(material) }}>{material.published ? '발행중' : '비공개'}</button>
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className="admin-panel">
          <PanelHead title="공지/정책 목록" desc="발행중 콘텐츠만 홈과 자료실에 노출됩니다." />
          <div className="content-list">
            {newsList.map((newsItem) => (
              <article key={newsItem.id}>
                <div><span>{newsItem.pinned ? '고정' : newsItem.category ?? newsItem.meta}</span><strong>{newsItem.title}</strong><p>{newsItem.excerpt ?? newsItem.meta}</p></div>
                <div className="content-list-actions">
                  <button type="button" onClick={() => startNewsEdit(newsItem)}>수정</button>
                  <button type="button" onClick={() => { void toggleNewsPublished(newsItem) }}>{newsItem.published ? '발행중' : '비공개'}</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
