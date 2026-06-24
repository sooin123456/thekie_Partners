import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Vercel preview configuration', () => {
  it('builds the frontend in live API mode and ships a serverless API handler', () => {
    const vercelConfig = JSON.parse(readFileSync(resolve(process.cwd(), 'vercel.partner-hub.json'), 'utf8')) as {
      buildCommand?: string
      rewrites?: Array<{ source: string; destination: string }>
    }

    expect(vercelConfig.buildCommand).toContain('VITE_API_MODE=live')
    expect(existsSync(resolve(process.cwd(), 'api/[...path].ts'))).toBe(true)
    expect(existsSync(resolve(process.cwd(), 'api/tsconfig.json'))).toBe(true)
    expect(vercelConfig.rewrites?.at(-1)).toEqual({
      source: '/(.*)',
      destination: '/index.html',
    })
  })

  it('documents repeatable Vercel authentication and preview deploy commands as npm scripts', () => {
    const packageJson = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>
    }

    expect(packageJson.scripts?.['vercel:whoami']).toBe('npx vercel whoami')
    expect(packageJson.scripts?.['deploy:preview']).toBe('npx vercel deploy --yes')
    expect(packageJson.scripts?.['deploy:prod']).toBe('npx vercel deploy --prod --yes')
  })
})
