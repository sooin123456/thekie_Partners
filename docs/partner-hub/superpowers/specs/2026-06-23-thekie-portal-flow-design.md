# THEKIE Portal Flow Design

## Product Definition

THEKIE Portal is a closed partner operations portal for approved THEKIE sales partners.
It is not a bidding platform and does not let users bid directly.
It helps partners record sales opportunities, ask THEKIE for support, receive answers, and share sales progress or results.

The product should feel like a simple operational app for busy sales partners, not a complex CRM.

## Core UX Principle

Use a Toss-style progressive flow:

- One screen has one purpose.
- The opportunity detail screen is primarily for reading and deciding the next action.
- Complex inputs move to dedicated action screens.
- Buttons with different meanings must not sit as equal actions in the same row.
- Direct input fields are required, but they appear only inside the relevant action screen.
- Selection chips reduce typing but never replace free text.

## Primary Users

### Approved Partner

An approved partner can use all partner functions.
Partner type is not a permission boundary at launch.
Partner type is used for operational and benefit classification:

- 전략적 파트너
- 영업 파트너
- 우수 파트너

### THEKIE Admin

At launch, all admins share one admin role.
Admins manage opportunities, partner assignment, support requests, materials, notices, and sales performance.

## Core Object: Sales Opportunity

The Korean product label can remain `영업건` unless changed later.
A sales opportunity is the central unit that connects partner notes, support requests, and progress sharing.

Required or recommended fields:

- 지자체/기관
- 담당부서
- 담당자
- 예비인증/본인증/해당없음
- 예산범위
- 조달청/수의/민간/기타
- 국방부/국토부/산업부/환경부/지자체/기타
- 입찰 전/입찰 후/수의 검토/미정
- 등록일
- 등록일수
- 시작일
- 종료일
- 예상 마감일
- 예상금액 또는 실적금액
- 수주확률
- 부여 파트너
- 최근 메모
- 최근 THEKIE 답변
- 진행 상태

Partners may leave unknown fields blank.
Admins can complete or correct missing fields.

## Partner Flow

### 1. Home

Home is a status and entry screen, not a large form.

Show:

- 내 배정 영업건
- 답변 대기 또는 THEKIE 답변 도착
- 실적공유 필요건
- 마감 임박건
- 하단 or floating action for quick memo

Do not place a large search input and a large quick memo button in the center of the home screen.
Search should be secondary.

### 2. Opportunity Detail

The opportunity detail screen is a reading screen.
It shows the current state and asks the partner what they want to do next.

Show summary sections:

- 기관/지자체, 담당부서, 담당자
- 인증구분, 조달구분, 부처, 입찰상태
- 등록일수, 시작일, 종료일, 예상 마감일
- 예산범위, 예상금액, 수주확률
- 부여 파트너
- 최근 메모
- 최근 THEKIE 답변

Primary action structure:

- 메모 남기기
- THEKIE에 지원 요청
- 진행 결과 입력

These actions should not appear as equal small buttons in a crowded row.
Each action opens a dedicated screen.

### 3. Memo Action

Purpose: record what happened.

Inputs:

- 자유 메모
- 상담 유형 chips: ZEB, EMS, 스마트미터, RTU, 탄소관리
- 확인된 정보 chips: 주소 있음, 용도 확인, 연면적 확인, 층수 확인, 예산 확인, 담당자 확인
- 자료 보유 chips: 도면 있음, 에너지사용량 있음, BEMS 있음, 원격검침 있음, 자료 없음
- Optional attachment

Output:

- Memo is saved under the opportunity.
- Memo can be shared with THEKIE.
- Admin sees original memo plus structured chips.

### 4. THEKIE Support Request Action

Purpose: ask THEKIE for help while the deal is in progress.

This is not performance reporting.

Inputs:

- 요청 제목
- 요청 내용
- 지원 유형: 자료 요청, 기술 검토, 견적 방향, 제안서 방향, 동행 미팅, 기타
- 희망 답변일
- Optional attachment

