# Vercel Preview Deployment

## Current Status
- Vercel preview configuration is defined in `vercel.json`.
- The preview build uses `VITE_API_MODE=live` so the partner/admin UI calls `/api/*` through the same client path used after launch.
- Vercel Functions are provided by `api/[...path].ts`, which reuses the persistent runtime API handler instead of a separate mock backend.
- Preview deployments can run in `THEKIE_RUNTIME_MODE=rehearsal` with file-backed storage for review; production must use the managed adapters below.
- A live runtime deployment has a startup guard and will reject `THEKIE_RUNTIME_MODE=production` until persistent database, private file storage, and email provider secrets exist.

## Latest Preview
- URL: https://zeb-prototype-bf4zxbp1r-lukas-projects-a540c097.vercel.app
- Inspect: https://vercel.com/lukas-projects-a540c097/zeb-prototype/cE8aJkWvxj2rdpVfCUZV7xHKhf5b
- Deployment ID: `dpl_cE8aJkWvxj2rdpVfCUZV7xHKhf5b`
- Created: 2026-06-23

## Deploy Command
Before deployment, run:

```bash
npm run doctor
```

For production variables, run the same command with `THEKIE_RUNTIME_MODE=production` and the provider secrets loaded. The command exits with code `1` while required production settings are missing.

```bash
npm run vercel:whoami
npm run deploy:preview
```

If `npm run vercel:whoami` reports that no credentials exist, run:

```bash
npx vercel login
```

During the 2026-06-23 deployment attempt, the CLI produced a device login URL and waited for browser authentication. After login succeeds, rerun `npm run deploy:preview`.

For a rehearsal preview, set the Vercel project environment variable:

```bash
THEKIE_RUNTIME_MODE=rehearsal
```

For production, set `THEKIE_RUNTIME_MODE=production` only after the database, private bucket, and email secrets are configured.

Before production deployment, copy `.env.production.example` into the Vercel project environment and replace every placeholder. The checker intentionally fails if placeholder values remain.

```bash
npm run vercel:env:pull
npm run vercel:env:check
npm run db:migrate:production
npm run bucket:preflight:production
npm run email:preflight:production
npm run launch:production:check
```

The production checker must print `THEKIE Runtime Doctor: OK (production)` before the database migration. The migration command applies `docs/architecture/database-schema.sql` and verifies that `runtime_snapshots` exists. The bucket preflight uploads, downloads, verifies, and deletes a tiny private object. The email preflight sends a marked test email to `THEKIE_EMAIL_PREFLIGHT_TO`.

`npm run launch:production:check` is the final single-command gate. It runs the production env check, database migration, bucket preflight, and email preflight in order and must print `THEKIE Production Launch Gate: OK` before `npm run deploy:prod`.

If the CLI reports an invalid token, refresh authentication:

```bash
npx vercel login
```

For CI or non-interactive deployment, create a token in Vercel and run:

```bash
npx vercel deploy --yes --token "$VERCEL_TOKEN"
```

## Production Backend Requirements
- Use Node.js 22 for the production runtime so AWS SDK v3 continues to receive security and service updates without runtime support warnings.
- Set `THEKIE_RUNTIME_MODE=production`.
- Configure `THEKIE_DATABASE_URL` for the managed database.
- Configure `THEKIE_SESSION_SECRET` with at least 32 random characters.
- Configure `THEKIE_FILE_BUCKET`, `THEKIE_FILE_BUCKET_REGION`, `THEKIE_FILE_BUCKET_ACCESS_KEY_ID`, and `THEKIE_FILE_BUCKET_SECRET_ACCESS_KEY` for private review files.
- Optionally configure `THEKIE_FILE_BUCKET_ENDPOINT` for S3-compatible storage providers outside AWS S3.
- Configure `THEKIE_EMAIL_FROM`, `THEKIE_EMAIL_PROVIDER=resend`, and `THEKIE_EMAIL_API_KEY` for outbox dispatch.
- Configure `THEKIE_EMAIL_PREFLIGHT_TO` as the operator address that should receive the production email preflight.
- Apply `docs/architecture/database-schema.sql` with `npm run db:migrate:production`; the current production runtime adapter requires the `runtime_snapshots` table.
- ZEB review and partner/admin APIs currently run as Vercel Functions through `api/[...path].ts`.

The Node runtime intentionally allows local file storage in `rehearsal` mode for launch rehearsal, but blocks production startup if any launch-critical adapter setting is missing.
The production file adapter stores review files in an S3-compatible private bucket with server-side encryption enabled.
The private bucket must allow the production credentials to `PutObject`, `GetObject`, and `DeleteObject` under the `review-files/` prefix.
The current production email adapter sends through Resend. Other providers need an additional `EmailSender` adapter before use.
The Resend domain used in `THEKIE_EMAIL_FROM` must be verified before `npm run email:preflight:production`.
