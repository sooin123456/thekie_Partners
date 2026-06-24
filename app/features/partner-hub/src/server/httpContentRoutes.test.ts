import { describe, expect, it } from 'vitest'
import { createProductionRuntime, loginAdmin } from './productionWorkflow'
import { handleContentRoute } from './httpContentRoutes'

function request(method: string, path: string, body?: unknown, token?: string) {
  return new Request(`https://partner.thekie.test${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
}

async function readJson(response: Response) {
  return response.json() as Promise<Record<string, unknown>>
}

describe('HTTP content routes', () => {
  it('returns only published partner-visible materials and notices', async () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin').session!

    await handleContentRoute(runtime, request('POST', '/api/admin/materials', {
      title: '파트너 제안서 템플릿',
      type: '파트너 필요용',
      desc: '영업 파트너용',
      published: true,
    }, admin.id))
    await handleContentRoute(runtime, request('POST', '/api/admin/materials', {
      title: '비공개 내부 기준표',
      type: '정책 트렌드',
      desc: '관리자 전용',
      published: false,
    }, admin.id))
    await handleContentRoute(runtime, request('POST', '/api/admin/news', {
      title: 'ZEB 제도 사례 업데이트',
      meta: '제도 사례',
      category: '제도 사례',
      published: true,
    }, admin.id))

    const materialsResponse = await handleContentRoute(runtime, request('GET', '/api/materials'))
    const newsResponse = await handleContentRoute(runtime, request('GET', '/api/news'))
    const materials = await materialsResponse!.json() as Array<Record<string, unknown>>
    const news = await newsResponse!.json() as Array<Record<string, unknown>>

    expect(materials.map((item) => item.title)).toEqual(['파트너 제안서 템플릿'])
    expect(news[0]).toMatchObject({
      title: 'ZEB 제도 사례 업데이트',
      category: '제도 사례',
    })
  })

  it('updates publish state and board detail fields for admin content', async () => {
    const runtime = createProductionRuntime()
    const admin = loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin').session!

    const createdMaterialResponse = await handleContentRoute(runtime, request('POST', '/api/admin/materials', {
      title: '고객 미팅 체크리스트',
      type: '고객 설명용',
      desc: '초안',
      published: false,
    }, admin.id))
    const createdNewsResponse = await handleContentRoute(runtime, request('POST', '/api/admin/news', {
      title: '공지 초안',
      meta: '공지',
      category: '공지',
      excerpt: '초안',
      body: '본문',
      published: false,
    }, admin.id))
    const createdMaterial = await readJson(createdMaterialResponse!)
    const createdNews = await readJson(createdNewsResponse!)

    const updatedMaterialResponse = await handleContentRoute(runtime, request('PATCH', `/api/admin/materials/${createdMaterial.id}`, {
      desc: '확정본',
      published: true,
    }, admin.id))
    const updatedNewsResponse = await handleContentRoute(runtime, request('PATCH', `/api/admin/news/${createdNews.id}`, {
      title: '공지 확정',
      excerpt: '주소/용도/연면적 확인',
      pinned: true,
      published: true,
    }, admin.id))
    const toggledNewsResponse = await handleContentRoute(runtime, request('PATCH', `/api/admin/news/${createdNews.id}/publish`, {
      published: false,
    }, admin.id))

    expect(updatedMaterialResponse?.status).toBe(200)
    expect(await readJson(updatedMaterialResponse!)).toMatchObject({
      desc: '확정본',
      published: true,
    })
    expect(await readJson(updatedNewsResponse!)).toMatchObject({
      title: '공지 확정',
      pinned: true,
      published: true,
    })
    expect(await readJson(toggledNewsResponse!)).toMatchObject({
      published: false,
    })
  })

  it('returns null outside the content route group', async () => {
    const runtime = createProductionRuntime()

    expect(await handleContentRoute(runtime, request('GET', '/api/memos'))).toBeNull()
  })
})
