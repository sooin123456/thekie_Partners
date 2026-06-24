import type { FileBucket } from './fileBucket'
import { numberOrUndefined } from './httpApiParsers'
import {
  binary,
  contentTypeForExtension,
  decodeBase64,
  json,
  readBody,
  requireSession,
} from './httpApiSupport'
import {
  createZebCaseForSession,
  deleteReviewFileForAdmin,
  getCleanReviewFileForAdmin,
  listAdminZebCases,
  registerFileForReview,
  setFileScanStatus,
  toPartnerZebResult,
  type ProductionRuntime,
} from './productionWorkflow'

type ZebRouteOptions = {
  fileBucket?: FileBucket
}

export async function handleZebRoute(runtime: ProductionRuntime, request: Request, options: ZebRouteOptions = {}): Promise<Response | null> {
  const url = new URL(request.url)
  const path = url.pathname

  if (request.method === 'POST' && path === '/api/files/register') {
    const session = requireSession(runtime, request)
    const body = await readBody(request)
    const file = registerFileForReview(runtime, session, {
      fileName: String(body.fileName ?? ''),
      byteSize: Number(body.byteSize ?? 0),
      linkedType: body.linkedType === 'memo' ? 'memo' : 'zeb_case',
      linkedId: Number(body.linkedId ?? 0),
    })
    return json(file, 201)
  }

  if (request.method === 'POST' && path === '/api/files/upload') {
    const session = requireSession(runtime, request)
    const body = await readBody(request)
    if (!options.fileBucket) throw new Error('파일 저장소가 설정되지 않았습니다.')
    const content = decodeBase64(String(body.contentBase64 ?? ''))
    const stored = await options.fileBucket.put({
      fileName: String(body.fileName ?? ''),
      content,
    })
    const file = registerFileForReview(runtime, session, {
      fileName: String(body.fileName ?? ''),
      byteSize: Number(body.byteSize ?? content.byteLength),
      linkedType: body.linkedType === 'memo' ? 'memo' : 'zeb_case',
      linkedId: Number(body.linkedId ?? 0),
      storageKey: stored.storageKey,
      sha256: stored.sha256,
    })
    return json(file, 201)
  }

  if (request.method === 'POST' && path === '/api/zeb-cases') {
    const session = requireSession(runtime, request)
    const body = await readBody(request)
    const zebCase = createZebCaseForSession(runtime, session, {
      address: String(body.address ?? ''),
      buildingUse: String(body.buildingUse ?? ''),
      areaM2: Number(body.areaM2 ?? 0),
      floors: String(body.floors ?? ''),
      buildingType: String(body.buildingType ?? ''),
      primaryDemandKwhM2Year: numberOrUndefined(body.primaryDemandKwhM2Year),
      primaryProductionKwhM2Year: numberOrUndefined(body.primaryProductionKwhM2Year),
      hasEnergyManagementSystem: body.hasEnergyManagementSystem === true,
    })
    return json(toPartnerZebResult(zebCase), 201)
  }

  const scanMatch = path.match(/^\/api\/admin\/files\/(\d+)\/scan$/)
  if (request.method === 'PATCH' && scanMatch) {
    const session = requireSession(runtime, request)
    const body = await readBody(request)
    return json(setFileScanStatus(
      runtime,
      session,
      Number(scanMatch[1]),
      body.scanStatus === 'blocked' ? 'blocked' : body.scanStatus === 'clean' ? 'clean' : 'queued',
      String(body.reason ?? ''),
    ))
  }

  const downloadMatch = path.match(/^\/api\/admin\/files\/(\d+)\/download$/)
  if (request.method === 'GET' && downloadMatch) {
    const session = requireSession(runtime, request)
    if (!options.fileBucket?.get) throw new Error('파일 저장소가 설정되지 않았습니다.')
    const file = getCleanReviewFileForAdmin(runtime, session, Number(downloadMatch[1]))
    const content = await options.fileBucket.get(file.storageKey)
    return binary(content, file.fileName, contentTypeForExtension(file.extension))
  }

  const deleteFileMatch = path.match(/^\/api\/admin\/files\/(\d+)$/)
  if (request.method === 'DELETE' && deleteFileMatch) {
    const session = requireSession(runtime, request)
    const file = deleteReviewFileForAdmin(runtime, session, Number(deleteFileMatch[1]))
    await options.fileBucket?.delete?.(file.storageKey)
    return new Response(null, { status: 204 })
  }

  if (request.method === 'GET' && path === '/api/admin/zeb-cases') {
    const session = requireSession(runtime, request)
    return json(listAdminZebCases(runtime, session))
  }

  return null
}
