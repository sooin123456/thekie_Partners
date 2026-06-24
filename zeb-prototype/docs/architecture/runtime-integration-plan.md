# Runtime Integration Plan

## Current Implemented Core
- `src/server/productionWorkflow.ts` defines the launch workflow without binding to a specific vendor.
- The core already separates partner-visible data from admin-only ZEB calculation notes.
- Email is written to an outbox contract, not sent directly from UI code.
- Files are registered with extension, size, scan status, and extraction status before any future storage integration.
- `server/nodeServer.ts` serves the built app and routes `/api/*` requests to the same API handler.
- `server/runtimeConfig.ts` centralizes launch rehearsal vs production runtime settings.
- `server/fileRuntimeStore.ts` persists runtime snapshots to JSON for launch rehearsal and small closed beta operation.
- `server/databaseRuntimeStore.ts` persists the launch runtime snapshot to PostgreSQL via `runtime_snapshots`.
- `server/localFileBucket.ts` stores uploaded files in a private local bucket, supports clean-only admin download, and supports admin deletion.
- `server/s3PrivateFileBucket.ts` stores production review files in an S3-compatible private bucket with AES256 server-side encryption.
- `server/consoleEmailSender.ts` implements the email sender adapter contract for launch rehearsal without binding the UI to an external provider.
- `server/runtimeDoctor.ts` produces deploy-preflight checks for CLI and admin visibility.

## Adapter Boundaries
- Auth adapter: approved partner login, admin login, session validation.
- Database adapter: tables in `database-schema.sql`.
- File adapter: upload to private bucket, malware scan queue, extraction queue.
- Email adapter: consume `notification_outbox` / `emailOutbox` and send provider-specific emails.
- ZEB criteria adapter: versioned internal criteria table and private calculation notes.

## Launch-Critical External Inputs
- Production domain and deployment provider.
- Initial approved partner list.
- Email sender domain and provider key.
- Private file bucket provider.
- ZEB 기준표, 공식 산식, 내부 검토 문구, 책임 고지문.

## Implemented HTTP/API Skeleton
- `POST /api/auth/login`
- `GET /api/auth/session`
- `GET /api/memos`
- `POST /api/memos`
- `PATCH /api/memos/:id`
- `POST /api/memos/:id/share`
- `GET /api/admin/memos/:id/internal-notes`
- `POST /api/admin/memos/:id/internal-notes`
- `POST /api/admin/memos/:id/status`
- `POST /api/admin/memos/:id/convert-to-zeb`
- `POST /api/admin/memos/:id/convert-to-opportunity`
- `GET /api/admin/opportunities`
- `PATCH /api/admin/opportunities/:id`
- `GET /api/admin/partners`
- `POST /api/admin/partners`
- `PATCH /api/admin/partners/:id`
- `POST /api/admin/partners/:id/reset-password`
- `POST /api/files/register`
- `POST /api/files/upload`
- `POST /api/zeb-cases`
- `GET /api/admin/zeb-cases`
- `GET /api/admin/audit-logs`
- `GET /api/admin/runtime-doctor`
- `PATCH /api/admin/files/:id/scan`
- `GET /api/admin/files/:id/download`
- `DELETE /api/admin/files/:id`
- `GET /api/admin/email-outbox`
- `POST /api/admin/email-outbox/dispatch`
- `GET /api/materials`
- `GET /api/news`
- `POST /api/admin/materials`
- `POST /api/admin/news`
- `PATCH /api/admin/materials/:id`
- `PATCH /api/admin/news/:id`
- `PATCH /api/admin/materials/:id/publish`
- `PATCH /api/admin/news/:id/publish`

The current implementation is a fetch-compatible `Request` handler in `src/server/httpApi.ts`.
The frontend-facing client contract is `src/client/apiClient.ts`, which can use either the in-memory handler for tests or real `fetch` after deployment.
`src/client/runtimeClient.ts` switches between demo mode and live API mode with `VITE_API_MODE=live`.

