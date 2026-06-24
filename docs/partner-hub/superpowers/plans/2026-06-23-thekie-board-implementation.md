# THEKIE Board Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build THEKIE Portal around a private board/work-queue layer where partners create memos, support requests, and progress results under assigned sales opportunities, and admins review, answer, change status, and reflect outcomes.

**Architecture:** Add a first-class `BoardItem` layer under `OpportunityRecord` instead of stretching existing `Memo` and `PartnerRequestRecord` behavior. Keep the current Vite/React runtime and API shape, but expose partner-visible opportunity board routes and admin response/status routes. UI becomes responsive: desktop uses dashboard/table/queue layouts; mobile keeps an app-like card flow.

**Tech Stack:** TypeScript, React, Vite, local runtime API, Vitest, Playwright for browser QA. Supaplate is used as a design/reference source for dashboard shell, list/detail rhythm, badges, and content typography, not as copied MDX storage.

---

## File Structure

- Modify `src/types/domain.ts`: add partner/admin views for opportunities and board actions if needed.
- Modify `src/server/productionWorkflow.ts`: add `BoardItemRecord`, runtime storage, partner opportunity read functions, partner board item creation, admin responses, support request status updates, progress result updates, and audit logging.
- Modify `src/server/httpApi.ts`: add REST routes for partner opportunity board flow and admin response/status flow.
- Modify `src/client/apiClient.ts`: add typed client methods for the new board routes.
- Modify `src/data/mockData.ts`: seed board-like opportunity content where useful for local UI.
- Modify `src/App.tsx`: add board-centric partner home/opportunity detail/action screens and admin board queues.
- Modify `src/App.css`: desktop dashboard layout, mobile app layout, board cards, queue/detail split, status chips, and responsive breakpoints.
- Modify tests:
  - `src/server/productionWorkflow.test.ts`
  - `src/server/httpApi.test.ts`
  - `src/client/apiClient.test.ts`
- Optional new file `src/services/boardWorkflow.ts`: only create if helper logic makes `productionWorkflow.ts` too large.

---

## Task 1: Board Domain and Runtime Workflow

**Files:**
- Modify: `src/server/productionWorkflow.ts`
- Modify: `src/types/domain.ts`
- Test: `src/server/productionWorkflow.test.ts`

- [ ] **Step 1: Add failing workflow tests**

Add tests covering these behaviors in `src/server/productionWorkflow.test.ts`:

```ts
it('lets an assigned partner list opportunities and create board items', () => {
  const runtime = createProductionRuntime()
  const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').session!
  const admin = runtime.adminSession
  const memo = createMemoForSession(runtime, partner, '성남시 공공건물 예비인증 상담. 예산 3억.')
  const shared = shareMemoForReview(runtime, partner, memo.id)
  const { opportunity } = convertMemoToOpportunityForAdmin(runtime, admin, shared.id, {
    localGovernment: '성남시',
    ownerDepartment: '시설과',
    contactPerson: '김담당',
    budgetRange: '3~5억',
    dealAmountKrw: 420000000,
  })

  expect(listOpportunitiesForPartner(runtime, partner)).toHaveLength(1)

  const boardMemo = createSalesMemoBoardItemForSession(runtime, partner, opportunity.id, {
    body: '고객이 원격검침 포함 가능 여부를 문의함',
    chips: ['ZEB', '예비인증', '담당자 확인'],
  })
  const support = createSupportRequestBoardItemForSession(runtime, partner, opportunity.id, {
    title: '원격검침 포함 지원 가능 여부',
    body: '고객에게 가능한 범위를 안내해야 합니다.',
    requestType: '기술 검토',
    requestedDueDate: '2026-07-01',
  })

  expect(boardMemo.type).toBe('sales_memo')
  expect(support.type).toBe('support_request')
  expect(listBoardItemsForOpportunity(runtime, partner, opportunity.id).map((item) => item.type)).toEqual(['support_request', 'sales_memo'])
})

it('hides partner board items from unassigned partners', () => {
  const runtime = createProductionRuntime()
  const assigned = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').session!
  const otherPartner = createPartnerForAdmin(runtime, runtime.adminSession, {
    partnerName: '다른 파트너',
    email: 'other@partner.co.kr',
    partnerType: '영업 파트너',
    status: 'approved',
    password: 'other-pass',
  })
  const other = loginApprovedPartner(runtime, otherPartner.email, 'other-pass').session!
  const memo = createMemoForSession(runtime, assigned, '성남시 예비인증')
  const shared = shareMemoForReview(runtime, assigned, memo.id)
  convertMemoToOpportunityForAdmin(runtime, runtime.adminSession, shared.id, {})

  expect(listOpportunitiesForPartner(runtime, other)).toEqual([])
})

it('lets admin answer a support request and update support status', () => {
  const runtime = createProductionRuntime()
  const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').session!
  const memo = shareMemoForReview(runtime, partner, createMemoForSession(runtime, partner, '국방부 시설 EMS 문의').id)
  const { opportunity } = convertMemoToOpportunityForAdmin(runtime, runtime.adminSession, memo.id, {})
  const request = createSupportRequestBoardItemForSession(runtime, partner, opportunity.id, {
    title: '자료 요청',
    body: '고객 설명자료가 필요합니다.',
    requestType: '자료 요청',
  })

  const response = createAdminResponseBoardItemForAdmin(runtime, runtime.adminSession, opportunity.id, {
    parentBoardItemId: request.id,
    body: '고객 설명용 자료를 자료실에 올렸습니다.',
  })
  const updated = changeSupportRequestStatusForAdmin(runtime, runtime.adminSession, request.id, '답변완료', '자료 안내 완료')

  expect(response.type).toBe('admin_response')
  expect(updated.supportStatus).toBe('답변완료')
})

it('progress result updates opportunity amount, stage, probability and close date', () => {
  const runtime = createProductionRuntime()
  const partner = loginApprovedPartner(runtime, 'partner@greenc.co.kr', 'thekie-partner').session!
  const memo = shareMemoForReview(runtime, partner, createMemoForSession(runtime, partner, '산업부 산하기관 상담').id)
  const { opportunity } = convertMemoToOpportunityForAdmin(runtime, runtime.adminSession, memo.id, {})

  createProgressResultBoardItemForSession(runtime, partner, opportunity.id, {
    resultStatus: '견적제출',
    amountKrw: 180000000,
    expectedCloseDate: '2026-08-30',
    winProbability: 70,
    body: '견적 제출 완료. 8월 말 결정 예정.',
  })

  const updated = runtime.opportunities.find((item) => item.id === opportunity.id)!
  expect(updated.stage).toBe('견적 준비')
  expect(updated.dealAmountKrw).toBe(180000000)
  expect(updated.expectedCloseDate).toBe('2026-08-30')
  expect(updated.winProbability).toBe(70)
})
```

- [ ] **Step 2: Run targeted test and verify it fails**

Run:

```bash
npm test -- src/server/productionWorkflow.test.ts
```

Expected: FAIL because the new board functions and types do not exist.

- [ ] **Step 3: Add board types and runtime storage**

In `src/server/productionWorkflow.ts`, add:

```ts
export type BoardItemType = 'sales_memo' | 'support_request' | 'progress_result' | 'material_notice' | 'status_change' | 'admin_response' | 'internal_note'
export type BoardItemVisibility = 'partner_visible' | 'admin_internal'
export type SupportRequestStatus = '접수' | '답변중' | '답변완료' | '보류'
export type ProgressResultStatus = '상담중' | '견적제출' | '수주' | '실패' | '보류'

export type BoardItemRecord = {
  id: number
  opportunityId: number
  partnerId?: number
  partnerName?: string
  type: BoardItemType
  visibility: BoardItemVisibility
  title: string
  body: string
  chips: string[]
  requestType?: '자료 요청' | '기술 검토' | '견적 방향' | '제안서 방향' | '동행 미팅' | '기타'
  requestedDueDate?: string
  supportStatus?: SupportRequestStatus
  resultStatus?: ProgressResultStatus
  amountKrw?: number
  expectedCloseDate?: string
  winProbability?: number
  parentBoardItemId?: number
  createdBy: number
  createdByRole: SessionRole
  createdAt: string
  updatedAt: string
}
```

