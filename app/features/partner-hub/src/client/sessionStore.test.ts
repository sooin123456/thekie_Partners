import { describe, expect, it } from 'vitest'
import { clearSession, loadSession, saveSession } from './sessionStore'

function createStorage(): Storage {
  const store = new Map<string, string>()

  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key)
    },
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

describe('session store', () => {
  it('persists and loads approved partner session data', () => {
    const storage = createStorage()

    saveSession(storage, {
      token: 'partner-session-1',
      role: 'partner',
      partnerName: '그린컨설팅',
      partnerType: '영업 파트너',
    })

    expect(loadSession(storage)?.token).toBe('partner-session-1')
    expect(loadSession(storage)?.partnerName).toBe('그린컨설팅')
  })

  it('persists and loads admin session data', () => {
    const storage = createStorage()

    saveSession(storage, {
      token: 'admin-session-1',
      role: 'admin',
      adminName: 'THEKIE 운영팀',
    })

    expect(loadSession(storage)?.role).toBe('admin')
    expect(loadSession(storage)?.adminName).toBe('THEKIE 운영팀')
  })

  it('returns null for missing or invalid stored session', () => {
    const storage = createStorage()
    storage.setItem('thekie-auth-session', '{"token":""}')

    expect(loadSession(storage)).toBeNull()
  })

  it('clears the saved session', () => {
    const storage = createStorage()
    saveSession(storage, {
      token: 'partner-session-1',
      role: 'partner',
      partnerName: '그린컨설팅',
    })

    clearSession(storage)

    expect(loadSession(storage)).toBeNull()
  })
})
