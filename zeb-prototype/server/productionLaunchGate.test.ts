import { describe, expect, it } from 'vitest'
import { runProductionLaunchGate, type ProductionLaunchGateStep } from './productionLaunchGate'

describe('production launch gate', () => {
  it('runs production env, database, bucket, and email checks in order', async () => {
    const calls: string[] = []
    const steps: ProductionLaunchGateStep[] = [
      { name: 'Production env', run: async () => { calls.push('env') } },
      { name: 'Database migration', run: async () => { calls.push('db') } },
      { name: 'Private bucket preflight', run: async () => { calls.push('bucket') } },
      { name: 'Email provider preflight', run: async () => { calls.push('email') } },
    ]

    const report = await runProductionLaunchGate(steps)

    expect(calls).toEqual(['env', 'db', 'bucket', 'email'])
    expect(report).toEqual({
      ok: true,
      steps: [
        { name: 'Production env', ok: true },
        { name: 'Database migration', ok: true },
        { name: 'Private bucket preflight', ok: true },
        { name: 'Email provider preflight', ok: true },
      ],
    })
  })

  it('stops at the first failed launch check', async () => {
    const calls: string[] = []
    const steps: ProductionLaunchGateStep[] = [
      { name: 'Production env', run: async () => { calls.push('env') } },
      { name: 'Database migration', run: async () => { calls.push('db'); throw new Error('db missing') } },
      { name: 'Private bucket preflight', run: async () => { calls.push('bucket') } },
    ]

    const report = await runProductionLaunchGate(steps)

    expect(calls).toEqual(['env', 'db'])
    expect(report).toEqual({
      ok: false,
      steps: [
        { name: 'Production env', ok: true },
        { name: 'Database migration', ok: false, errorMessage: 'db missing' },
      ],
    })
  })
})
