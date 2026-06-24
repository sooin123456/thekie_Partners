import { describe, expect, it } from 'vitest'
import { prependUniqueById, replaceById } from './appCollectionUpdates'

describe('app collection updates', () => {
  it('prepends a new item and removes an existing item with the same id', () => {
    const result = prependUniqueById([
      { id: 1, title: 'old' },
      { id: 2, title: 'keep' },
    ], { id: 1, title: 'new' })

    expect(result).toEqual([
      { id: 1, title: 'new' },
      { id: 2, title: 'keep' },
    ])
  })

  it('replaces an existing item by id without changing the rest of the order', () => {
    const result = replaceById([
      { id: 1, title: 'keep' },
      { id: 2, title: 'old' },
    ], { id: 2, title: 'new' })

    expect(result).toEqual([
      { id: 1, title: 'keep' },
      { id: 2, title: 'new' },
    ])
  })
})
