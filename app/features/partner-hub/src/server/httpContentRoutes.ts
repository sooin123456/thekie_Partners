import {
  parseContentCategoryInput,
  parseMaterialTypeInput,
} from './httpApiParsers'
import { json, readBody, requireSession } from './httpApiSupport'
import {
  createMaterialForAdmin,
  createNewsForAdmin,
  listPublishedMaterials,
  listPublishedNews,
  setMaterialPublished,
  setNewsPublished,
  updateMaterialForAdmin,
  updateNewsForAdmin,
  type ProductionRuntime,
} from './productionWorkflow'

export async function handleContentRoute(runtime: ProductionRuntime, request: Request): Promise<Response | null> {
  const url = new URL(request.url)
  const path = url.pathname

  if (request.method === 'GET' && path === '/api/materials') {
    return json(listPublishedMaterials(runtime))
  }

  if (request.method === 'GET' && path === '/api/news') {
    return json(listPublishedNews(runtime))
  }

  if (request.method === 'POST' && path === '/api/admin/materials') {
    const session = requireSession(runtime, request)
    const body = await readBody(request)
    const material = createMaterialForAdmin(runtime, session, {
      title: String(body.title ?? ''),
      type: parseMaterialTypeInput(body.type) ?? '고객 설명용',
      desc: String(body.desc ?? ''),
      published: body.published === true,
    })
    return json(material, 201)
  }

  if (request.method === 'POST' && path === '/api/admin/news') {
    const session = requireSession(runtime, request)
    const body = await readBody(request)
    const news = createNewsForAdmin(runtime, session, {
      title: String(body.title ?? ''),
      meta: String(body.meta ?? ''),
      category: parseContentCategoryInput(body.category),
      excerpt: typeof body.excerpt === 'string' ? body.excerpt : undefined,
      body: typeof body.body === 'string' ? body.body : undefined,
      pinned: typeof body.pinned === 'boolean' ? body.pinned : undefined,
      published: body.published === true,
    })
    return json(news, 201)
  }

  const materialPublishMatch = path.match(/^\/api\/admin\/materials\/(\d+)\/publish$/)
  if (request.method === 'PATCH' && materialPublishMatch) {
    const session = requireSession(runtime, request)
    const body = await readBody(request)
    return json(setMaterialPublished(runtime, session, Number(materialPublishMatch[1]), body.published === true))
  }

  const materialUpdateMatch = path.match(/^\/api\/admin\/materials\/(\d+)$/)
  if (request.method === 'PATCH' && materialUpdateMatch) {
    const session = requireSession(runtime, request)
    const body = await readBody(request)
    return json(updateMaterialForAdmin(runtime, session, Number(materialUpdateMatch[1]), {
      title: typeof body.title === 'string' ? body.title : undefined,
      type: parseMaterialTypeInput(body.type),
      desc: typeof body.desc === 'string' ? body.desc : undefined,
      published: typeof body.published === 'boolean' ? body.published : undefined,
    }))
  }

  const newsPublishMatch = path.match(/^\/api\/admin\/news\/(\d+)\/publish$/)
  if (request.method === 'PATCH' && newsPublishMatch) {
    const session = requireSession(runtime, request)
    const body = await readBody(request)
    return json(setNewsPublished(runtime, session, Number(newsPublishMatch[1]), body.published === true))
  }

  const newsUpdateMatch = path.match(/^\/api\/admin\/news\/(\d+)$/)
  if (request.method === 'PATCH' && newsUpdateMatch) {
    const session = requireSession(runtime, request)
    const body = await readBody(request)
    return json(updateNewsForAdmin(runtime, session, Number(newsUpdateMatch[1]), {
      title: typeof body.title === 'string' ? body.title : undefined,
      meta: typeof body.meta === 'string' ? body.meta : undefined,
      category: parseContentCategoryInput(body.category),
      excerpt: typeof body.excerpt === 'string' ? body.excerpt : undefined,
      body: typeof body.body === 'string' ? body.body : undefined,
      pinned: typeof body.pinned === 'boolean' ? body.pinned : undefined,
      published: typeof body.published === 'boolean' ? body.published : undefined,
    }))
  }

  return null
}
