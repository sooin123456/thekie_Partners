import type { LoginResponse } from './apiClient'

const sessionKey = 'thekie-auth-session'

export type StoredSession = Pick<LoginResponse, 'token' | 'role' | 'partnerName' | 'partnerType' | 'adminName'>

export function loadSession(storage: Storage | undefined): StoredSession | null {
  if (!storage) return null

  try {
    const rawSession = storage.getItem(sessionKey)
    if (!rawSession) return null
    const session = JSON.parse(rawSession) as StoredSession
    if (!session.token || !session.role) return null
    return session
  } catch {
    return null
  }
}

export function saveSession(storage: Storage | undefined, session: StoredSession) {
  if (!storage) return
  storage.setItem(sessionKey, JSON.stringify(session))
}

export function clearSession(storage: Storage | undefined) {
  if (!storage) return
  storage.removeItem(sessionKey)
}
