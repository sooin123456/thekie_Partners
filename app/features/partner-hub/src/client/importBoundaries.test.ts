import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const featureRoot = path.resolve(process.cwd(), 'app/features/partner-hub/src')
const workspaceRoot = path.resolve(process.cwd())
const checkedEntries = ['App.tsx', 'client', 'components', 'lib', 'screens']

describe('partner hub import boundaries', () => {
  it('keeps UI and client code decoupled from production workflow barrels', () => {
    const offenders = checkedEntries
      .flatMap((entry) => collectSourceFiles(path.join(featureRoot, entry)))
      .filter((filePath) => !/\.(test|spec)\.(ts|tsx)$/.test(filePath))
      .filter((filePath) => /from ['"][.]{1,2}\/server\/productionWorkflow['"]/.test(readFileSync(filePath, 'utf8')))
      .map((filePath) => path.relative(featureRoot, filePath))

    expect(offenders).toEqual([])
  })

  it('keeps UI and client code pointed at shared production contracts instead of server modules', () => {
    const offenders = checkedEntries
      .flatMap((entry) => collectSourceFiles(path.join(featureRoot, entry)))
      .filter((filePath) => !/\.(test|spec)\.(ts|tsx)$/.test(filePath))
      .filter((filePath) => /from ['"][.]{1,2}\/server\/productionTypes['"]/.test(readFileSync(filePath, 'utf8')))
      .map((filePath) => path.relative(featureRoot, filePath))

    expect(offenders).toEqual([])
  })

  it('keeps runtime adapters decoupled from production workflow barrels for shared contracts', () => {
    const adapterRoot = path.join(workspaceRoot, 'server/partner-hub')
    const offenders = collectSourceFiles(adapterRoot)
      .filter((filePath) => !/\.(test|spec)\.(ts|tsx)$/.test(filePath))
      .filter((filePath) => readFileSync(filePath, 'utf8').includes('src/server/productionWorkflow'))
      .map((filePath) => path.relative(workspaceRoot, filePath))

    expect(offenders).toEqual([])
  })

  it('keeps app shell initialization decoupled from demo server runtime', () => {
    const shellFiles = [
      path.join(featureRoot, 'App.tsx'),
      path.join(featureRoot, 'client/runtimeClient.ts'),
    ]
    const offenders = shellFiles
      .filter((filePath) => /^import .*['"].*demoApi['"]/m.test(readFileSync(filePath, 'utf8')))
      .map((filePath) => path.relative(featureRoot, filePath))

    expect(offenders).toEqual([])
  })
})

function collectSourceFiles(entryPath: string): string[] {
  const stats = statSync(entryPath)
  if (stats.isFile()) {
    return /\.(ts|tsx)$/.test(entryPath) ? [entryPath] : []
  }

  return readdirSync(entryPath).flatMap((entry) => collectSourceFiles(path.join(entryPath, entry)))
}
