import { describe, expect, it } from 'vitest'
import type { ProductionRuntime } from './productionWorkflow'
import { createProductionRuntime } from './productionWorkflow'
import { handlePersistentApiRequest, type RuntimeStore } from './persistentApi'

function jsonRequest(path: string, body?: unknown, token?: string) {
  return new Request(`https://partner.thekie.test${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
}

function cloneRuntime(runtime: ProductionRuntime) {
  return structuredClone(runtime)
}

describe('persistent API wrapper', () => {
  it('saves successful state-changing requests and reloads them for later reads', async () => {
    let savedRuntime: ProductionRuntime | undefined
    const store: RuntimeStore = {
      load: () => savedRuntime ? cloneRuntime(savedRuntime) : undefined,
      save: (runtime) => {
        savedRuntime = cloneRuntime(runtime)
      },
    }

    const createRuntime = () => createProductionRuntime()
    const adminLogin = await handlePersistentApiRequest(store, createRuntime, jsonRequest('/api/admin/auth/login', {
      email: 'admin@thekie.co.kr',
      password: 'thekie-admin',
    }))
    const adminToken = String(((await adminLogin.json()) as Record<string, unknown>).token)

    const createMaterial = await handlePersistentApiRequest(store, createRuntime, jsonRequest('/api/admin/materials', {
      title: '현장 상담용 EMS 자료',
      type: '고객 설명용',
      desc: '전기요금 절감 상담에서 바로 보여줄 자료',
      published: true,
    }, adminToken))

    const materials = await handlePersistentApiRequest(store, createRuntime, jsonRequest('/api/materials'))
    const body = await materials.json() as Array<Record<string, unknown>>

    expect(createMaterial.status).toBe(201)
    expect(body[0].title).toBe('현장 상담용 EMS 자료')
    expect(savedRuntime?.materials[0].title).toBe('현장 상담용 EMS 자료')
  })

  it('does not save failed writes', async () => {
    let saveCount = 0
    const store: RuntimeStore = {
      load: () => createProductionRuntime(),
      save: () => {
        saveCount += 1
      },
    }

    const response = await handlePersistentApiRequest(store, createProductionRuntime, jsonRequest('/api/admin/materials', {
      title: '권한 없는 등록',
      type: '고객 설명용',
      desc: '저장되면 안 됨',
      published: true,
    }))

    expect(response.status).toBe(401)
    expect(saveCount).toBe(0)
  })

  it('persists audit logs created by failed authentication attempts', async () => {
    let savedRuntime: ProductionRuntime | undefined
    const store: RuntimeStore = {
      load: () => savedRuntime ? cloneRuntime(savedRuntime) : undefined,
      save: (runtime) => {
        savedRuntime = cloneRuntime(runtime)
      },
    }

    const response = await handlePersistentApiRequest(store, createProductionRuntime, jsonRequest('/api/auth/login', {
      email: 'partner@greenc.co.kr',
      password: 'wrong-password',
    }))

    expect(response.status).toBe(401)
    expect(savedRuntime?.auditLogs.at(-1)).toMatchObject({
      action: 'session.denied',
      targetType: 'session',
      metadata: { reason: 'not_approved' },
    })
  })
})
