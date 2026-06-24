import type { AdminBoardInboxItem } from '../types/productionContracts'
import { buildAdminAgentEscalations } from './adminResponseAgents'
import type { AdminPartnerPerformanceReport } from './adminPartnerPerformance'

export type AdminAgentBriefingAction = {
  label: string
  source: string
  detail: string
  tone: 'danger' | 'warning' | 'info' | 'muted'
}

export type AdminAgentDailyBriefing = {
  title: string
  summary: string
  actions: AdminAgentBriefingAction[]
}

export function buildAdminAgentDailyBriefing(
  boardItems: AdminBoardInboxItem[],
  partnerReports: AdminPartnerPerformanceReport[],
  performanceOpportunityCount: number,
  workDate = new Date().toISOString().slice(0, 10),
): AdminAgentDailyBriefing {
  const escalations = buildAdminAgentEscalations(boardItems, workDate)
  const partnerCandidates = partnerReports.filter((report) => report.recommendedType !== report.currentType || report.score <= 35)
  const actions: AdminAgentBriefingAction[] = [
    ...escalations.slice(0, 2).map((item) => ({
      label: item.actionLabel,
      source: '보드 대응',
      detail: `${item.title} · ${item.message}`,
      tone: item.severity === 'critical' ? 'danger' as const : 'warning' as const,
    })),
    ...partnerCandidates.slice(0, 2).map((report) => ({
      label: report.actionLabel,
      source: '파트너 관리',
      detail: `${report.partnerName} · ${report.summary}`,
      tone: report.score <= 35 ? 'warning' as const : 'info' as const,
    })),
    ...(performanceOpportunityCount > 0 ? [{
      label: '실적 공유 검토',
      source: '영업기회',
      detail: `파트너가 공유한 결과 ${performanceOpportunityCount}건을 파이프라인에 반영합니다.`,
      tone: 'info' as const,
    }] : []),
  ]

  return {
    title: '오늘의 에이전트 브리핑',
    summary: `긴급 대응 ${escalations.length}건 · 파트너 후보 ${partnerCandidates.length}건 · 실적 공유 ${performanceOpportunityCount}건`,
    actions: actions.length ? actions : [{
      label: '신규 요청 대기',
      source: '운영 상태',
      detail: '현재 즉시 처리할 에이전트 업무가 없습니다.',
      tone: 'muted',
    }],
  }
}
