import { materials as seedMaterials, memos as seedMemos, news as seedNews } from '../data/mockData'
import {
  changeSupportRequestStatusForAdmin,
  convertMemoToOpportunityForAdmin,
  createAdminResponseBoardItemForAdmin,
  createProgressResultBoardItemForSession,
  createProductionRuntime,
  createSalesMemoBoardItemForSession,
  createSupportRequestBoardItemForSession,
  type ProductionRuntime,
  type RuntimeSession,
} from './productionWorkflow'

export function createSeededProductionRuntime(): ProductionRuntime {
  const runtime = createProductionRuntime()
  runtime.memos = seedMemos.map((memo) => ({
    ...memo,
    partnerId: seedPartnerIdByName(memo.partner),
    comments: memo.comments.map((comment) => ({ ...comment })),
    attachments: [...memo.attachments],
    tags: [...memo.tags],
  }))
  runtime.materials = seedMaterials.map((material) => ({ ...material }))
  runtime.news = seedNews.map((item) => ({ ...item }))
  seedOpportunityBoardFlow(runtime)
  return runtime
}

export function cloneProductionRuntime(runtime: ProductionRuntime): ProductionRuntime {
  return structuredClone(runtime)
}

function seedPartnerIdByName(partnerName: string) {
  if (partnerName === '그린컨설팅') return 1
  return undefined
}

function seedOpportunityBoardFlow(runtime: ProductionRuntime) {
  const partnerSession: RuntimeSession = {
    id: 'seed-partner-session-1',
    role: 'partner',
    accountId: 1,
    partnerId: 1,
    email: 'partner@greenc.co.kr',
  }

  const memo = runtime.memos.find((item) => item.id === 1)
  if (!memo) return

  const { opportunity } = convertMemoToOpportunityForAdmin(runtime, runtime.adminSession, memo.id, {
    priority: '높음',
    localGovernment: '성남시',
    ownerDepartment: '시설관리과',
    contactPerson: '김현장 주무관',
    certificationType: '해당없음',
    budgetRange: '3억~5억',
    procurementChannel: '조달청',
    ministry: '지자체',
    bidStatus: '입찰 전',
    registeredAt: '2026-06-18',
    projectStartDate: '2026-07-10',
    projectEndDate: '2026-11-30',
    expectedCloseDate: '2026-07-05',
    dealAmountKrw: 420000000,
    winProbability: 62,
    internalNote: '전기요금 절감 상담에서 EMS/스마트미터 제안으로 전환 가능성이 높은 건.',
  })

  createSalesMemoBoardItemForSession(runtime, partnerSession, opportunity.id, {
    title: '첫 미팅 메모',
    body: '담당자는 전기요금 절감과 설비별 사용량 확인을 먼저 원함. 분전반 사진과 최근 12개월 고지서를 다음 미팅 전에 받기로 했습니다.',
    chips: ['담당자 반응', '자료 요청 예정', '예산 확인'],
  })

  const request = createSupportRequestBoardItemForSession(runtime, partnerSession, opportunity.id, {
    title: '고객 설명용 EMS 자료 요청',
    body: '다음 주 담당자 미팅에서 보여줄 수 있는 EMS/스마트미터 한 장 요약과 예상 관제 포인트 설명 자료가 필요합니다.',
    requestType: '자료 요청',
    requestedDueDate: '2026-06-26',
  })

  createAdminResponseBoardItemForAdmin(runtime, runtime.adminSession, opportunity.id, {
    parentBoardItemId: request.id,
    body: '고객 설명용 자료와 현장 확인 질문지를 자료실 상단에 올려두었습니다. 고지서 12개월, 주요 설비 목록, 분전반 사진 3장을 먼저 확보해주세요.',
  })

  changeSupportRequestStatusForAdmin(runtime, runtime.adminSession, request.id, '답변중', '자료실 링크 안내 완료. 회신 후 담당자 미팅 결과 확인 필요.')

  createProgressResultBoardItemForSession(runtime, partnerSession, opportunity.id, {
    resultStatus: '상담중',
    amountKrw: 420000000,
    expectedCloseDate: '2026-07-05',
    winProbability: 62,
    body: '입찰 전 단계로 확인. 담당부서는 7월 초 예산 범위 확정 후 조달 진행 가능성을 검토한다고 함.',
  })
}