Partner memo updates use `PATCH /api/memos/:id`, preserve existing comments/attachments/share state, append a memo version entry, and write `memo.updated` to the audit log.

Admin content updates use `PATCH /api/admin/materials/:id` and `PATCH /api/admin/news/:id` so THEKIE can correct partner-facing sales material and latest-news copy after publishing without creating duplicate items.

## Implemented Node Runtime
- Build live mode: `VITE_API_MODE=live npm run build`
- Run built app and API together: `THEKIE_RUNTIME_MODE=rehearsal THEKIE_RUNTIME_STORE=.thekie/runtime.json PORT=4180 npm run serve`
- Vercel live preview: `vercel.json` builds with `VITE_API_MODE=live`, and `api/[...path].ts` forwards `/api/*` to `handlePersistentApiRequest`.
- Runtime doctor: `npm run doctor`
- Production startup guard: `THEKIE_RUNTIME_MODE=production` requires `THEKIE_DATABASE_URL`, `THEKIE_SESSION_SECRET`, `THEKIE_FILE_BUCKET`, S3 credential settings, `THEKIE_EMAIL_FROM`, `THEKIE_EMAIL_PROVIDER`, and `THEKIE_EMAIL_API_KEY`.
- Runtime store path: `THEKIE_RUNTIME_STORE`
- Production database URL: `THEKIE_DATABASE_URL`
- Private file bucket path: `THEKIE_FILE_BUCKET_PATH`
- Production private bucket settings: `THEKIE_FILE_BUCKET`, `THEKIE_FILE_BUCKET_REGION`, `THEKIE_FILE_BUCKET_ENDPOINT`, `THEKIE_FILE_BUCKET_ACCESS_KEY_ID`, `THEKIE_FILE_BUCKET_SECRET_ACCESS_KEY`
- API and app share the same origin, so `VITE_API_BASE_URL` can stay empty in same-origin deployment.
- Persistent API writes successful state-changing requests and also saves failed authentication/authorization attempts when they create audit log entries.

In production mode, `server/nodeServer.ts` selects `DatabaseRuntimeStore` instead of `FileRuntimeStore`. The current DB adapter stores the full launch runtime in `runtime_snapshots` as a conservative first step; normalized table writes remain the next backend hardening step.
In production mode, `server/nodeServer.ts` selects `S3PrivateFileBucket` instead of `LocalFileBucket`.
`server/runtimeDoctor.ts` produces a deploy-preflight report and `server/runtimeDoctorCli.ts` exposes it through `npm run doctor`.
Admins can view the same report through `GET /api/admin/runtime-doctor` and the admin settings screen.

## Implemented File Selection UX
- `src/client/fileSelection.ts` validates browser-selected files before API registration.
- Allowed launch file types: PDF, PNG/JPG/JPEG, XLS/XLSX, DOCX, HWP.
- Files over 30MB are blocked before registration.
- Accepted ZEB files are uploaded through `POST /api/files/upload`.
- `server/localFileBucket.ts` stores uploaded bytes under `review-files/{sha256}.{ext}` and returns `storageKey` / `sha256`.
- `ReviewFile` stores `storageKey`, `sha256`, scan status, and extraction status.
- Admin scan status changes are handled through `PATCH /api/admin/files/:id/scan`.
- Admin downloads use `GET /api/admin/files/:id/download` and are blocked unless `scanStatus` is `clean`.
- Admin file deletion uses `DELETE /api/admin/files/:id`, removes the runtime file record, calls the storage adapter delete method when available, and writes `file.deleted` to the audit log.
- Rejected files remain visible in the partner ZEB screen with a user-facing reason.
- Admin ZEB detail reads registered file status from `GET /api/admin/zeb-cases` and exposes clean/block/download/delete file actions.