Output:

- Request appears in the admin support queue.
- Admin can answer publicly to partner.
- Admin can keep internal notes private.
- Partner receives an in-app notification and optionally email later.

### 5. Progress Result Action

Purpose: update pipeline status, money, and outcome.

This is not a question to THEKIE.

Inputs:

- 결과 상태: 상담중, 견적제출, 수주, 실패, 보류
- 금액
- 계약 또는 예상 종료일
- 수주확률
- 실패/보류 사유
- 다음 액션
- 관련 메모

Output:

- Opportunity status and performance numbers update.
- Admin dashboard reflects amount, close date, probability, and result state.

## Admin Flow

### 1. Admin Dashboard

Show:

- 신규 메모
- 지원요청
- 마감 임박
- 이번달 공유실적
- 배정 필요건
- 실적 업데이트 필요건

### 2. Opportunity Management

Admin can:

- Create opportunity
- Assign partners
- Edit core fields
- Filter by partner, ministry, procurement type, bid status, certification type, deadline, and amount
- View memo history
- View support request history
- View progress result history

### 3. Support Queue

Admin can:

- Read partner support request
- Answer partner
- Attach material
- Add private internal note
- Change request status: 접수, 답변중, 답변완료, 보류

### 4. Performance Management

Admin can:

- Review progress result submissions
- Track amount, close date, win probability, outcome, and partner
- Compare partner activity and sales results

### 5. Materials and Notices

No generic news feed at launch.

Categories:

- 고객 설명용
- 파트너 필요용
- 공지
- 정책 트렌드
- 제도 사례

Materials are viewed inside the app.

## Deferred Features

These are intentionally not part of the immediate core flow:

- Full AI analysis
- ZEB calculation engine as a main user-facing feature
- Public news feed
- Direct bidding
- Complex partner permission tiers

ZEB-related fields can still appear as memo chips and internal admin context.

## Page List

Partner:

- Login
- Home
- My Opportunities
- Opportunity Detail
- Memo Action
- THEKIE Support Request Action
- Progress Result Action
- Materials and Notices
- Alerts
- My Page

Admin:

- Login
- Dashboard
- Opportunity List
- Opportunity Detail
- Support Queue
- Partner Management
- Performance Management
- Materials and Notices
- Settings

## Data Flow

1. Admin creates or imports an opportunity and assigns partners.
2. Partner opens assigned opportunity.
3. Partner records memo, asks for support, or submits progress result.
4. Admin receives structured events in the relevant queue.
5. Admin answers support requests or updates opportunity fields.
6. Partner sees THEKIE answers and continues the sales process.
7. Progress results update admin performance views.

Partners can also create a new memo without an existing opportunity.
Admin can later convert that memo into a sales opportunity.

## Error and Empty States

Partner:

- No assigned opportunities: show quick memo and “THEKIE가 배정한 영업건이 여기에 표시됩니다.”
- Missing required action input: explain exactly what field is missing.
- Support request sent: show expected response state.
- Result submitted: show that THEKIE will review or reflect it.

Admin:

- No support requests: show empty queue state.
- Opportunity missing fields: show missing field list.
- Unassigned opportunity: show assign partner CTA.

## Testing Criteria

Unit tests:

- Opportunity field parsing and update
- Memo creation with structured chips
- Support request creation and admin answer
- Progress result update
- Partner visibility only for assigned opportunities

UI flow tests:

- Partner logs in and sees assigned opportunities.
- Partner opens opportunity detail and creates a memo.
- Partner opens support request action and submits a request.
- Admin sees request and answers.
- Partner sees answer.
- Partner submits progress result.
- Admin performance view reflects result.

Visual QA:

- Mobile partner screens show one primary purpose per screen.
- Opportunity detail does not contain crowded full-form input.
- Support request and progress result are visually distinct flows.
- Admin pages can be denser, but filters and tables remain scannable.

