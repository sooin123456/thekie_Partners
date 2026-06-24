import type { ProductionRuntime, RuntimeSession } from './productionTypes'

export type ApiBody = Record<string, unknown>

export async function readBody(request: Request): Promise<ApiBody> {
  if (!request.headers.get('content-type')?.includes('application/json')) return {}
  return request.json() as Promise<ApiBody>
}

export function requireSession(runtime: ProductionRuntime, request: Request): RuntimeSession {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')

  if (!token) {
    throw new Error('로그인이 필요합니다.')
  }

  const session = runtime.sessions.find((item) => item.id === token)
  if (!session) {
    throw new Error('유효하지 않은 세션입니다.')
  }

  if (session.role === 'admin') {
    const admin = runtime.admins.find((item) => item.id === session.accountId && item.status === 'active')
    if (!admin) throw new Error('유효하지 않은 세션입니다.')
    return session
  }

  const partner = runtime.partners.find((item) => item.id === session.partnerId && item.status === 'approved')
  if (!partner) throw new Error('유효하지 않은 세션입니다.')
  return session
}

export function sessionResponse(runtime: ProductionRuntime, session: RuntimeSession) {
  if (session.role === 'admin') {
    return {
      token: session.id,
      role: session.role,
      adminName: runtime.admins.find((admin) => admin.id === session.accountId)?.name,
    }
  }

  const partner = runtime.partners.find((item) => item.id === session.partnerId)
  return {
    token: session.id,
    role: session.role,
    partnerName: partner?.partnerName,
    partnerType: partner?.partnerType,
  }
}

export function assertPartnerApi(session: RuntimeSession): asserts session is RuntimeSession & { role: 'partner'; partnerId: number } {
  if (session.role !== 'partner' || !session.partnerId) {
    throw new Error('파트너 세션이 필요합니다.')
  }
}

export function assertAdminApi(session: RuntimeSession): asserts session is RuntimeSession & { role: 'admin' } {
  if (session.role !== 'admin') {
    throw new Error('관리자 세션이 필요합니다.')
  }
}

export function findPartnerName(runtime: ProductionRuntime, partnerId: number) {
  const partner = runtime.partners.find((item) => item.id === partnerId)
  if (!partner) throw new Error('파트너 정보를 찾을 수 없습니다.')
  return partner.partnerName
}

export function errorStatus(message: string) {
  if (message.includes('관리자 세션') || message.includes('파트너 세션')) return 403
  if (message.includes('로그인') || message.includes('세션')) return 401
  if (message.includes('본인') || message.includes('배정된') || message.includes('관리자')) return 403
  return 400
}

export function decodeBase64(value: string) {
  if (!value) throw new Error('파일 본문이 필요합니다.')
  const binary = globalThis.atob(value)
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

export function binary(content: Uint8Array, fileName: string, contentType: string) {
  const body = content.buffer.slice(content.byteOffset, content.byteOffset + content.byteLength) as ArrayBuffer
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': contentType,
      'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    },
  })
}

export function contentTypeForExtension(extension: string) {
  if (extension === 'pdf') return 'application/pdf'
  if (extension === 'png') return 'image/png'
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg'
  if (extension === 'xlsx' || extension === 'xls') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  if (extension === 'docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  return 'application/octet-stream'
}
