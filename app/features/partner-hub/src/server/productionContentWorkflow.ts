import type { MaterialItem, NewsItem } from '../types/domain'
import { assertAdmin } from './productionAccess'
import type { ProductionRuntime, RuntimeSession } from './productionTypes'
import { nextId, parseContentCategory } from './productionWorkflowUtils'

type MaterialInput = Omit<MaterialItem, 'id'>
type NewsInput = Omit<NewsItem, 'id'>

export function createMaterialForAdmin(runtime: ProductionRuntime, session: RuntimeSession, input: MaterialInput): MaterialItem {
  assertAdmin(session)
  const material: MaterialItem = {
    id: nextId(runtime.materials),
    title: input.title.trim(),
    type: input.type,
    desc: input.desc.trim(),
    published: input.published,
  }

  runtime.materials.push(material)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'material.created',
    targetType: 'material',
    targetId: material.id,
    metadata: { published: material.published },
  })

  return material
}

export function createNewsForAdmin(runtime: ProductionRuntime, session: RuntimeSession, input: NewsInput): NewsItem {
  assertAdmin(session)
  const news: NewsItem = {
    id: nextId(runtime.news),
    title: input.title.trim(),
    meta: input.meta.trim(),
    category: parseContentCategory(input.category, input.meta),
    excerpt: input.excerpt?.trim() || input.meta.trim(),
    body: input.body?.trim() || input.title.trim(),
    pinned: input.pinned ?? false,
    updatedAt: '방금',
    published: input.published,
  }

  runtime.news.push(news)
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'news.created',
    targetType: 'news',
    targetId: news.id,
    metadata: { category: news.category ?? '정책 트렌드', pinned: news.pinned ?? false, published: news.published },
  })

  return news
}

export function setMaterialPublished(runtime: ProductionRuntime, session: RuntimeSession, materialId: number, published: boolean): MaterialItem {
  assertAdmin(session)
  const material = runtime.materials.find((item) => item.id === materialId)
  if (!material) throw new Error('자료를 찾을 수 없습니다.')
  const updated = { ...material, published }
  runtime.materials = runtime.materials.map((item) => (item.id === materialId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'material.publish_changed',
    targetType: 'material',
    targetId: materialId,
    metadata: { published },
  })
  return updated
}

export function updateMaterialForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  materialId: number,
  input: Partial<Omit<MaterialItem, 'id'>>,
): MaterialItem {
  assertAdmin(session)
  const material = runtime.materials.find((item) => item.id === materialId)
  if (!material) throw new Error('자료를 찾을 수 없습니다.')

  const updated: MaterialItem = {
    ...material,
    title: input.title?.trim() || material.title,
    type: input.type ?? material.type,
    desc: input.desc?.trim() || material.desc,
    published: input.published ?? material.published,
  }

  runtime.materials = runtime.materials.map((item) => (item.id === materialId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'material.updated',
    targetType: 'material',
    targetId: materialId,
    metadata: { published: updated.published, type: updated.type },
  })

  return updated
}

export function setNewsPublished(runtime: ProductionRuntime, session: RuntimeSession, newsId: number, published: boolean): NewsItem {
  assertAdmin(session)
  const news = runtime.news.find((item) => item.id === newsId)
  if (!news) throw new Error('공지/정책 콘텐츠를 찾을 수 없습니다.')
  const updated = { ...news, published }
  runtime.news = runtime.news.map((item) => (item.id === newsId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'news.publish_changed',
    targetType: 'news',
    targetId: newsId,
    metadata: { published },
  })
  return updated
}

export function updateNewsForAdmin(
  runtime: ProductionRuntime,
  session: RuntimeSession,
  newsId: number,
  input: Partial<Omit<NewsItem, 'id'>>,
): NewsItem {
  assertAdmin(session)
  const news = runtime.news.find((item) => item.id === newsId)
  if (!news) throw new Error('공지/정책 콘텐츠를 찾을 수 없습니다.')

  const updated: NewsItem = {
    ...news,
    title: input.title?.trim() || news.title,
    meta: input.meta?.trim() || news.meta,
    category: parseContentCategory(input.category, news.category ?? news.meta),
    excerpt: input.excerpt?.trim() || news.excerpt,
    body: input.body?.trim() || news.body,
    pinned: input.pinned ?? news.pinned,
    updatedAt: '방금',
    published: input.published ?? news.published,
  }

  runtime.news = runtime.news.map((item) => (item.id === newsId ? updated : item))
  runtime.auditLogs.push({
    actorId: session.accountId,
    action: 'news.updated',
    targetType: 'news',
    targetId: newsId,
    metadata: { category: updated.category ?? '정책 트렌드', pinned: updated.pinned ?? false, published: updated.published },
  })

  return updated
}

export function listPublishedMaterials(runtime: ProductionRuntime): MaterialItem[] {
  return runtime.materials.filter((item) => item.published)
}

export function listPublishedNews(runtime: ProductionRuntime): NewsItem[] {
  return runtime.news
    .filter((item) => item.published)
    .sort((left, right) => Number(right.pinned ?? false) - Number(left.pinned ?? false) || right.id - left.id)
}