Add `boardItems: BoardItemRecord[]` to `ProductionRuntime` and initialize it to `[]` in `createProductionRuntime`.

Extend `AuditLogItem['targetType']` with `'board_item'`.

- [ ] **Step 4: Add partner access helpers and board creation functions**

In `src/server/productionWorkflow.ts`, implement:

```ts
export function listOpportunitiesForPartner(runtime: ProductionRuntime, session: RuntimeSession): OpportunityRecord[] {
  assertPartner(session)
  return runtime.opportunities
    .filter((item) => item.assignedPartnerIds.includes(session.partnerId!))
    .slice()
    .reverse()
}

export function getOpportunityForPartner(runtime: ProductionRuntime, session: RuntimeSession, opportunityId: number): OpportunityRecord {
  assertPartner(session)
  const opportunity = runtime.opportunities.find((item) => item.id === opportunityId)
  if (!opportunity || !opportunity.assignedPartnerIds.includes(session.partnerId!)) {
    throw new Error('배정된 영업건만 확인할 수 있습니다.')
  }
  return opportunity
}

export function listBoardItemsForOpportunity(runtime: ProductionRuntime, session: RuntimeSession, opportunityId: number): BoardItemRecord[] {
  const opportunity = session.role === 'admin'
    ? runtime.opportunities.find((item) => item.id === opportunityId)
    : getOpportunityForPartner(runtime, session, opportunityId)
  if (!opportunity) throw new Error('영업건을 찾을 수 없습니다.')
  return runtime.boardItems
    .filter((item) => item.opportunityId === opportunityId)
    .filter((item) => session.role === 'admin' || item.visibility === 'partner_visible')
    .slice()
    .reverse()
}
```

Add the creation/update functions named in the tests. Use `clampMoney` and `clampProbability` for result values. On progress result, map statuses:

```ts
const progressStageMap: Record<ProgressResultStatus, OpportunityRecord['stage']> = {
  상담중: '상담 예정',
  견적제출: '견적 준비',
  수주: '계약',
  실패: '실패',
  보류: '보류',
}
```

- [ ] **Step 5: Run tests**

Run:

```bash
npm test -- src/server/productionWorkflow.test.ts
```

Expected: PASS.

---

## Task 2: Board HTTP API and Client Methods

**Files:**
- Modify: `src/server/httpApi.ts`
- Modify: `src/client/apiClient.ts`
- Test: `src/server/httpApi.test.ts`
- Test: `src/client/apiClient.test.ts`

- [ ] **Step 1: Add failing API tests**

Add route tests that log in a partner/admin, create or convert an opportunity, call:

```ts
GET /api/opportunities
GET /api/opportunities/:id/board-items
POST /api/opportunities/:id/memos
POST /api/opportunities/:id/support-requests
POST /api/opportunities/:id/progress-results
POST /api/admin/opportunities/:id/responses
PATCH /api/admin/board-items/:id/status
```

Expected assertions:

- Partner only sees assigned opportunities.
- Partner board item routes reject unassigned opportunities.
- Admin responses are visible to partner when `partner_visible`.
- Status patch changes support request status.

- [ ] **Step 2: Run API tests and verify failure**

Run:

```bash
npm test -- src/server/httpApi.test.ts src/client/apiClient.test.ts
```

Expected: FAIL because routes/client methods do not exist.

- [ ] **Step 3: Add routes**

Import the new workflow functions in `src/server/httpApi.ts`.

Add partner routes after the current `/api/partner/profile` and memo routes:

```ts
if (request.method === 'GET' && path === '/api/opportunities') {
  const session = requireSession(runtime, request)
  return json(listOpportunitiesForPartner(runtime, session))
}
```

