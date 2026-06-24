# Security and Operations Specification

## Access Control
- Only approved partners can use the partner app.
- Admin and partner routes must be separated.
- Disabled partner accounts cannot log in.
- Admin partner APIs must not return stored password fields. Current runtime returns password-free partner views for list/create/update responses.
- Failed partner/admin authentication attempts must remain in persistent audit logs for incident review.
- Stored sessions must be validated through `GET /api/auth/session`; invalid sessions redirect to the login screen.
- Admin-triggered partner password reset is available, writes an audit log, and queues a reset email outbox item.

## File Upload Policy
- Allowed launch file types: jpg, png, pdf, xlsx, docx, hwp/hwpx if supported by parser.
- Block by default: exe, js, html, zip, rar, unknown binary files.
- Launch file size limit should be explicit per file and per memo/ZEB case.
- Private storage keys must not reuse the original file path; use hash-based keys.
- All uploaded files must pass malware/security scan before admin download. Current launch runtime enforces clean-only download through admin scan status.
- Admins can delete review files after triage. Current launch runtime removes the file record, deletes the private bucket object when the bucket supports deletion, and writes `file.deleted` to the audit log.
- Files still need a scheduled retention job before broad production launch; the manual deletion path is implemented for closed beta operations.

## ZEB Responsibility Policy
Partner-facing copy must include:
- 입력자료 기반 예비 검토
- 최종 인증 판단 아님
- THEKIE 검토 후 확정

Partner-facing copy must avoid:
- 인증 성공률
- 합격률
- 최종 공사비
- 확정 등급

## Admin Operation Policy
- Every shared memo needs status.
- Status change requires reason when moving to on_hold, completed, or proposal_ready.
- Admin internal memo must not be visible to partner.
- Partner public comments can trigger email.
- Email outbox dispatch must be admin-only. Current runtime tracks pending/sent/failed status, attempts, provider message id, and last error.
- Email resend history must be visible to admin before broad production launch.
- ZEB private result changes must write audit log.

## Audit Log Targets
- Memo shared
- Memo edited after share
- Comment created
- Status changed
- File uploaded
- File scan status changed
- File deleted
- Email sent or failed
- File extraction value edited
- ZEB confidence score changed
- ZEB private cost range changed
- Metering recommendation changed
- Formula/baseline version changed

## Launch QA Checklist
- Partner cannot see admin-only fields.
- Admin can see partner public thread and internal memo separately.
- Shared memo status appears in partner app.
- Email trigger is generated on admin public comment.
- Partner invitation email trigger is generated on admin partner creation.
- ZEB partner result displays warning copy.
- File blocked state is visible.
- Audit log is written for important changes and failed authentication attempts.
