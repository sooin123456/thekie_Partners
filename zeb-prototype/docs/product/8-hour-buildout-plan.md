# THEKIE Partner Hub 8-Hour Buildout Plan

## Goal
승인된 파트너 전용 포털을 배포 전 검토 가능한 수준으로 끌어올리기 위해 기능, 데이터, API, 운영, 보안, 디자인, 검증 산출물을 8시간 분량으로 나누어 보완한다.

## Hour 1: Product Scope Lock
- 확정된 제품 정의를 문서화한다.
- 파트너 앱과 관리자 콘솔의 책임을 분리한다.
- 런칭 포함 범위와 실제 연동 필요 범위를 나눈다.
- 화면 목록과 누락 상태 화면을 고정한다.

## Hour 2: Data Model and API Contract
- partners, memos, memo_versions, comments, files, zeb_cases, opportunities, audit_logs 구조를 정의한다.
- 메모 공유, AI 정리, 댓글, 파일 업로드, ZEB 검토 API 계약을 작성한다.
- 파트너 공개 데이터와 관리자 비공개 데이터를 분리한다.

## Hour 3: Memo Workflow Deepening
- 빠른 메모, AI 공유 정리, 부족정보 체크리스트, THEKIE 공유 확인 화면을 보강한다.
- 공유 후 수정 이력, 댓글 스레드, 이메일 발송 로그를 관리자 상세에 연결한다.
- Google Keep형 카드 UX에서 필요한 검색, 필터, 보관, 태그 정책을 명시한다.

## Hour 4: ZEB Review and Document Extraction
- 파트너용 간단 결과와 관리자용 비공개 근거를 분리한다.
- 파일 업로드 후 분류/추출/검토/확정 상태를 설계한다.
- 검토 신뢰도 점수의 계산 요소와 금지 표현을 고정한다.
- EnergyPlus/OpenStudio/IfcOpenShell/BIM2SIM/Docling 참고 적용 범위를 정리한다.

## Hour 5: Admin Operations
- 공유 메모 검토함, ZEB 검토 상세, 영업기회 전환, 파트너 필터, 자료/뉴스 등록 화면을 보강한다.
- 담당자 배정, 우선순위, 상태 변경 사유, 내부 메모와 파트너 공개 댓글 분리를 추가한다.
- 관리자 전원이 콘텐츠를 발행하는 런칭 운영 방식을 확정한다.

## Hour 6: Security, Compliance, Responsibility
- 승인 파트너 로그인, 관리자 접근 분리, 세션 만료, 비밀번호 초기화 요구사항을 정리한다.
- 파일 확장자/용량/악성파일 검사/다운로드 권한/보관 만료 정책을 정리한다.
- ZEB 예비 검토 책임 문구, 계산식 비공개 정책, 감사로그 정책을 고정한다.

## Hour 7: Figma Completion
- Complete Spec, Data/API, State Flow, Security, Admin Operations, OSS Reference 페이지를 보강한다.
- 화면별 빈 상태, 오류 상태, 로딩 상태, 접근 제한 상태를 추가한다.
- 개발자가 구현 단위로 읽을 수 있게 프레임 이름을 기능명 기준으로 정리한다.

## Hour 8: Verification and Launch Checklist
- React build/lint를 통과시킨다.
- 모바일 홈, 메모함, ZEB 검토, 알림, 로그인, 관리자 설정 화면을 브라우저로 확인한다.
- 배포 전 남은 실제 연동 항목을 체크리스트로 정리한다.
- 산출물 위치, Figma 페이지, 구현 파일을 최종 요약한다.

## Definition of Done
- 문서: 제품 요구사항, 데이터/API 설계, 보안/운영 체크리스트가 존재한다.
- 코드: 프로토타입에서 핵심 화면과 보강 화면을 탐색할 수 있다.
- Figma: 전체 설계와 화면 보완 페이지가 존재한다.
- 검증: `npm run build && npm run lint`가 통과한다.
