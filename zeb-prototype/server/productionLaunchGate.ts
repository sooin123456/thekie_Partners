export type ProductionLaunchGateStep = {
  name: string
  run: () => Promise<void>
}

export type ProductionLaunchGateReport = {
  ok: boolean
  steps: Array<{ name: string; ok: true } | { name: string; ok: false; errorMessage: string }>
}

export async function runProductionLaunchGate(steps: ProductionLaunchGateStep[]): Promise<ProductionLaunchGateReport> {
  const results: ProductionLaunchGateReport['steps'] = []

  for (const step of steps) {
    try {
      await step.run()
      results.push({ name: step.name, ok: true })
    } catch (error) {
      results.push({
        name: step.name,
        ok: false,
        errorMessage: error instanceof Error ? error.message : 'Launch gate step failed.',
      })
      break
    }
  }

  return {
    ok: results.every((step) => step.ok),
    steps: results,
  }
}

export function formatProductionLaunchGateReport(report: ProductionLaunchGateReport) {
  const headline = `THEKIE Production Launch Gate: ${report.ok ? 'OK' : 'BLOCKED'}`
  const steps = report.steps.map((step) => (
    step.ok
      ? `[ok] ${step.name}`
      : `[fail] ${step.name} - ${step.errorMessage}`
  ))

  return [headline, ...steps].join('\n')
}