## Implemented Email Dispatch
- Memo share, memo status change, and memo comments append `EmailOutboxItem` records.
- Outbox items track `sendStatus`, `attempts`, `providerMessageId`, and `lastError`.
- Admin settings lists current outbox status through `GET /api/admin/email-outbox`.
- Admin dispatch uses `POST /api/admin/email-outbox/dispatch`.
- The Node runtime uses `ConsoleEmailSender` in rehearsal mode.
- The Node runtime uses `ProviderEmailSender` with Resend in production mode.
- SendGrid/SMTP can be added by implementing another adapter that satisfies `EmailSender` and extending runtime config validation.

## Implemented Audit Log Visibility
- Sensitive workflow actions append `AuditLogItem` records in the runtime.
- Admin lookup uses `GET /api/admin/audit-logs?limit=20`.
- Partner tokens are rejected on the audit log route.
- Admin settings renders the latest audit events with action labels, target, actor id, and compact metadata.
- Admin settings renders runtime doctor status so deployment blockers are visible without terminal access.

## Implemented Partner Administration
- Admins can list partners through `GET /api/admin/partners`.
- Admins can create pending partner accounts through `POST /api/admin/partners`.
- Admins can update partner type and approval status through `PATCH /api/admin/partners/:id`.
- Admins can reset partner temporary passwords through `POST /api/admin/partners/:id/reset-password`.
- Partner tokens are rejected on partner administration routes.
- Approved partners can login; pending or blocked partners cannot login.
- Admin partner responses use a password-free view model.
- Partner creation queues a `partner.invited` email outbox item.
- Password reset queues a `partner.password_reset` email outbox item.
- Partner creation writes `partner.created`, partner updates write `partner.updated`, and reset actions write `partner.password_reset` to the audit log.
- Admin partner screen renders a quick-create form, live partner rows, strategic/sales/excellent type controls, approved/pending/blocked status controls, and password reset actions.

## Implemented Opportunity Conversion
- Admins can convert a shared memo to a sales opportunity through `POST /api/admin/memos/:id/convert-to-opportunity`.
- Partner tokens are rejected on conversion routes.
- Duplicate conversion returns the existing opportunity instead of creating duplicate pipeline rows.
- Admin opportunity list uses `GET /api/admin/opportunities` and is rendered in the admin opportunity tab.
- Admins can update opportunity stage, priority, and internal note through `PATCH /api/admin/opportunities/:id`.
- Admin opportunity cards expose stage and priority controls for repeated pipeline operation.
- Conversion writes `opportunity.converted_from_memo` to the audit log.
- Updates write `opportunity.updated` to the audit log.

## Implemented Memo-To-ZEB Conversion
- Admins can convert a shared memo to a ZEB review case through `POST /api/admin/memos/:id/convert-to-zeb`.
- Partner tokens are rejected on the conversion route.
- Duplicate conversion returns the existing ZEB case by `sourceMemoId`.
- Missing address, area, floors, demand, or production values intentionally produce a `보완 필요` review state.
- Admin ZEB detail receives converted cases through `GET /api/admin/zeb-cases`.
- Conversion writes `zeb_case.converted_from_memo` to the audit log.

## Implemented Partner ZEB Responsibility Notice
- Partner ZEB API responses include `disclaimer` and `nextStepNotice`.
- The disclaimer states that the result is an input-based preliminary review and not a final certification judgment.
- The next-step notice tells partners that THEKIE review finalizes the result and follow-up material requests.
- The partner ZEB screen renders these API-provided notices inside the result card.
- Partner APIs still omit private formula, cost range, metering recommendation, and admin-only notes.

## Implemented Internal Memo Notes
- Admins can create internal-only memo notes through `POST /api/admin/memos/:id/internal-notes`.
- Admins can fetch internal notes through `GET /api/admin/memos/:id/internal-notes`.
- Partner tokens are rejected on internal note routes.
- Partner memo APIs never include internal note bodies.
- Admin shared memo detail renders internal notes separately from partner-visible comments.
- Creation writes `memo.internal_note_created` to the audit log.

## Next Engineering Step
Normalize runtime writes into the domain tables from `database-schema.sql`, then attach external malware scanning, extraction workers, and provider-managed secret rotation.
 
