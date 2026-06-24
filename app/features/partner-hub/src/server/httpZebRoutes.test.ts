import { describe, expect, it } from 'vitest'
import { createProductionRuntime, loginAdmin, loginApprovedPartner } from './productionWorkflow'
import { handleZebRoute } from './httpZebRoutes'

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

function tokens(runtime: ReturnType<typeof createProductionRuntime>) {
  return {
    partner: loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').session!.id,
    admin: loginAdmin(runtime, 'admin@thekie.co.kr', 'thekie-admin').session!.id,
  }
}

async function createPartnerZebCase(runtime: ReturnType<typeof createProductionRuntime>, partnerToken: string) {
  const response = await handleZebRoute(runtime, request('POST', '/api/zeb-cases', {
    address: '서울시 강서구 공항대로',
    buildingUse: '공공업무시설',
    areaM2: 7800,
    floors: '지상 6층 / 지하 1층',
    buildingType: '기축 리모델링',
    primaryDemandKwhM2Year: 86,
    primaryProductionKwhM2Year: 42,
    hasEnergyManagementSystem: true,
  }, partnerToken))
  return readJson(response!)
}

describe('HTTP ZEB/file routes', () => {
  it('creates partner-safe ZEB review results and admin-only private case details', async () => {
    const runtime = createProductionRuntime()
    const { partner, admin } = tokens(runtime)

    const zeb = await createPartnerZebCase(runtime, partner)
    const file = await handleZebRoute(runtime, request('POST', '/api/files/register', {
      fileName: '건축개요.pdf',
      byteSize: 1250000,
      linkedType: 'zeb_case',
      linkedId: zeb.id,
    }, partner))
    const adminCases = await handleZebRoute(runtime, request('GET', '/api/admin/zeb-cases', undefined, admin))

    expect(zeb).toMatchObject({
      expectedGrade: '예상 ZEB 4등급',
      status: '검토 가능',
    })
    expect(JSON.stringify(zeb)).not.toContain('privateFormula')
    expect(file?.status).toBe(201)
    const cases = await adminCases!.json() as Array<Record<string, unknown>>
    expect(cases[0].privateFormula).toContain('42 / 86 × 100 = 48.8%')
    expect(JSON.stringify(cases[0])).toContain('건축개요.pdf')
  })

  it('uploads, scans, downloads, and deletes review files through private storage', async () => {
    const runtime = createProductionRuntime()
    const { partner, admin } = tokens(runtime)
    const writes: Array<{ storageKey: string; bytes: Uint8Array }> = []
    const deletedKeys: string[] = []
    const fileBucket = {
      put: async ({ fileName, content }: { fileName: string; content: Uint8Array }) => {
        writes.push({ storageKey: `review-files/${fileName}`, bytes: content })
        return { storageKey: `review-files/${fileName}`, sha256: 'a'.repeat(64) }
      },
      get: async () => new Uint8Array([65, 66, 67]),
      delete: async (storageKey: string) => {
        deletedKeys.push(storageKey)
      },
    }
    const zeb = await createPartnerZebCase(runtime, partner)

    const upload = await handleZebRoute(runtime, request('POST', '/api/files/upload', {
      fileName: '건축개요.pdf',
      byteSize: 3,
      linkedType: 'zeb_case',
      linkedId: zeb.id,
      contentBase64: globalThis.btoa('ABC'),
    }, partner), { fileBucket })
    const uploaded = await readJson(upload!)
    const blockedDownload = handleZebRoute(runtime, request('GET', `/api/admin/files/${uploaded.id}/download`, undefined, admin), { fileBucket })
    const scan = await handleZebRoute(runtime, request('PATCH', `/api/admin/files/${uploaded.id}/scan`, {
      scanStatus: 'clean',
      reason: 'scan-clear',
    }, admin), { fileBucket })
    const cleanDownload = await handleZebRoute(runtime, request('GET', `/api/admin/files/${uploaded.id}/download`, undefined, admin), { fileBucket })
    const deleteResponse = await handleZebRoute(runtime, request('DELETE', `/api/admin/files/${uploaded.id}`, undefined, admin), { fileBucket })

    await expect(blockedDownload).rejects.toThrow('보안 검사를 통과한 파일만 다운로드할 수 있습니다.')
    expect(upload?.status).toBe(201)
    expect(writes[0].bytes.byteLength).toBe(3)
    expect(await readJson(scan!)).toMatchObject({ scanStatus: 'clean' })
    expect(cleanDownload?.status).toBe(200)
    expect(cleanDownload?.headers.get('content-disposition')).toContain(encodeURIComponent('건축개요.pdf'))
    expect(await cleanDownload!.text()).toBe('ABC')
    expect(deleteResponse?.status).toBe(204)
    expect(deletedKeys).toEqual(['review-files/건축개요.pdf'])
    expect(runtime.files).toHaveLength(0)
  })

  it('returns null outside the ZEB/file route group', async () => {
    const runtime = createProductionRuntime()

    expect(await handleZebRoute(runtime, request('GET', '/api/news'))).toBeNull()
  })
})