Add regex routes for opportunity board items and POST actions.

Add admin routes near admin opportunity routes:

```ts
const adminBoardStatusMatch = path.match(/^\/api\/admin\/board-items\/(\d+)\/status$/)
```

Parse request body fields with explicit defaults and string checks.

- [ ] **Step 4: Add client methods**

In `src/client/apiClient.ts`, import `BoardItemRecord`, `SupportRequestStatus`, and add:

```ts
listPartnerOpportunities(token: string) {
  return requestJson<OpportunityRecord[]>('/api/opportunities', { token })
},
listOpportunityBoardItems(token: string, opportunityId: number) {
  return requestJson<BoardItemRecord[]>(`/api/opportunities/${opportunityId}/board-items`, { token })
},
createOpportunityMemo(token: string, opportunityId: number, input: { body: string; chips?: string[] }) {
  return requestJson<BoardItemRecord>(`/api/opportunities/${opportunityId}/memos`, { token, body: input })
},
createOpportunitySupportRequest(token: string, opportunityId: number, input: { title: string; body: string; requestType?: string; requestedDueDate?: string }) {
  return requestJson<BoardItemRecord>(`/api/opportunities/${opportunityId}/support-requests`, { token, body: input })
},
createOpportunityProgressResult(token: string, opportunityId: number, input: { resultStatus: string; amountKrw?: number; expectedCloseDate?: string; winProbability?: number; body: string }) {
  return requestJson<BoardItemRecord>(`/api/opportunities/${opportunityId}/progress-results`, { token, body: input })
},
createAdminBoardResponse(token: string, opportunityId: number, input: { parentBoardItemId?: number; body: string; visibility?: string }) {
  return requestJson<BoardItemRecord>(`/api/admin/opportunities/${opportunityId}/responses`, { token, body: input })
},
changeBoardItemStatus(token: string, boardItemId: number, status: SupportRequestStatus, internalNote = '') {
  return requestJson<BoardItemRecord>(`/api/admin/board-items/${boardItemId}/status`, { method: 'PATCH', token, body: { status, internalNote } })
},
```

- [ ] **Step 5: Run API/client tests**

Run:

```bash
npm test -- src/server/httpApi.test.ts src/client/apiClient.test.ts
```

Expected: PASS.

---

## Task 3: Partner Board UI

**Files:**
- Modify: `src/types/domain.ts`
- Modify: `src/App.tsx`
- Modify: `src/App.css`

- [ ] **Step 1: Extend partner views**

In `src/types/domain.ts`, change:

```ts
export type PartnerView = 'home' | 'memo' | 'zeb' | 'materials' | 'alerts' | 'my'
```

to include:

```ts
export type PartnerView = 'home' | 'opportunities' | 'opportunityDetail' | 'memoAction' | 'supportAction' | 'progressAction' | 'memo' | 'zeb' | 'materials' | 'alerts' | 'my'
```

- [ ] **Step 2: Add app state and loaders**

In `src/App.tsx`, add state:

```ts
const [partnerOpportunities, setPartnerOpportunities] = useState<OpportunityRecord[]>([])
const [selectedOpportunityId, setSelectedOpportunityId] = useState<number | null>(null)
const [opportunityBoardItems, setOpportunityBoardItems] = useState<BoardItemRecord[]>([])
```

Add `refreshPartnerOpportunities`, `openOpportunity`, and `refreshOpportunityBoardItems` using the new client methods.

- [ ] **Step 3: Replace partner home content with board status**

Update `PartnerHome` props to receive opportunities and board-ish counts. Home shows:

- 내 배정 영업건
- THEKIE 답변/확인필요
- 실적공유 필요
- 마감임박
- recent opportunity cards

Keep search secondary. Do not restore the large central search+quick memo pair.

- [ ] **Step 4: Add dedicated partner screens**

Create React functions in `src/App.tsx`:

- `PartnerOpportunityList`
- `PartnerOpportunityDetail`
- `OpportunityMemoAction`
- `OpportunitySupportAction`
- `OpportunityProgressAction`
- `BoardTimeline`

Rules:

- Detail screen is read-first.
- Action screens contain direct inputs.
- Chips are helpers, not replacements for textareas.
- `THEKIE에 지원 요청` and `진행 결과 입력` are separate destinations.

- [ ] **Step 5: Add CSS**

In `src/App.css`, add:

- `.partner-shell`
- `.partner-dashboard`
- `.board-status-grid`
- `.opportunity-card-list`
- `.opportunity-detail-layout`
- `.board-timeline`
- `.action-form-screen`

Breakpoints:

- Desktop: dashboard width, two-column detail/timeline.
- Tablet: two-column list/detail when possible.
- Mobile: app-like single column with sticky/bottom navigation.

---

## Task 4: Admin Board Queue UI

**Files:**
- Modify: `src/types/domain.ts`
- Modify: `src/App.tsx`
- Modify: `src/App.css`

- [ ] **Step 1: Add admin board view if needed**

Extend `AdminView` with `board` if the current `dashboard/sharedMemo/opportunity` split cannot show a unified queue cleanly.

- [ ] **Step 2: Add admin queue data composition**

In `AdminDashboard`, compose a queue preview from:

- shared memos
- partner requests
- opportunities
- support board items
- progress result board items
- materials/notices

The dashboard shows previews only. It does not become a mega form.

- [ ] **Step 3: Add board queue component**

Create reusable components in `src/App.tsx`:

- `AdminBoardQueue`
- `AdminBoardRow`
- `AdminBoardDetail`
- `BoardStatusControls`

Use dense desktop rows and mobile cards.

- [ ] **Step 4: Add admin response/status actions**

Admin opportunity detail or board detail can:

- respond to support request
- change support status
- view progress result
- reflect amount/date/probability
- mark item complete or 보류

- [ ] **Step 5: Add CSS**

In `src/App.css`, add:

- `.admin-board-layout`
- `.admin-board-list`
- `.admin-board-row`
- `.admin-board-detail`
- `.board-filter-row`
- mobile card overrides for admin tables.

---

## Task 5: Responsive Shell and Supaplate-Inspired Polish

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.css`

- [ ] **Step 1: Replace phone-only partner shell**

The current partner UI should not stay centered as a 420px phone on desktop. Keep mobile app behavior at `<=520px`, but use wider dashboard layouts above tablet width.

- [ ] **Step 2: Borrow Supaplate patterns without copying MDX storage**

Adapt:

- category badges
- list/detail rhythm
- dashboard sidebar feeling
- content typography for 자료/공지 details

Do not copy:

- public blog route assumptions
- image-first square blog cards
- filesystem MDX storage
- SEO/OG routes.

- [ ] **Step 3: Run visual QA**

Use browser automation or screenshots at:

```text
390x844
430x932
768x1024
1280x900
1440x1000
```

Pass criteria:

- Mobile partner feels like an app.
- Desktop partner feels like a dashboard.
- Admin desktop scans as an operations dashboard.
- Tables do not collapse into unreadable vertical text.
- Support request and progress result are visually separate flows.

---

## Task 6: Full Verification

**Files:**
- Review all changed files.

- [ ] **Step 1: Run full tests**

Run:

```bash
npm test
npm run build
```

Expected: PASS.

- [ ] **Step 2: Manual browser flows**

Verify:

- Partner login.
- Partner sees assigned opportunities.
- Partner opens an opportunity.
- Partner creates memo board item.
- Partner submits THEKIE support request.
- Admin answers support request.
- Partner sees admin response.
- Partner submits progress result.
- Admin sees reflected amount/date/probability.
- Admin can publish/unpublish 자료/공지.

- [ ] **Step 3: Final review**

Check:

- No generic news-first wording.
- AI/ZEB calculation is not the main flow.
- Board queue is the center of the experience.
- No crowded single-screen forms.
- Partner authorization uses assigned partner IDs.

