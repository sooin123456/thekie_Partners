import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ProductionRuntime } from './productionTypes'
import { appendEmailOutboxItem } from './productionEmailOutboxWriter'

describe('production email outbox writer', () => {
  it('appends pending email outbox items with runtime ids and default delivery state', () => {
    const runtime = {
      emailOutbox: [{ id: 4 }],
    } as ProductionRuntime

    const item = appendEmailOutboxItem(runtime, {
      to: 'admin@thekie.co.kr',
      template: 'board.support_requested',
      subject: '[THEKIE] 지원 요청',
      payload: {
        opportunityId: 31,
        title: '견적 방향 지원 요청',
      },
    })

    expect(item).toEqual({
      id: 5,
      to: 'admin@thekie.co.kr',
      template: 'board.support_requested',
      subject: '[THEKIE] 지원 요청',
      payload: {
        opportunityId: 31,
        title: '견적 방향 지원 요청',
      },
      sendStatus: 'pending',
      attempts: 0,
    })
    expect(runtime.emailOutbox.at(-1)).toBe(item)
  })

  it('keeps direct email outbox mutation inside the shared writer', () => {
    const serverRoot = path.resolve(process.cwd(), 'app/features/partner-hub/src/server')
    const offenders = collectSourceFiles(serverRoot)
      .filter((filePath) => !filePath.endsWith('productionEmailOutboxWriter.ts'))
      .filter((filePath) => !/\.(test|spec)\.ts$/.test(filePath))
      .filter((filePath) => readFileSync(filePath, 'utf8').includes('emailOutbox.push'))
      .map((filePath) => path.relative(serverRoot, filePath))

    expect(offenders).toEqual([])
  })
})

function collectSourceFiles(entryPath: string): string[] {
  const stats = statSync(entryPath)
  if (stats.isFile()) {
    return entryPath.endsWith('.ts') ? [entryPath] : []
  }

  return readdirSync(entryPath).flatMap((entry) => collectSourceFiles(path.join(entryPath, entry)))
}
