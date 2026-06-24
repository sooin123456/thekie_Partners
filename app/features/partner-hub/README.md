# Partner Hub feature

THEKIE Partner Hub 도메인 코드입니다. Supaplate `app/features/*` 규칙을 따릅니다.

## Folders

| Path | Role |
|------|------|
| `src/` | 현재 운영 중인 포털 SPA (`App.tsx`, client, server workflow, ZEB engine) |
| `screens/` | React Router 화면으로 옮기는 대상 |
| `index.html` | 프로토타입 Vite 진입점 |

## Domain modules

- `src/client/` — API 클라이언트, 필터, 에이전트/템플릿 UI 로직
- `src/server/` — HTTP API handler, production workflow, ZEB review engine
- `src/services/` — 메모 공유/댓글 등 순수 도메인 함수
- `src/types/` — 파트너/관리자/ZEB 타입

런타임 어댑터(DB, S3, Resend, Node HTTP)는 루트 `server/partner-hub/`에 있습니다.

## Product rules

- 메모는 기본 비공개, THEKIE 공유 후에만 관리자 검토함 진입
- ZEB 결과는 파트너/관리자 정보 분리 (계산식·공사비는 관리자 전용)
- 자세한 PRD: `docs/partner-hub/product/product-requirements.md`

## Next migration steps

1. `src/App.tsx` 화면을 `screens/` + `components/`로 분리
2. Supaplate auth/session과 partner-hub API 세션 통합
3. `app/routes.ts`에 `/partner/*`, `/admin/*` 라우트 등록
4. Drizzle schema로 `docs/partner-hub/architecture/database-schema.sql` 이전
