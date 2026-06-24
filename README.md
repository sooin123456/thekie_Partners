# THEKIE Partner Hub

THEKIE 승인 파트너용 모바일 웹앱과 관리자 콘솔입니다. [Supaplate](https://supaplate.com/docs) 템플릿을 기반으로 필요한 기능만 조합해 구성합니다.

## Project layout

```text
app/
  core/                         # Supaplate 공통 UI, 레이아웃, Supabase 클라이언트
  features/
    auth/                       # Supaplate 인증 (이메일, 소셜, OTP 등)
    partner-hub/                # THEKIE 도메인 코드
      src/                      # 파트너/관리자 포털 프로토타입 SPA
      screens/                  # React Router 화면 (점진적 이전)
      index.html
    users/, blog/, payments/    # Supaplate 템플릿 기능 (필요 없으면 제거)

server/partner-hub/             # THEKIE 런타임 어댑터 (DB, S3, 이메일, Node API)
api/                            # Vercel serverless API 진입점
docs/partner-hub/               # PRD, 아키텍처, QA 문서
sql/                            # Supaplate + THEKIE DB 스키마
```

## Development

### Supaplate shell (React Router + Supabase)

```bash
npm install
cp .env.example .env
npm run dev
```

Supaplate 설정은 [공식 문서](https://supaplate.com/docs)를 따릅니다.

### THEKIE Partner Hub prototype (현재 메인 UI)

파트너/관리자 포털 UI는 아직 React Router로 이전 중이며, `app/features/partner-hub/src` SPA로 빠르게 개발합니다.

```bash
cp .env.partner-hub.example .env.partner-hub
npm run dev:partner-hub
```

기본 접속: http://localhost:5173

| 역할 | 이메일 | 비밀번호 |
|------|--------|----------|
| 파트너 | `partner@greenc.co.kr` | `thekie-partner` |
| 관리자 | `admin@thekie.co.kr` | `thekie-admin` |

### Partner Hub API + built app

```bash
npm run build:partner-hub
THEKIE_RUNTIME_MODE=rehearsal npm run serve:partner-hub
```

## Scripts

| Script | 설명 |
|--------|------|
| `npm run dev` | Supaplate React Router 개발 서버 |
| `npm run dev:partner-hub` | THEKIE 포털 프로토타입 (Vite) |
| `npm run build:partner-hub` | 포털 SPA 빌드 → `dist/partner-hub` |
| `npm run serve:partner-hub` | 빌드 결과 + `/api/*` Node 서버 |
| `npm run test:partner-hub` | Partner Hub 단위 테스트 |
| `npm run doctor:partner-hub` | 배포 전 런타임 점검 |

## Integration approach

1. **Supaplate** — 인증, 설정, 이메일, 배포, UI 컴포넌트 등 공통 인프라
2. **partner-hub feature** — 메모, ZEB 검토, 영업기회, 관리자 콘솔 등 THEKIE 비즈니스 로직
3. **server/partner-hub** — 파일 저장, DB, 이메일 발송 등 런타임 어댑터

오픈소스는 그대로 붙이지 않고 UX·데이터 흐름만 참고합니다. 자세한 내용은 `docs/partner-hub/architecture/oss-reference-plan.md`를 보세요.
