# Data and API Specification

## Core Tables

### partners
- id
- display_name
- company_name
- contact_name
- email
- partner_type: strategic | sales | excellent
- approval_status: approved | pending | blocked
- last_active_at
- created_at
- updated_at

### users
- id
- partner_id
- name
- email
- role: partner_user | admin
- status: active | disabled
- last_login_at
- password_reset_required

### memos
- id
- partner_id
- author_user_id
- title
- body
- ai_summary
- tags
- shared_to_thekie
- shared_at
- status: private | received | reviewing | need_more_info | proposal_ready | completed | on_hold
- customer_hint
- building_hint
- updated_at
- created_at

### memo_versions
- id
- memo_id
- editor_user_id
- before_body
- after_body
- before_tags
- after_tags
- edited_after_share
- created_at

### comments
- id
- memo_id
- author_user_id
- visibility: partner_public | admin_internal
- body
- email_sent
- created_at

### internal_memo_notes
- id
- memo_id
- admin_user_id
- body
- created_at

### files
- id
- owner_type: memo | zeb_case | material
- owner_id
- file_name
- file_type
- file_size
- storage_key
- security_scan_status: pending | clean | blocked
- extraction_status: not_started | queued | extracted | needs_review | failed
- sha256
- retention_until
- deleted_at
- created_at

### zeb_cases
- id
- source_memo_id
- partner_id
- address
- building_use
- gross_floor_area
- floors
- new_or_existing
- consultation_note
- confidence_score
- partner_result_grade
- partner_result_status
- missing_items
- admin_private_formula_note
- admin_private_cost_range
- admin_private_metering_plan
- reviewer_user_id
- status: draft | analyzing | admin_review | partner_summary_ready | proposal_ready | completed | on_hold
- created_at
- updated_at

### opportunities
- id
- source_memo_id
- source_zeb_case_id
- partner_id
- stage: received | consultation | estimate | proposal | won | lost | on_hold
- owner_user_id
- priority
- internal_note
- hold_or_close_reason
- created_at
- updated_at

### audit_logs
- id
- actor_user_id
- target_type
- target_id
- action
- before_value
- after_value
- formula_version
- ip_address
- created_at

## API Groups

### Authentication
- POST /auth/login
- POST /auth/logout
- POST /auth/password-reset
- GET /auth/session

### Partner Memos
- GET /memos
- POST /memos
- GET /memos/:id
- PATCH /memos/:id
- POST /memos/:id/share-preview
- POST /memos/:id/share
- POST /memos/:id/comments
- POST /memos/:id/files

### ZEB Review
- POST /zeb-cases
- GET /zeb-cases
- GET /zeb-cases/:id
- PATCH /zeb-cases/:id/input
- POST /zeb-cases/:id/files
- POST /zeb-cases/:id/analyze
- POST /zeb-cases/:id/request-thekie-review

### Files
- POST /files/register
- POST /files/upload
- PATCH /admin/files/:id/scan
- GET /admin/files/:id/download
- DELETE /admin/files/:id

### Admin
- GET /admin/dashboard
- GET /admin/shared-memos
- PATCH /admin/memos/:id/status
- GET /admin/memos/:id/internal-notes
- POST /admin/memos/:id/internal-notes
- POST /admin/memos/:id/convert-to-zeb
- POST /admin/memos/:id/convert-to-opportunity
- GET /admin/opportunities
- PATCH /admin/opportunities/:id
- GET /admin/zeb-cases/:id/private
- PATCH /admin/zeb-cases/:id/private
- GET /admin/partners
- POST /admin/partners
- PATCH /admin/partners/:id
- POST /admin/partners/:id/reset-password
- GET /admin/audit-logs
- GET /admin/runtime-doctor
- GET /admin/email-outbox
- POST /admin/email-outbox/dispatch

### Content
- GET /materials
- POST /admin/materials
- PATCH /admin/materials/:id
- GET /news
- POST /admin/news
- PATCH /admin/news/:id

## Important API Rules
- Partner APIs must never return private formula, cost range, metering plan, or internal comments.
- Internal memo notes must be stored and fetched only through admin routes.
- Admin APIs must write audit_logs for status, formula, extracted value, cost, and metering changes.
- Memo-to-ZEB conversion must be admin-only, idempotent by source memo, and produce a needs-more-input state when required ZEB fields are missing.
- Memo-to-opportunity conversion must be admin-only and idempotent by source memo.
- File upload APIs must block unsafe extension, size overflow, and failed scan files before download.
- Admin file deletion must remove the private object when storage supports deletion and write a file.deleted audit entry.
- Comment APIs must enqueue email when comment visibility is partner_public.
- Email dispatch APIs must update send status, attempts, provider message id, and last error.
