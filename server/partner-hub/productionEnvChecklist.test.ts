import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const requiredProductionEnv = [
  'THEKIE_RUNTIME_MODE',
  'THEKIE_DATABASE_URL',
  'THEKIE_SESSION_SECRET',
  'THEKIE_FILE_BUCKET',
  'THEKIE_FILE_BUCKET_REGION',
  'THEKIE_FILE_BUCKET_ACCESS_KEY_ID',
  'THEKIE_FILE_BUCKET_SECRET_ACCESS_KEY',
  'THEKIE_EMAIL_FROM',
  'THEKIE_EMAIL_PROVIDER',
  'THEKIE_EMAIL_API_KEY',
  'THEKIE_EMAIL_PREFLIGHT_TO',
]

describe('production environment checklist', () => {
  it('ships a complete production env example without real secret values', () => {
    const examplePath = resolve(process.cwd(), '.env.partner-hub.production.example')
    expect(existsSync(examplePath)).toBe(true)

    const example = readFileSync(examplePath, 'utf8')
    requiredProductionEnv.forEach((name) => {
      expect(example).toContain(`${name}=`)
    })
    expect(example).toContain('THEKIE_EMAIL_PROVIDER=resend')
    expect(example).not.toContain('sk_live_')
    expect(example).not.toContain('AKIA')
  })

  it('exposes npm scripts for checking and pushing Vercel production env', () => {
    const packageJson = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>
    }

    expect(packageJson.scripts?.['env:production:check']).toBe('tsx server/partner-hub/productionEnvCli.ts')
    expect(packageJson.scripts?.['db:migrate:production']).toBe('tsx server/partner-hub/databaseMigrationCli.ts')
    expect(packageJson.scripts?.['bucket:preflight:production']).toBe('tsx server/partner-hub/privateFileBucketPreflightCli.ts')
    expect(packageJson.scripts?.['email:preflight:production']).toBe('tsx server/partner-hub/emailProviderPreflightCli.ts')
    expect(packageJson.scripts?.['launch:production:check']).toBe('tsx server/partner-hub/productionLaunchGateCli.ts')
    expect(packageJson.scripts?.['vercel:env:pull']).toBe('npx vercel env pull .vercel/.env.production.local --environment production')
    expect(packageJson.scripts?.['vercel:env:check']).toBe('tsx server/partner-hub/productionEnvCli.ts .vercel/.env.production.local')
  })
})
