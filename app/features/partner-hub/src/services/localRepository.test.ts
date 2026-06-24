import { describe, expect, it } from 'vitest'
import { alerts, memos } from '../data/mockData'
import { loadState, saveState } from './localRepository'

function createStorage(): Storage {
  const store = new Map<string, string>()

  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => store.delete(key),
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

describe('local repository', () => {
  it('returns seed data before anything is saved', () => {
    const storage = createStorage()

    const state = loadState(storage, { memos, alerts })

    expect(state.memos).toHaveLength(memos.length)
    expect(state.alerts).toHaveLength(alerts.length)
  })

  it('saves and loads partner workflow state', () => {
    const storage = createStorage()
    const nextState = {
      memos: [memos[0]],
      alerts: [alerts[0]],
    }

    saveState(storage, nextState)

    expect(loadState(storage, { memos, alerts })).toEqual(nextState)
  })

  it('falls back to seed data if stored JSON is broken', () => {
    const storage = createStorage()
    storage.setItem('thekie-partner-state', '{broken')

    const state = loadState(storage, { memos, alerts })

    expect(state.memos).toHaveLength(memos.length)
  })
})
