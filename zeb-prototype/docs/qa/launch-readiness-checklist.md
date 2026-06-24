# Launch Readiness Checklist

## Product
- [x] Approved partner login exists.
- [x] Partner app has home, memo, ZEB, material, alerts, my pages.
- [x] Admin console has dashboard, shared memo, ZEB, opportunities, partners, content, settings pages.
- [x] Admin partner page uses live partner data instead of a static placeholder.
- [x] Partner-facing ZEB result includes warning copy.
- [x] News appears on partner home without creating infinite feed behavior.

## Data
- [x] Memo original and AI summary are separate.
- [x] Shared memo timestamp is stored.
- [x] Memo version history is stored.
- [x] Partner memo edits append version history and audit logs.
- [x] Comments support partner_public and admin_internal visibility.
- [x] Files support scan status and extraction status.
- [x] ZEB cases separate partner-visible result and admin-private result.
- [x] Audit logs exist for sensitive changes.

## Security
- [x] Admin routes are not accessible to partner accounts.
- [x] Disabled partner cannot login.
- [x] Admin partner API responses do not expose stored passwords.
- [x] Stored partner/admin sessions are validated before app access.
- [x] File type allowlist is enforced.
- [x] File size limit is enforced.
- [x] Uploaded files are stored under private hash-based storage keys.
- [x] Malware/security scan result is checked before download.
- [x] Admin can mark review files clean/blocked and download clean files from the ZEB detail screen.
- [x] Private ZEB fields are not returned to partner APIs.
- [x] Admin can delete review files from the private bucket path.
- [x] Failed authentication attempts are preserved in persistent audit logs.

## Operations
- [x] Admin can change memo status.
- [x] Admin can request more information with email trigger.
- [x] Admin can convert memo to ZEB case.
- [x] Admin can convert memo to opportunity.
- [x] Admin can update opportunity stage and priority from the pipeline screen.
- [x] Admin can record internal notes.
- [x] Admin can register new pending partner accounts.
- [x] New partner registration queues an invitation email outbox item.
- [x] Admin can update partner type and approval status.
- [x] Admin can reset partner temporary passwords and queue reset emails.
- [x] Admin can create material/news content.
- [x] Admin can edit material/news content after publishing or while private.
- [x] Admin can toggle material/news public visibility.
- [x] Admin can see audit logs.
- [x] Admin can see runtime doctor deployment status.
- [x] Admin can see email outbox pending/sent/failed status.
- [x] Admin can dispatch email outbox through the runtime adapter.

## Verification
- [x] `VITE_API_MODE=live npm run build` passes.
- [x] `npm run lint` passes.
- [x] `npm test` passes.
- [x] `npm run doctor` exists for runtime preflight checks.
- [x] Admin settings renders runtime doctor status.
- [x] Live API build runs through the Node server with file-backed runtime storage.
- [x] Mobile home screenshot checked.
- [x] Memo detail checked.
- [x] ZEB review checked.
- [x] Login checked.
- [x] Admin shared memo detail checked.
- [x] Admin settings checked.
- [x] Figma pages verified.

## Deployment
- [x] Vercel preview configuration exists.
- [x] Vercel preview builds frontend in live API mode.
- [x] Vercel serverless API handler routes `/api/*` to the persistent runtime.
- [x] Repeatable Vercel auth and preview deploy npm scripts exist.
- [x] Production runtime startup guard blocks missing database, storage, and email settings.
- [x] Production server selects PostgreSQL-backed runtime storage.
- [x] Production server selects S3-compatible private file storage.
- [x] Production server selects Resend-backed email dispatch.
- [x] Production runtime Node.js 22 selected.
- [x] Vercel preview URL created: https://zeb-prototype-bf4zxbp1r-lukas-projects-a540c097.vercel.app
- [x] Production environment example and Vercel env check scripts exist.
- [x] Production runtime checker rejects placeholder env values.
- [x] Production database schema migration command exists and verifies `runtime_snapshots`.
- [x] Production private file bucket preflight command exists and verifies put/get/delete.
- [x] Production email provider preflight command exists and requires an explicit recipient.
- [x] Single production launch gate command runs env, DB, bucket, and email checks in order.
- [ ] Production database instance provisioned and `THEKIE_DATABASE_URL` configured.
- [ ] Production private file bucket provisioned and S3 credentials configured.
- [ ] Production email provider configured.
