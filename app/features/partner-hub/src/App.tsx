import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import {
  Archive,
  Bell,
  BookOpenCheck,
  Boxes,
  Calculator,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Database,
  FileCheck2,
  FileText,
  Gauge,
  History,
  Home,
  KeyRound,
  LayoutDashboard,
  LockKeyhole,
  Mail,
  MessageSquareText,
  Paperclip,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react'
import {
  dataModels,
  launchChecks,
  alerts as seedAlerts,
  openSourceRefs,
  securityPolicies,
  statusFlows,
  zebCase,
} from './data/mockData'
import { demoRuntime } from './client/demoApi'
import { buildAdminBoardInboxWorkSignals, countAdminBoardInboxDueStates, countAdminBoardInboxOpenWork, filterAdminBoardInboxEscalations, filterAdminBoardInboxItems, sortAdminBoardInboxItems, type AdminBoardInboxDueFilter, type AdminBoardInboxSortMode, type AdminBoardInboxStatusFilter } from './client/adminBoardInboxFilters'
import { adminAgentProfiles, buildAdminAgentActionLog, buildAdminAgentEscalationBadge, buildAdminAgentEscalationBriefing, buildAdminAgentEscalations, buildAdminAgentHandoffNote, buildAdminBoardInboxTriagePlan, buildAdminBoardResponseCommand, buildAdminResponseQualityCheck, buildAdminResponseQualityPatch, buildAdminSupportRequestStatusPlan, filterAdminBoardInboxItemsByAgent, recommendAdminResponseAgent, summarizeAdminAgentOperations, summarizeAdminResponseAgentWorkloads } from './client/adminResponseAgents'
import { buildAdminResponseActionPack, buildAdminResponseDraft } from './client/adminResponseDrafts'
import { buildPartnerSalesMemoComposer, buildPartnerSupportRequestComposer, buildProgressResultAgentCheck, buildSalesMemoAgentCheck, buildSupportRequestAgentGuide, buildSupportRequestClassification, buildSupportRequestCompletenessCheck, buildSupportRequestDueSuggestion, progressResultTemplate, salesMemoTemplates, supportRequestTemplate } from './client/partnerActionTemplates'
import { countPendingOpportunityAlerts, filterPartnerAlerts, partnerAlertFilters, sortPartnerAlerts, type PartnerAlertFilter } from './client/partnerAlerts'
import { filterPartnerBoardItems, partnerBoardFilters, type PartnerBoardFilter } from './client/partnerBoardFilters'
import { findUnacknowledgedAdminResponses } from './client/partnerBoardTimeline'
import { buildReviewFileInput, validateReviewFiles, type RejectedFile } from './client/fileSelection'
import { buildAdminAgentDailyBriefing } from './client/adminAgentBriefing'
import { buildAdminPartnerPerformanceReports } from './client/adminPartnerPerformance'
import { runtimeApiClient } from './client/runtimeClient'
import type { AdminOpportunityCreateInput } from './client/apiClient'
import { filterPartnerOpportunities, partnerOpportunityFilters, type PartnerOpportunityFilter } from './client/partnerOpportunityFilters'
import { clearSession, loadSession, saveSession } from './client/sessionStore'
import type { AdminView, AlertItem, AppMode, MaterialItem, Memo, MemoStatus, NewsItem, PartnerView } from './types/domain'
import type { AdminBoardInboxItem, AdminPartnerAccount, AdminZebCaseView, AuditLogItem, BoardItemRecord, BoardItemVisibility, EmailOutboxItem, InternalMemoNote, OpportunityRecord, PartnerAccount, PartnerOpportunityBoardSummary, PartnerProfileSummary, PartnerRequestKind, PartnerRequestRecord, PartnerZebResult, ProgressResultStatus, ReviewFile, SupportRequestStatus, SupportRequestType } from './server/productionWorkflow'
import type { RuntimeDoctorReport } from './types/runtimeDoctor'
import './App.css'

function App() {
  const initialSession = useMemo(() => loadSession(typeof window === 'undefined' ? undefined : window.localStorage), [])
  const [mode, setMode] = useState<AppMode>(initialSession?.role === 'admin' ? 'admin' : initialSession ? 'partner' : 'login')
  const [partnerView, setPartnerView] = useState<PartnerView>('home')
  const [partnerOpportunityFilter, setPartnerOpportunityFilter] = useState<PartnerOpportunityFilter>('전체')
  const [adminView, setAdminView] = useState<AdminView>('dashboard')
  const [selectedMemoId, setSelectedMemoId] = useState(1)
  const [partnerToken, setPartnerToken] = useState(initialSession?.role === 'partner' ? initialSession.token : '')
  const [adminToken, setAdminToken] = useState(initialSession?.role === 'admin' ? initialSession.token : '')
  const [partnerName, setPartnerName] = useState(initialSession?.role === 'partner' ? initialSession.partnerName ?? '승인 파트너' : '승인 파트너')
  const [adminName, setAdminName] = useState(initialSession?.role === 'admin' ? initialSession.adminName ?? 'THEKIE 운영팀' : 'THEKIE 운영팀')
  const [memoList, setMemoList] = useState<Memo[]>(() => demoRuntime.memos.map(cloneMemo))
  const [materialList, setMaterialList] = useState<MaterialItem[]>(() => demoRuntime.materials.map((item) => ({ ...item })))
  const [newsList, setNewsList] = useState<NewsItem[]>(() => demoRuntime.news.map((item) => ({ ...item })))
  const [alertList, setAlertList] = useState<AlertItem[]>(seedAlerts)
  const [adminZebCases, setAdminZebCases] = useState<AdminZebCaseView[]>([])
  const [opportunities, setOpportunities] = useState<OpportunityRecord[]>([])
  const [partnerOpportunities, setPartnerOpportunities] = useState<OpportunityRecord[]>([])
  const [partnerBoardSummaries, setPartnerBoardSummaries] = useState<Record<number, PartnerOpportunityBoardSummary>>({})
  const [selectedOpportunityId, setSelectedOpportunityId] = useState(0)
  const [opportunityBoardItems, setOpportunityBoardItems] = useState<BoardItemRecord[]>([])
  const [partnerAccounts, setPartnerAccounts] = useState<AdminPartnerAccount[]>([])
  const [partnerProfile, setPartnerProfile] = useState<PartnerProfileSummary | null>(null)
  const [partnerRequests, setPartnerRequests] = useState<PartnerRequestRecord[]>([])
  const [adminBoardInbox, setAdminBoardInbox] = useState<AdminBoardInboxItem[]>([])
  const [internalMemoNotes, setInternalMemoNotes] = useState<InternalMemoNote[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([])
  const [emailOutboxItems, setEmailOutboxItems] = useState<EmailOutboxItem[]>([])
  const [emailDispatchSummary, setEmailDispatchSummary] = useState<{ sent: number; failed: number } | null>(null)
  const [runtimeDoctor, setRuntimeDoctor] = useState<RuntimeDoctorReport | null>(null)

  const selectedMemo = useMemo(() => memoList.find((memo) => memo.id === selectedMemoId) ?? memoList[0], [memoList, selectedMemoId])
  const selectedOpportunity = useMemo(() => partnerOpportunities.find((opportunity) => opportunity.id === selectedOpportunityId) ?? partnerOpportunities[0], [partnerOpportunities, selectedOpportunityId])
  const pendingOpportunityAlertCount = countPendingOpportunityAlerts(alertList)

  const addAlert = (alert: AlertItem) => setAlertList((current) => [alert, ...current])

  const markAlertRead = (targetAlert: AlertItem) => {
    setAlertList((current) => current.map((alert) => (alert === targetAlert ? { ...alert, read: true } : alert)))
  }

  const updateMemo = (memo: Memo) => {
    setMemoList((current) => current.map((item) => (item.id === memo.id ? memo : item)))
    setSelectedMemoId(memo.id)
  }

  const createMemo = async (body: string) => {
    const memo = await runtimeApiClient.createMemo(partnerToken, body)
    setMemoList((current) => [memo, ...current])
    setSelectedMemoId(memo.id)
    setPartnerView('memo')
  }

  const editMemo = async (memo: Memo, body: string) => {
    const updated = await runtimeApiClient.updateMemo(partnerToken, memo.id, body)
    updateMemo(updated)
    addAlert({
      title: '메모 수정',
      body: `${updated.title} 메모가 저장되었습니다.`,
      meta: `버전 ${updated.versions.length}`,
    })
  }

  const shareMemo = async (memo: Memo) => {
    const sharedMemo = await runtimeApiClient.shareMemo(partnerToken, memo.id)
    updateMemo(sharedMemo)
    addAlert({
      title: 'THEKIE 공유 접수',
      body: `${sharedMemo.title} 메모가 접수되었습니다.`,
      meta: 'API 처리 + 이메일 outbox 적재',
    })
  }

  const addMemoComment = async (memo: Memo, body: string, role: 'partner' | 'admin' = 'partner') => {
    const token = role === 'admin' ? adminToken : partnerToken
    const updatedMemo = await runtimeApiClient.addMemoComment(token, memo.id, body, role === 'admin' ? '관리자 화면에서 작성' : '')
    updateMemo(updatedMemo)
    addAlert({
      title: role === 'admin' ? '관리자 댓글' : '파트너 댓글',
      body,
      meta: 'API 처리 + 이메일 outbox 적재',
    })
  }

  const changeMemoStatus = async (memo: Memo, status: MemoStatus) => {
    const updatedMemo = await runtimeApiClient.changeMemoStatus(adminToken, memo.id, status, '관리자 화면에서 상태 변경')
    updateMemo(updatedMemo)
    addAlert({
      title: '메모 상태 변경',
      body: `${memo.title} 상태가 ${status}(으)로 변경되었습니다.`,
      meta: 'API 처리 + 이메일 outbox 적재',
    })
  }

  const refreshInternalMemoNotes = async (memoId = selectedMemoId) => {
    if (!adminToken || !memoId) return
    const notes = await runtimeApiClient.listInternalMemoNotes(adminToken, memoId)
    setInternalMemoNotes(notes)
  }

  const selectAdminMemo = (memoId: number) => {
    setSelectedMemoId(memoId)
    void refreshInternalMemoNotes(memoId)
  }

  const createInternalMemoNote = async (memo: Memo, body: string) => {
    const note = await runtimeApiClient.createInternalMemoNote(adminToken, memo.id, body)
    setInternalMemoNotes((current) => [note, ...current.filter((item) => item.id !== note.id)])
    addAlert({
      title: '내부 메모 저장',
      body: `${memo.title} 내부 메모가 저장되었습니다.`,
      meta: '파트너 비공개',
    })
  }

  const refreshAdminZebCases = async () => {
    if (!adminToken) return
    const cases = await runtimeApiClient.listAdminZebCases(adminToken)
    setAdminZebCases(cases)
  }

  const refreshAuditLogs = async () => {
    if (!adminToken) return
    const logs = await runtimeApiClient.listAuditLogs(adminToken, 20)
    setAuditLogs(logs)
  }

  const refreshEmailOutbox = async () => {
    if (!adminToken) return
    const outbox = await runtimeApiClient.listEmailOutbox(adminToken, 20)
    setEmailOutboxItems(outbox)
  }

  const refreshRuntimeDoctor = async () => {
    if (!adminToken) return
    const report = await runtimeApiClient.getRuntimeDoctor(adminToken)
    setRuntimeDoctor(report)
  }

  const refreshOpportunities = async (token = adminToken) => {
    if (!token) return
    const nextOpportunities = await runtimeApiClient.listOpportunities(token)
    setOpportunities(nextOpportunities)
  }

  const refreshPartnerOpportunities = async (token = partnerToken) => {
    if (!token) return
    const [nextOpportunities, nextBoardSummaries] = await Promise.all([
      runtimeApiClient.listPartnerOpportunities(token),
      runtimeApiClient.listPartnerOpportunityBoardSummaries(token),
    ])
    setPartnerOpportunities(nextOpportunities)
    setPartnerBoardSummaries(Object.fromEntries(nextBoardSummaries.map((summary) => [summary.opportunityId, summary])))
    const nextSelectedId = selectedOpportunityId || nextOpportunities[0]?.id
    if (!selectedOpportunityId && nextSelectedId) {
      setSelectedOpportunityId(nextSelectedId)
    }
    if (partnerView === 'opportunityDetail' && nextSelectedId) {
      const nextBoardItems = await runtimeApiClient.listOpportunityBoardItems(token, nextSelectedId)
      setOpportunityBoardItems(nextBoardItems)
    }
  }

  const refreshOpportunityBoardItems = async (opportunityId = selectedOpportunityId, token = partnerToken) => {
    if (!token || !opportunityId) return
    const nextBoardItems = await runtimeApiClient.listOpportunityBoardItems(token, opportunityId)
    setOpportunityBoardItems(nextBoardItems)
  }

  const openOpportunity = async (opportunityId: number) => {
    if (!partnerToken) return
    const [opportunity, boardItems] = await Promise.all([
      runtimeApiClient.getPartnerOpportunity(partnerToken, opportunityId),
      runtimeApiClient.listOpportunityBoardItems(partnerToken, opportunityId),
    ])
    setPartnerOpportunities((current) => [opportunity, ...current.filter((item) => item.id !== opportunity.id)])
    setSelectedOpportunityId(opportunity.id)
    setOpportunityBoardItems(boardItems)
    openPartner('opportunityDetail')
  }

  const refreshPartnerAccounts = async () => {
    if (!adminToken) return
    const nextPartners = await runtimeApiClient.listPartners(adminToken)
    setPartnerAccounts(nextPartners)
  }

  const refreshPartnerRequests = async (token = adminToken) => {
    if (!token) return
    const nextRequests = await runtimeApiClient.listPartnerRequests(token)
    setPartnerRequests(nextRequests)
  }

  const refreshAdminBoardInbox = async (token = adminToken) => {
    if (!token) return
    const nextInbox = await runtimeApiClient.listAdminBoardInbox(token)
    setAdminBoardInbox(nextInbox)
  }

  const refreshPartnerProfile = async (token = partnerToken) => {
    if (!token) return
    const profile = await runtimeApiClient.getPartnerProfile(token)
    setPartnerProfile(profile)
  }

  const createOpportunityMemoAction = async (opportunityId: number, input: { title?: string; body: string; chips: string[] }) => {
    const item = await runtimeApiClient.createOpportunityMemo(partnerToken, opportunityId, input)
    setOpportunityBoardItems((current) => [item, ...current.filter((boardItem) => boardItem.id !== item.id)])
    await refreshPartnerOpportunities()
    addAlert({
      title: '영업 메모 저장',
      body: item.title,
      meta: '영업건 보드에 기록됨',
      action: { type: 'opportunity', opportunityId, label: '영업건 열기' },
    })
    setPartnerView('opportunityDetail')
  }

  const createOpportunitySupportAction = async (opportunityId: number, input: { title: string; body: string; requestType: SupportRequestType; requestedDueDate?: string }) => {
    const item = await runtimeApiClient.createOpportunitySupportRequest(partnerToken, opportunityId, input)
    setOpportunityBoardItems((current) => [item, ...current.filter((boardItem) => boardItem.id !== item.id)])
    await refreshPartnerOpportunities()
    addAlert({
      title: '지원 요청 접수',
      body: `${item.requestType ?? '지원 요청'} · ${item.title}`,
      meta: 'THEKIE 확인 대기',
      action: { type: 'opportunity', opportunityId, label: '요청 보기' },
    })
    setPartnerView('opportunityDetail')
  }

  const createOpportunityProgressAction = async (opportunityId: number, input: { resultStatus: ProgressResultStatus; amountKrw?: number; expectedCloseDate?: string; winProbability?: number; body: string }) => {
    const item = await runtimeApiClient.createOpportunityProgressResult(partnerToken, opportunityId, input)
    setOpportunityBoardItems((current) => [item, ...current.filter((boardItem) => boardItem.id !== item.id)])
    await refreshPartnerOpportunities()
    await refreshOpportunityBoardItems(opportunityId)
    if (adminToken) {
      await refreshOpportunities()
    }
    addAlert({
      title: '진행 결과 공유',
      body: item.title,
      meta: '영업건 상태 반영',
      action: { type: 'opportunity', opportunityId, label: '영업건 열기' },
    })
    setPartnerView('opportunityDetail')
  }

  const acknowledgeAdminResponse = async (opportunityId: number, boardItemId: number) => {
    const item = await runtimeApiClient.acknowledgeAdminResponse(partnerToken, opportunityId, boardItemId)
    setOpportunityBoardItems((current) => [item, ...current.filter((boardItem) => boardItem.id !== item.id)])
    addAlert({
      title: 'THEKIE 답변 확인',
      body: '확인 기록이 영업건 보드에 남았습니다.',
      meta: '관리자 타임라인 반영',
      action: { type: 'opportunity', opportunityId, label: '확인 기록 보기' },
    })
    await refreshOpportunityBoardItems(opportunityId)
    await refreshPartnerOpportunities()
    if (adminToken) {
      await refreshAdminBoardInbox()
    }
  }

  const listAdminOpportunityBoardItems = (opportunityId: number) => runtimeApiClient.listAdminOpportunityBoardItems(adminToken, opportunityId)

  const createAdminOpportunityResponse = async (opportunityId: number, input: { parentBoardItemId?: number; body: string; visibility?: BoardItemVisibility }) => {
    const item = await runtimeApiClient.createAdminBoardResponse(adminToken, opportunityId, input)
    const opportunity = opportunities.find((candidate) => candidate.id === opportunityId)
    if (item.visibility === 'partner_visible') {
      addAlert({
        title: 'THEKIE 답변 도착',
        body: opportunity ? `${opportunity.title}에 답변이 등록되었습니다.` : item.body,
        meta: '앱 알림 + 이메일 발송 대기',
        action: { type: 'opportunity', opportunityId, label: '답변 확인' },
      })
      if (partnerToken) {
        await refreshPartnerOpportunities()
      }
    }
    await refreshAdminBoardInbox()
  }

  const changeAdminBoardItemStatus = async (boardItemId: number, status: SupportRequestStatus, internalNote?: string) => {
    await runtimeApiClient.changeBoardItemStatus(adminToken, boardItemId, status, internalNote)
    await refreshAdminBoardInbox()
  }

  const createPartnerRequest = async (input: { kind: PartnerRequestKind; title: string; body: string; customerName?: string }) => {
    const request = await runtimeApiClient.createPartnerRequest(partnerToken, input)
    const memos = await runtimeApiClient.listMemos(partnerToken)
    setMemoList(memos.map(cloneMemo))
    setPartnerRequests((current) => [request, ...current.filter((item) => item.id !== request.id)])
    setSelectedMemoId(request.sourceMemoId)
    setPartnerView('memo')
    addAlert({
      title: '문의 접수',
      body: `${request.title} 문의가 THEKIE 검토 메모로 공유되었습니다.`,
      meta: '앱 알림 + 관리자 이메일 대기함 등록',
    })
  }

  const createPartnerAccount = async (input: Pick<PartnerAccount, 'partnerName' | 'email' | 'partnerType'>) => {
    const created = await runtimeApiClient.createPartner(adminToken, input)
    setPartnerAccounts((current) => [created, ...current])
    addAlert({
      title: '신규 파트너 등록',
      body: `${created.partnerName} 파트너가 ${partnerStatusLabel(created.status)} 상태로 등록되었습니다.`,
      meta: '관리자 파트너 운영',
    })
  }

  const updatePartnerAccount = async (partnerId: number, input: Partial<Pick<PartnerAccount, 'partnerType' | 'status'>>) => {
    const updated = await runtimeApiClient.updatePartner(adminToken, partnerId, input)
    setPartnerAccounts((current) => current.map((partner) => (partner.id === updated.id ? updated : partner)))
    addAlert({
      title: '파트너 정보 변경',
      body: `${updated.partnerName} · ${updated.partnerType} · ${partnerStatusLabel(updated.status)}`,
      meta: '관리자 파트너 운영',
    })
  }

  const resetPartnerPassword = async (partnerId: number) => {
    const result = await runtimeApiClient.resetPartnerPassword(adminToken, partnerId)
    setPartnerAccounts((current) => current.map((partner) => (partner.id === result.partner.id ? result.partner : partner)))
    await refreshEmailOutbox()
    addAlert({
      title: '임시 비밀번호 발급',
      body: `${result.partner.partnerName} 계정의 재설정 안내가 이메일 대기함에 등록되었습니다.`,
      meta: '관리자 파트너 운영',
    })
  }

  const convertMemoToOpportunity = async (memo: Memo) => {
    const opportunity = await runtimeApiClient.convertMemoToOpportunity(adminToken, memo.id, {
      priority: memo.status === '제안 준비' ? '높음' : '보통',
      internalNote: '공유 메모에서 관리자 전환',
    })
    setOpportunities((current) => [opportunity, ...current.filter((item) => item.id !== opportunity.id)])
    if (partnerToken) void refreshPartnerOpportunities(partnerToken)
    setAdminView('opportunity')
    addAlert({
      title: '영업기회 전환',
      body: `${memo.title} 메모가 ${opportunity.stage} 단계로 등록되었습니다.`,
      meta: '관리자 파이프라인',
    })
  }

  const updateOpportunity = async (opportunityId: number, input: Partial<Omit<OpportunityRecord, 'id' | 'sourceMemoId' | 'assignedPartnerIds' | 'partnerName' | 'partnerType' | 'title' | 'createdBy' | 'createdAt' | 'daysSinceRegistered'>>) => {
    const updated = await runtimeApiClient.updateOpportunity(adminToken, opportunityId, input)
    setOpportunities((current) => current.map((opportunity) => (opportunity.id === updated.id ? updated : opportunity)))
    addAlert({
      title: '영업기회 업데이트',
      body: `${updated.title} · ${updated.stage} · ${updated.priority}`,
      meta: '관리자 파이프라인',
    })
  }

  const createAdminOpportunity = async (input: AdminOpportunityCreateInput) => {
    const opportunity = await runtimeApiClient.createOpportunity(adminToken, input)
    setOpportunities((current) => [opportunity, ...current.filter((item) => item.id !== opportunity.id)])
    if (partnerToken) void refreshPartnerOpportunities(partnerToken)
    addAlert({
      title: '영업건 등록',
      body: `${opportunity.title} · ${opportunity.partnerName}`,
      meta: '관리자 파이프라인',
    })
  }

  const convertMemoToZebCase = async (memo: Memo) => {
    const zebCase = await runtimeApiClient.convertMemoToZebCase(adminToken, memo.id, {
      address: extractAddressHint(memo.body),
      buildingUse: extractBuildingUseHint(memo.body),
      buildingType: '기축 리모델링',
    })
    setAdminZebCases((current) => [zebCase, ...current.filter((item) => item.id !== zebCase.id)])
    setAdminView('adminZeb')
    addAlert({
      title: 'ZEB 검토 전환',
      body: `${memo.title} 메모가 ZEB 검토 케이스로 등록되었습니다.`,
      meta: `${zebCase.status} · 신뢰도 ${zebCase.confidence}점`,
    })
  }

  const refreshPublishedContent = async () => {
    const [nextMaterials, nextNews] = await Promise.all([
      runtimeApiClient.listMaterials(),
      runtimeApiClient.listNews(),
    ])
    setMaterialList(nextMaterials)
    setNewsList(nextNews)
  }

  const createMaterial = async (input: Omit<MaterialItem, 'id'>) => {
    const material = await runtimeApiClient.createMaterial(adminToken, input)
    setMaterialList((current) => [material, ...current])
    addAlert({
      title: '자료 등록',
      body: `${material.title} 자료가 ${material.published ? '발행' : '비공개'} 상태로 등록되었습니다.`,
      meta: '관리자 자료/공지',
    })
  }

  const updateMaterial = async (material: MaterialItem, input: Partial<Omit<MaterialItem, 'id'>>) => {
    const updated = await runtimeApiClient.updateMaterial(adminToken, material.id, input)
    setMaterialList((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    addAlert({
      title: '자료 수정',
      body: `${updated.title} 자료 내용이 갱신되었습니다.`,
      meta: updated.published ? '파트너 앱 노출중' : '비공개 자료',
    })
  }

  const createNews = async (input: Omit<NewsItem, 'id'>) => {
    const createdNews = await runtimeApiClient.createNews(adminToken, input)
    setNewsList((current) => [createdNews, ...current])
    addAlert({
      title: '공지/정책 등록',
      body: `${createdNews.title} 콘텐츠가 ${createdNews.published ? '발행' : '비공개'} 상태로 등록되었습니다.`,
      meta: '관리자 자료/공지',
    })
  }

  const updateNews = async (newsItem: NewsItem, input: Partial<Omit<NewsItem, 'id'>>) => {
    const updated = await runtimeApiClient.updateNews(adminToken, newsItem.id, input)
    setNewsList((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    addAlert({
      title: '공지/정책 수정',
      body: `${updated.title} 콘텐츠 내용이 갱신되었습니다.`,
      meta: updated.published ? '파트너 앱 노출중' : '비공개 콘텐츠',
    })
  }

  const toggleMaterialPublished = async (material: MaterialItem) => {
    const updated = await runtimeApiClient.setMaterialPublished(adminToken, material.id, !material.published)
    setMaterialList((current) => current.map((item) => (item.id === updated.id ? updated : item)))
  }

  const toggleNewsPublished = async (newsItem: NewsItem) => {
    const updated = await runtimeApiClient.setNewsPublished(adminToken, newsItem.id, !newsItem.published)
    setNewsList((current) => current.map((item) => (item.id === updated.id ? updated : item)))
  }

  const dispatchEmails = async () => {
    const summary = await runtimeApiClient.dispatchEmailOutbox(adminToken)
    setEmailDispatchSummary(summary)
    await refreshEmailOutbox()
    addAlert({
      title: '이메일 발송 처리',
      body: `성공 ${summary.sent}건, 실패 ${summary.failed}건`,
      meta: '관리자 이메일 outbox',
    })
  }

  const deleteReviewFile = async (file: ReviewFile) => {
    if (!window.confirm(`${file.fileName} 파일을 삭제할까요? 삭제 후 관리자 검토 목록에서 제거됩니다.`)) return
    await runtimeApiClient.deleteReviewFile(adminToken, file.id)
    await refreshAdminZebCases()
    addAlert({
      title: '검토 파일 삭제',
      body: `${file.fileName} 파일이 관리자 저장소에서 삭제되었습니다.`,
      meta: '파일 운영',
    })
  }

  const setReviewFileScanStatus = async (file: ReviewFile, scanStatus: ReviewFile['scanStatus']) => {
    const updated = await runtimeApiClient.setReviewFileScanStatus(adminToken, file.id, scanStatus, `admin-${scanStatus}`)
    setAdminZebCases((current) => current.map((zebCase) => ({
      ...zebCase,
      files: zebCase.files.map((item) => (item.id === updated.id ? updated : item)),
    })))
    addAlert({
      title: '파일 검사 상태 변경',
      body: `${updated.fileName} 파일이 ${scanLabel(updated.scanStatus)} 상태가 되었습니다.`,
      meta: '파일 운영',
    })
  }

  const downloadReviewFile = async (file: ReviewFile) => {
    const downloaded = await runtimeApiClient.downloadReviewFile(adminToken, file.id)
    const blob = new Blob([downloaded.content.slice().buffer], { type: downloaded.contentType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = downloaded.fileName
    link.click()
    URL.revokeObjectURL(url)
    addAlert({
      title: '검토 파일 다운로드',
      body: `${downloaded.fileName} 파일 다운로드를 시작했습니다.`,
      meta: '파일 운영',
    })
  }

  const openPartner = (view: PartnerView) => {
    if (!partnerToken) {
      setMode('login')
      return
    }
    setMode('partner')
    setPartnerView(view)
    if (view === 'opportunities') {
      void refreshPartnerOpportunities()
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openPartnerOpportunities = (filter: PartnerOpportunityFilter = '전체') => {
    setPartnerOpportunityFilter(filter)
    openPartner('opportunities')
  }

  const openAdmin = (view: AdminView = 'dashboard') => {
    if (!adminToken) {
      setAdminView(view)
      setMode('adminLogin')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setMode('admin')
    setAdminView(view)
    if (view === 'dashboard') {
      void refreshOpportunities()
      void refreshAdminBoardInbox()
    }
    if (view === 'adminZeb') {
      void refreshAdminZebCases()
    }
    if (view === 'settings') {
      void refreshAuditLogs()
      void refreshEmailOutbox()
      void refreshRuntimeDoctor()
    }
    if (view === 'opportunity') {
      void refreshOpportunities()
    }
    if (view === 'partners') {
      void refreshPartnerAccounts()
    }
    if (view === 'sharedMemo') {
      void refreshInternalMemoNotes()
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const logoutPartner = () => {
    clearSession(typeof window === 'undefined' ? undefined : window.localStorage)
    setPartnerToken('')
    setPartnerName('승인 파트너')
    setPartnerProfile(null)
    setPartnerOpportunities([])
    setPartnerBoardSummaries({})
    setSelectedOpportunityId(0)
    setOpportunityBoardItems([])
    setMode('login')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const logoutAdmin = () => {
    clearSession(typeof window === 'undefined' ? undefined : window.localStorage)
    setAdminToken('')
    setAdminName('THEKIE 운영팀')
    setMode(partnerToken ? 'partner' : 'login')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const loginPartner = async (email: string, password: string) => {
    const session = await runtimeApiClient.login(email, password)
    saveSession(typeof window === 'undefined' ? undefined : window.localStorage, session)
    setPartnerToken(session.token)
    setPartnerName(session.partnerName ?? '승인 파트너')
    const [memos, profile, assignedOpportunities] = await Promise.all([
      runtimeApiClient.listMemos(session.token),
      runtimeApiClient.getPartnerProfile(session.token),
      runtimeApiClient.listPartnerOpportunities(session.token),
    ])
    const boardSummaries = await runtimeApiClient.listPartnerOpportunityBoardSummaries(session.token)
    setMemoList(memos.map(cloneMemo))
    setPartnerProfile(profile)
    setPartnerOpportunities(assignedOpportunities)
    setPartnerBoardSummaries(Object.fromEntries(boardSummaries.map((summary) => [summary.opportunityId, summary])))
    setSelectedOpportunityId(assignedOpportunities[0]?.id ?? 0)
    setOpportunityBoardItems([])
    await refreshPublishedContent()
    setPartnerView('home')
    setMode('partner')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const loginAdmin = async (email: string, password: string) => {
    const session = await runtimeApiClient.loginAdmin(email, password)
    saveSession(typeof window === 'undefined' ? undefined : window.localStorage, session)
    setAdminToken(session.token)
    setAdminName(session.adminName ?? 'THEKIE 운영팀')
    const [requests, inbox, nextOpportunities] = await Promise.all([
      runtimeApiClient.listPartnerRequests(session.token),
      runtimeApiClient.listAdminBoardInbox(session.token),
      runtimeApiClient.listOpportunities(session.token),
    ])
    setPartnerRequests(requests)
    setAdminBoardInbox(inbox)
    setOpportunities(nextOpportunities)
    await refreshPublishedContent()
    setMode('admin')
    if (adminView === 'settings') {
      const report = await runtimeApiClient.getRuntimeDoctor(session.token)
      const outbox = await runtimeApiClient.listEmailOutbox(session.token, 20)
      setRuntimeDoctor(report)
      setEmailOutboxItems(outbox)
    }
    if (adminView === 'adminZeb') {
      const cases = await runtimeApiClient.listAdminZebCases(session.token)
      setAdminZebCases(cases)
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  useEffect(() => {
    if (!initialSession?.token) return

    let cancelled = false

    const validateStoredSession = async () => {
      try {
        const session = await runtimeApiClient.getSession(initialSession.token)
        if (cancelled) return

        saveSession(typeof window === 'undefined' ? undefined : window.localStorage, session)
        if (session.role === 'admin') {
          setAdminToken(session.token)
          setAdminName(session.adminName ?? 'THEKIE 운영팀')
          setMode('admin')
          const [requests, inbox, nextOpportunities] = await Promise.all([
            runtimeApiClient.listPartnerRequests(session.token),
            runtimeApiClient.listAdminBoardInbox(session.token),
            runtimeApiClient.listOpportunities(session.token),
            refreshPublishedContent(),
          ])
          if (!cancelled) {
            setPartnerRequests(requests)
            setAdminBoardInbox(inbox)
            setOpportunities(nextOpportunities)
          }
          return
        }

        setPartnerToken(session.token)
        setPartnerName(session.partnerName ?? '승인 파트너')
        const [memos, profile, assignedOpportunities] = await Promise.all([
          runtimeApiClient.listMemos(session.token),
          runtimeApiClient.getPartnerProfile(session.token),
          runtimeApiClient.listPartnerOpportunities(session.token),
          refreshPublishedContent(),
        ])
        const boardSummaries = await runtimeApiClient.listPartnerOpportunityBoardSummaries(session.token)
        if (!cancelled) {
          setMemoList(memos.map(cloneMemo))
          setPartnerProfile(profile)
          setPartnerOpportunities(assignedOpportunities)
          setPartnerBoardSummaries(Object.fromEntries(boardSummaries.map((summary) => [summary.opportunityId, summary])))
          setSelectedOpportunityId(assignedOpportunities[0]?.id ?? 0)
          setOpportunityBoardItems([])
          setMode('partner')
        }
      } catch {
        if (cancelled) return
        clearSession(typeof window === 'undefined' ? undefined : window.localStorage)
        setPartnerToken('')
        setAdminToken('')
        setPartnerName('승인 파트너')
        setAdminName('THEKIE 운영팀')
        setMode('login')
      }
    }

    void validateStoredSession()

    return () => {
      cancelled = true
    }
  }, [initialSession])

  if (mode === 'login') {
    return (
      <LoginScreen
        key="partner-login"
        title="승인 파트너 로그인"
        description="THEKIE가 승인한 파트너만 메모함, 영업기회 접수, 자료실을 사용할 수 있습니다."
        defaultEmail="partner@greenc.co.kr"
        defaultPassword="thekie-partner"
        helpText="계정 발급, 비밀번호 초기화, 파트너 승인 상태는 THEKIE 관리자에게 문의합니다."
        onLogin={loginPartner}
        secondaryAction={{ label: '관리자 로그인', onClick: () => setMode('adminLogin') }}
      />
    )
  }

  if (mode === 'adminLogin') {
    return (
      <LoginScreen
        key="admin-login"
        title="관리자 로그인"
        description="공유 메모, ZEB 계산 근거, 공사비, 관제점 추천은 관리자 계정으로만 접근합니다."
        defaultEmail="admin@thekie.co.kr"
        defaultPassword="thekie-admin"
        helpText="관리자 전체 권한으로 운영하며, 추후 세부 권한을 분리합니다."
        onLogin={loginAdmin}
      />
    )
  }

  if (mode === 'admin') {
    return <AdminApp active={adminView} setActive={setAdminView} memoList={memoList} selectedMemo={selectedMemo} setSelectedMemoId={selectAdminMemo} openPartner={openPartner} addMemoComment={addMemoComment} changeMemoStatus={changeMemoStatus} createInternalMemoNote={createInternalMemoNote} internalMemoNotes={internalMemoNotes} convertMemoToOpportunity={convertMemoToOpportunity} convertMemoToZebCase={convertMemoToZebCase} opportunities={opportunities} refreshOpportunities={refreshOpportunities} updateOpportunity={updateOpportunity} createOpportunity={createAdminOpportunity} listBoardItems={listAdminOpportunityBoardItems} createBoardResponse={createAdminOpportunityResponse} changeBoardItemStatus={changeAdminBoardItemStatus} adminBoardInbox={adminBoardInbox} refreshAdminBoardInbox={refreshAdminBoardInbox} partnerRequests={partnerRequests} refreshPartnerRequests={refreshPartnerRequests} partnerAccounts={partnerAccounts} refreshPartnerAccounts={refreshPartnerAccounts} createPartnerAccount={createPartnerAccount} updatePartnerAccount={updatePartnerAccount} resetPartnerPassword={resetPartnerPassword} adminZebCases={adminZebCases} refreshAdminZebCases={refreshAdminZebCases} setReviewFileScanStatus={setReviewFileScanStatus} downloadReviewFile={downloadReviewFile} deleteReviewFile={deleteReviewFile} adminName={adminName} logoutAdmin={logoutAdmin} materialList={materialList} newsList={newsList} createMaterial={createMaterial} updateMaterial={updateMaterial} createNews={createNews} updateNews={updateNews} toggleMaterialPublished={toggleMaterialPublished} toggleNewsPublished={toggleNewsPublished} dispatchEmails={dispatchEmails} emailDispatchSummary={emailDispatchSummary} emailOutboxItems={emailOutboxItems} refreshEmailOutbox={refreshEmailOutbox} auditLogs={auditLogs} refreshAuditLogs={refreshAuditLogs} runtimeDoctor={runtimeDoctor} refreshRuntimeDoctor={refreshRuntimeDoctor} />
  }

  return (
    <div className="phone-stage partner-shell">
      <div className="phone-app partner-app-frame">
        <PartnerHeader partnerName={partnerName} openPartner={openPartner} pendingAlertCount={pendingOpportunityAlertCount} />
        <main className="phone-main">
          {partnerView === 'home' && <PartnerHome memoList={memoList} newsList={newsList.filter((item) => item.published)} partnerOpportunities={partnerOpportunities} boardSummaries={partnerBoardSummaries} openPartner={openPartner} openPartnerOpportunities={openPartnerOpportunities} openOpportunity={(id) => { void openOpportunity(id) }} setSelectedMemoId={setSelectedMemoId} />}
          {partnerView === 'opportunities' && <PartnerOpportunityList opportunities={partnerOpportunities} boardSummaries={partnerBoardSummaries} initialFilter={partnerOpportunityFilter} openOpportunity={(id) => { void openOpportunity(id) }} />}
          {partnerView === 'opportunityDetail' && selectedOpportunity && <PartnerOpportunityDetail opportunity={selectedOpportunity} boardItems={opportunityBoardItems} openPartner={openPartner} acknowledgeAdminResponse={acknowledgeAdminResponse} />}
          {partnerView === 'memoAction' && selectedOpportunity && <OpportunityMemoAction opportunity={selectedOpportunity} createOpportunityMemoAction={createOpportunityMemoAction} openPartner={openPartner} />}
          {partnerView === 'supportAction' && selectedOpportunity && <OpportunitySupportAction opportunity={selectedOpportunity} createOpportunitySupportAction={createOpportunitySupportAction} openPartner={openPartner} />}
          {partnerView === 'progressAction' && selectedOpportunity && <OpportunityProgressAction opportunity={selectedOpportunity} createOpportunityProgressAction={createOpportunityProgressAction} openPartner={openPartner} />}
          {partnerView === 'memo' && <MemoInbox memoList={memoList} selectedMemo={selectedMemo} setSelectedMemoId={setSelectedMemoId} openPartner={openPartner} createMemo={createMemo} editMemo={editMemo} shareMemo={shareMemo} addMemoComment={addMemoComment} />}
          {partnerView === 'zeb' && <ZebReview partnerToken={partnerToken} addAlert={addAlert} refreshAdminZebCases={refreshAdminZebCases} openPartner={openPartner} />}
          {partnerView === 'materials' && <MaterialCenter materialList={materialList.filter((item) => item.published)} newsList={newsList.filter((item) => item.published)} />}
          {partnerView === 'alerts' && <AlertCenter alerts={alertList} openPartner={openPartner} openOpportunity={(id) => { void openOpportunity(id) }} markAlertRead={markAlertRead} />}
          {partnerView === 'my' && <MyPage profile={partnerProfile} refreshProfile={refreshPartnerProfile} createPartnerRequest={createPartnerRequest} openAdmin={openAdmin} logoutPartner={logoutPartner} openPartner={openPartner} />}
        </main>
        <PartnerTabs active={partnerView} openPartner={openPartner} />
      </div>
    </div>
  )
}

function LoginScreen({
  title,
  description,
  defaultEmail,
  defaultPassword,
  helpText,
  onLogin,
  secondaryAction,
}: {
  title: string
  description: string
  defaultEmail: string
  defaultPassword: string
  helpText: string
  onLogin: (email: string, password: string) => Promise<void>
  secondaryAction?: { label: string; onClick: () => void }
}) {
  const [email, setEmail] = useState(defaultEmail)
  const [password, setPassword] = useState(defaultPassword)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    setSubmitting(true)
    setError('')
    try {
      await onLogin(email, password)
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : '로그인에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-stage">
      <section className="login-card">
        <div className="login-brand">THEKIE</div>
        <h1>{title}</h1>
        <p>{description}</p>
        <label>이메일<input value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label>비밀번호<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void submit() }} /></label>
        {error && <p className="login-error">{error}</p>}
        <button type="button" onClick={() => { void submit() }} disabled={submitting}><LockKeyhole size={17} />{submitting ? '확인 중' : '로그인'}</button>
        {secondaryAction && <button type="button" className="login-secondary" onClick={secondaryAction.onClick}>{secondaryAction.label}</button>}
        <small>{helpText}</small>
      </section>
    </div>
  )
}

function cloneMemo(memo: Memo): Memo {
  const originalBody = memo.originalBody ?? memo.body
  const aiSummary = memo.aiSummary ?? `${memo.tags[0] ?? '고객소개'} 메모: ${memo.title}`
  const versions = memo.versions?.length
    ? memo.versions.map((version) => ({ ...version }))
    : [{
        version: 1,
        event: 'created' as const,
        actor: memo.partner,
        at: memo.date,
        body: originalBody,
        aiSummary,
      }]

  return {
    ...memo,
    originalBody,
    aiSummary,
    versions,
    sharedAt: memo.sharedAt ?? (memo.shared ? memo.changed : undefined),
    tags: [...memo.tags],
    attachments: [...memo.attachments],
    comments: memo.comments.map((comment) => ({ ...comment })),
  }
}

function PartnerHeader({ partnerName, openPartner, pendingAlertCount }: { partnerName: string; openPartner: (view: PartnerView) => void; pendingAlertCount: number }) {
  return (
    <header className="phone-header">
      <div>
        <span>마이 더키</span>
        <strong>{partnerName}</strong>
      </div>
      <div className="phone-header-actions">
        <button type="button" aria-label={`알림${pendingAlertCount > 0 ? ` ${pendingAlertCount}건` : ''}`} onClick={() => openPartner('alerts')}>
          <Bell size={19} />
          {pendingAlertCount > 0 && <span>{pendingAlertCount > 9 ? '9+' : pendingAlertCount}</span>}
        </button>
      </div>
    </header>
  )
}

function PartnerHome({
  memoList,
  newsList,
  partnerOpportunities,
  boardSummaries,
  openPartner,
  openPartnerOpportunities,
  openOpportunity,
  setSelectedMemoId,
}: {
  memoList: Memo[]
  newsList: NewsItem[]
  partnerOpportunities: OpportunityRecord[]
  boardSummaries: Record<number, PartnerOpportunityBoardSummary>
  openPartner: (view: PartnerView) => void
  openPartnerOpportunities: (filter?: PartnerOpportunityFilter) => void
  openOpportunity: (id: number) => void
  setSelectedMemoId: (id: number) => void
}) {
  const firstSharedMemo = memoList.find((memo) => memo.shared) ?? memoList[0]
  const needsAttentionCount = partnerOpportunities.reduce((total, opportunity) => total + (boardSummaries[opportunity.id]?.unacknowledgedAdminResponseCount ?? 0), 0)
  const dueSoonCount = partnerOpportunities.filter(isOpportunityDueSoon).length
  const progressShareCount = partnerOpportunities.filter((opportunity) => ['상담 예정', '견적 준비', '제안 진행'].includes(opportunity.stage)).length

  return (
    <div className="home-screen partner-board-home">
      <section className="board-home-hero">
        <div className="hero-line">
          <span>파트너 영업 보드</span>
          <button type="button" onClick={() => openPartnerOpportunities('전체')}>전체 영업건</button>
        </div>
        <h1>배정 영업건을 한곳에서 관리합니다</h1>
        <p>진행 메모, THEKIE 지원 요청, 수주/실패 결과를 영업건별 타임라인에 남깁니다.</p>
      </section>

      <section className="board-status-grid" aria-label="영업건 상태 요약">
        <button type="button" onClick={() => openPartnerOpportunities('전체')}><span>내 배정 영업건</span><strong>{partnerOpportunities.length}</strong></button>
        <button type="button" onClick={() => openPartnerOpportunities('답변 확인')}><span>답변/확인 필요</span><strong>{needsAttentionCount}</strong></button>
        <button type="button" onClick={() => openPartnerOpportunities('마감 임박')}><span>마감 임박</span><strong>{dueSoonCount}</strong></button>
        <button type="button" onClick={() => openPartnerOpportunities('결과 공유')}><span>실적 공유 필요</span><strong>{progressShareCount}</strong></button>
      </section>

      <section className="quick-actions">
        <button type="button" onClick={() => openPartnerOpportunities('전체')}>
          <span><ClipboardCheck size={21} /></span>
          <div><strong>영업건 보드</strong><small>배정 건과 진행 상태 확인</small></div>
          <ChevronRight size={18} />
        </button>
        <button type="button" onClick={() => openPartner('memo')}>
          <span><MessageSquareText size={21} /></span>
          <div><strong>메모함</strong><small>기존 공유 메모 확인</small></div>
          <ChevronRight size={18} />
        </button>
        <button type="button" onClick={() => openPartner('materials')}>
          <span><FileText size={21} /></span>
          <div><strong>자료실</strong><small>고객 설명용·파트너 필요용 자료</small></div>
          <ChevronRight size={18} />
        </button>
      </section>

      <section className="home-section">
        <SectionHead title="최근 배정 영업건" action="전체" onAction={() => openPartnerOpportunities('전체')} />
        <div className="opportunity-list compact">
          {partnerOpportunities.slice(0, 3).map((opportunity) => (
            <OpportunityCard key={opportunity.id} opportunity={opportunity} boardSummary={boardSummaries[opportunity.id]} onOpen={() => openOpportunity(opportunity.id)} />
          ))}
          {partnerOpportunities.length === 0 && <p className="empty-text">아직 배정된 영업건이 없습니다.</p>}
        </div>
      </section>

      <section className="home-section home-feed">
        <SectionHead title="최근 메모" action="전체" onAction={() => openPartner('memo')} />
        <button type="button" className="feed-memo" onClick={() => { setSelectedMemoId(firstSharedMemo.id); openPartner('memo') }}>
          <div>
            <strong>{firstSharedMemo.title}</strong>
            <small>{firstSharedMemo.date} · {firstSharedMemo.shared ? 'THEKIE 공유' : '내 메모'}</small>
          </div>
          <StatusPill status={firstSharedMemo.status} />
        </button>
        <div className="feed-news-head">
          <strong>공지·정책 트렌드</strong>
          <button type="button" onClick={() => openPartner('materials')}>더보기<ChevronRight size={14} /></button>
        </div>
        <div className="feed-news-list">
          {newsList.slice(0, 2).map((item) => (
            <article key={item.title}>
              <BookOpenCheck size={15} />
              <div><span>{item.meta}</span><strong>{item.title}</strong></div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function PartnerOpportunityList({ opportunities, boardSummaries, initialFilter, openOpportunity }: { opportunities: OpportunityRecord[]; boardSummaries: Record<number, PartnerOpportunityBoardSummary>; initialFilter: PartnerOpportunityFilter; openOpportunity: (id: number) => void }) {
  const [activeFilter, setActiveFilter] = useState<PartnerOpportunityFilter>(initialFilter)
  const filteredOpportunities = filterPartnerOpportunities(opportunities, boardSummaries, activeFilter)
    .sort(comparePartnerOpportunities)

  return (
    <div className="opportunity-screen">
      <PageTitle title="영업건" desc="THEKIE가 배정한 영업기회의 상태, 마감일, 다음 액션을 확인합니다." />
      <div className="filter-row">
        {partnerOpportunityFilters.map((item) => (
          <button type="button" className={activeFilter === item ? 'active' : ''} key={item} onClick={() => setActiveFilter(item)}>{item}</button>
        ))}
      </div>
      <div className="opportunity-list-summary">
        <strong>{filteredOpportunities.length}건</strong>
        <span>{activeFilter === '전체' ? '등록이 빠른 건과 마감 임박 건을 먼저 표시합니다.' : `${activeFilter} 조건으로 좁혀봤습니다.`}</span>
      </div>
      <section className="opportunity-list">
        {filteredOpportunities.map((opportunity) => (
          <OpportunityCard key={opportunity.id} opportunity={opportunity} boardSummary={boardSummaries[opportunity.id]} onOpen={() => openOpportunity(opportunity.id)} />
        ))}
        {filteredOpportunities.length === 0 && (
          <article className="summary-only">
            <strong>{opportunities.length ? '조건에 맞는 영업건 없음' : '배정된 영업건 없음'}</strong>
            <p>{opportunities.length ? '다른 필터를 선택하거나 전체 영업건에서 확인해주세요.' : '관리자가 공유 메모를 영업기회로 전환하고 파트너를 배정하면 이곳에 표시됩니다.'}</p>
          </article>
        )}
      </section>
    </div>
  )
}

function OpportunityCard({ opportunity, boardSummary, onOpen }: { opportunity: OpportunityRecord; boardSummary?: PartnerOpportunityBoardSummary; onOpen: () => void }) {
  const unacknowledgedCount = boardSummary?.unacknowledgedAdminResponseCount ?? 0
  return (
    <button type="button" className={unacknowledgedCount > 0 ? 'opportunity-card needs-answer' : 'opportunity-card'} onClick={onOpen}>
      <div className="opportunity-card-main">
        <div>
          <BoardStagePill stage={opportunity.stage} />
          <strong>{opportunity.title}</strong>
          <p>{opportunity.localGovernment} · {opportunity.ownerDepartment} · {opportunity.contactPerson}</p>
        </div>
        <ChevronRight size={19} />
      </div>
      <div className="opportunity-meta-grid">
        <span>우선순위 <b>{opportunity.priority}</b></span>
        <span>입찰 <b>{opportunity.bidStatus}</b></span>
        <span>마감 <b>{opportunity.expectedCloseDate || '확인 필요'}</b></span>
        <span>확률 <b>{opportunity.winProbability}%</b></span>
      </div>
      <div className="opportunity-card-badges">
        {unacknowledgedCount > 0 && <span className="answer-needed">THEKIE 답변 {unacknowledgedCount}건 확인</span>}
        {isOpportunityDueSoon(opportunity) && <span>마감 임박</span>}
        {opportunity.bidStatus === '입찰 후' && <span>입찰 후</span>}
        {['상담 예정', '견적 준비', '제안 진행'].includes(opportunity.stage) && <span>진행 공유 필요</span>}
        {boardSummary?.latestTitle && <span>최근 {boardSummary.latestTitle}</span>}
      </div>
    </button>
  )
}

function PartnerOpportunityDetail({
  opportunity,
  boardItems,
  openPartner,
  acknowledgeAdminResponse,
}: {
  opportunity: OpportunityRecord
  boardItems: BoardItemRecord[]
  openPartner: (view: PartnerView) => void
  acknowledgeAdminResponse: (opportunityId: number, boardItemId: number) => Promise<void>
}) {
  return (
    <div className="opportunity-detail-screen">
      <PageTitle title="영업건 상세" desc="현장 정보와 진행 타임라인을 확인한 뒤 필요한 액션만 선택합니다." />
      <section className="opportunity-detail-layout">
        <article className="opportunity-detail-card">
          <div className="detail-title">
            <BoardStagePill stage={opportunity.stage} />
            <h2>{opportunity.title}</h2>
            <p>{opportunity.localGovernment} · {opportunity.ownerDepartment} · {opportunity.contactPerson}</p>
          </div>
          <div className="opportunity-action-stack" aria-label="영업건 액션">
            <button type="button" onClick={() => openPartner('memoAction')}>
              <MessageSquareText size={18} />
              <div><strong>메모 남기기</strong><small>상담 내용, 담당자 반응, 현장 단서를 기록</small></div>
              <ChevronRight size={17} />
            </button>
            <button type="button" onClick={() => openPartner('supportAction')}>
              <FileText size={18} />
              <div><strong>THEKIE에 지원 요청</strong><small>자료, 기술 검토, 동행 미팅 등 요청</small></div>
              <ChevronRight size={17} />
            </button>
            <button type="button" onClick={() => openPartner('progressAction')}>
              <ClipboardCheck size={18} />
              <div><strong>진행 결과 입력</strong><small>견적 제출, 수주, 실패 등 결과 공유</small></div>
              <ChevronRight size={17} />
            </button>
          </div>
          <div className="opportunity-field-grid">
            <span>파트너<b>{opportunity.partnerName}</b></span>
            <span>인증 유형<b>{opportunity.certificationType}</b></span>
            <span>조달 채널<b>{opportunity.procurementChannel}</b></span>
            <span>소관/발주<b>{opportunity.ministry}</b></span>
            <span>예산 범위<b>{opportunity.budgetRange}</b></span>
            <span>예상 금액<b>{formatKrw(opportunity.dealAmountKrw)}</b></span>
            <span>프로젝트 기간<b>{opportunity.projectStartDate} - {opportunity.projectEndDate}</b></span>
            <span>예상 마감<b>{opportunity.expectedCloseDate}</b></span>
          </div>
        </article>
        <BoardTimeline boardItems={boardItems} opportunityId={opportunity.id} openPartner={openPartner} acknowledgeAdminResponse={acknowledgeAdminResponse} />
      </section>
    </div>
  )
}

function BoardTimeline({
  boardItems,
  opportunityId,
  openPartner,
  acknowledgeAdminResponse,
}: {
  boardItems: BoardItemRecord[]
  opportunityId: number
  openPartner: (view: PartnerView) => void
  acknowledgeAdminResponse: (opportunityId: number, boardItemId: number) => Promise<void>
}) {
  const firstUnacknowledgedRef = useRef<HTMLElement | null>(null)
  const [activeFilter, setActiveFilter] = useState<PartnerBoardFilter>('전체')
  const [acknowledgingId, setAcknowledgingId] = useState<number | null>(null)
  const [lastAcknowledgedTitle, setLastAcknowledgedTitle] = useState('')
  const unacknowledgedResponses = findUnacknowledgedAdminResponses(boardItems)
  const unacknowledgedResponseIdList = unacknowledgedResponses.map((item) => item.id)
  const unacknowledgedResponseIds = new Set(unacknowledgedResponseIdList)
  const filteredBoardItems = filterPartnerBoardItems(boardItems, activeFilter, unacknowledgedResponseIdList)

  useEffect(() => {
    if (activeFilter !== '전체' || unacknowledgedResponses.length === 0) return
    const timer = window.setTimeout(() => {
      firstUnacknowledgedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 180)
    return () => window.clearTimeout(timer)
  }, [activeFilter, unacknowledgedResponses.length, opportunityId])

  const filterCounts: Record<PartnerBoardFilter, number> = {
    전체: boardItems.length,
    '답변 확인': unacknowledgedResponses.length,
    '지원 요청': filterPartnerBoardItems(boardItems, '지원 요청').length,
    '진행 결과': filterPartnerBoardItems(boardItems, '진행 결과').length,
    메모: filterPartnerBoardItems(boardItems, '메모').length,
  }

  const acknowledgeResponse = async (item: BoardItemRecord) => {
    setAcknowledgingId(item.id)
    try {
      await acknowledgeAdminResponse(opportunityId, item.id)
      setLastAcknowledgedTitle(item.title)
      setActiveFilter('전체')
    } finally {
      setAcknowledgingId(null)
    }
  }

  return (
    <section className="board-timeline">
      <SectionHead title="보드 타임라인" />
      {lastAcknowledgedTitle && (
        <div className="board-ack-success">
          <div>
            <strong>확인 기록 완료</strong>
            <span>{lastAcknowledgedTitle} 답변 확인이 관리자에게 전달됐습니다.</span>
          </div>
          <button type="button" onClick={() => openPartner('progressAction')}>진행 결과 공유</button>
        </div>
      )}
      {unacknowledgedResponses.length > 0 && (
        <button type="button" className="board-answer-focus" onClick={() => setActiveFilter('답변 확인')}>
          <strong>확인할 THEKIE 답변 {unacknowledgedResponses.length}건</strong>
          <span>아래 강조된 답변을 확인하면 관리자에게 확인 기록이 남습니다.</span>
        </button>
      )}
      <div className="board-filter-row" aria-label="보드 타임라인 필터">
        {partnerBoardFilters.map((filter) => (
          <button type="button" className={activeFilter === filter ? 'active' : ''} key={filter} onClick={() => setActiveFilter(filter)}>
            {filter}<span>{filterCounts[filter]}</span>
          </button>
        ))}
      </div>
      {boardItems.length === 0 && <p className="empty-text">아직 이 영업건에 기록된 보드 항목이 없습니다.</p>}
      {boardItems.length > 0 && filteredBoardItems.length === 0 && (
        <div className="board-empty-filter">
          <strong>{activeFilter} 항목이 없습니다</strong>
          <p>다른 필터를 보거나 전체 타임라인으로 돌아가세요.</p>
          <button type="button" onClick={() => setActiveFilter('전체')}>전체 보기</button>
        </div>
      )}
      {filteredBoardItems.map((item) => {
        const needsAnswer = unacknowledgedResponseIds.has(item.id)
        return (
        <article
          className={needsAnswer ? 'board-event needs-answer' : 'board-event'}
          key={item.id}
          ref={needsAnswer && item.id === unacknowledgedResponses[0]?.id ? firstUnacknowledgedRef : undefined}
        >
          <div className="board-event-icon"><History size={16} /></div>
          <div>
            <div className="board-event-head">
              <strong>{item.title}</strong>
              <span>{boardItemTypeLabel(item.type)}</span>
            </div>
            <p>{item.body}</p>
            <div className="board-event-meta">
              <span>{item.createdAt}</span>
              {item.requestType && <span>{item.requestType}</span>}
              {item.supportStatus && <span>{item.supportStatus}</span>}
              {item.resultStatus && <span>{item.resultStatus}</span>}
              {item.amountKrw !== undefined && <span>{formatKrw(item.amountKrw)}</span>}
              {item.winProbability !== undefined && <span>{item.winProbability}%</span>}
              {item.chips.map((chip) => <span key={chip}>{chip}</span>)}
            </div>
            {item.type === 'admin_response' && (
              <div className="board-event-actions">
                {needsAnswer ? (
                  <button type="button" onClick={() => { void acknowledgeResponse(item) }} disabled={acknowledgingId === item.id}>{acknowledgingId === item.id ? '확인 중' : '답변 확인'}</button>
                ) : (
                  <span>확인 완료</span>
                )}
              </div>
            )}
          </div>
        </article>
        )
      })}
    </section>
  )
}

function OpportunityMemoAction({
  opportunity,
  createOpportunityMemoAction,
  openPartner,
}: {
  opportunity: OpportunityRecord
  createOpportunityMemoAction: (opportunityId: number, input: { title?: string; body: string; chips: string[] }) => Promise<void>
  openPartner: (view: PartnerView) => void
}) {
  const chipOptions = ['담당자 반응', '예산 확인', '일정 확인', '자료 요청 예정', '경쟁사 언급', '자료 전달 완료']
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [chips, setChips] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const memoCheck = buildSalesMemoAgentCheck(body, chips)
  const memoComposer = buildPartnerSalesMemoComposer(body, chips)

  const submit = async () => {
    if (!body.trim()) return
    setSubmitting(true)
    try {
      await createOpportunityMemoAction(opportunity.id, { title: title.trim() || undefined, body: body.trim(), chips })
    } finally {
      setSubmitting(false)
    }
  }

  const applyMemoComposer = () => {
    setTitle((current) => current.trim() ? current : memoComposer.title)
    setChips((current) => Array.from(new Set([...current, ...memoComposer.recommendedChips])))
    setBody((current) => current.trim() === memoComposer.suggestedBody.trim() ? current : memoComposer.suggestedBody)
  }

  return (
    <ActionFormScreen title="메모 남기기" opportunity={opportunity} openPartner={openPartner}>
      <label>제목<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="비워두면 영업 메모로 저장" /></label>
      <QuickTemplateButtons
        title="빠른 메모"
        items={salesMemoTemplates.map((template) => ({ label: template.label, body: template.body }))}
        onSelect={(templateBody) => setBody((current) => current ? `${current}\n\n${templateBody}` : templateBody)}
      />
      <ChipPicker options={chipOptions} selected={chips} onChange={setChips} />
      <div className={`sales-memo-composer-agent tone-${memoComposer.tone}`}>
        <div>
          <strong>{memoComposer.agentName}</strong>
          <span>{memoComposer.saveReadiness}</span>
          <small>{memoComposer.title}</small>
        </div>
        <div>
          {memoComposer.missingFields.length ? memoComposer.missingFields.map((field) => <span key={field}>{field}</span>) : <span>바로 저장 가능</span>}
        </div>
        <div>
          <button type="button" onClick={applyMemoComposer}>{memoComposer.primaryActionLabel}</button>
          {memoComposer.quickQuestions.map((question) => (
            <button type="button" key={question} onClick={() => setBody((current) => appendLine(current, question))}>{question}</button>
          ))}
        </div>
      </div>
      <div className={`sales-memo-agent-check tone-${memoCheck.tone}`}>
        <div>
          <strong>{memoCheck.agentName}</strong>
          <span>{memoCheck.score}점</span>
          <small>{memoCheck.summary}</small>
        </div>
        <div>
          {memoCheck.missingFields.length ? memoCheck.missingFields.map((field) => <span key={field}>{field}</span>) : <span>메모 공유 항목 반영 완료</span>}
        </div>
        <div>
          {memoCheck.recommendedChips.map((chip) => (
            <button type="button" key={chip} disabled={chips.includes(chip)} onClick={() => setChips((current) => current.includes(chip) ? current : [...current, chip])}>{chip}</button>
          ))}
          {memoCheck.bodyPatch && <button type="button" onClick={() => setBody((current) => current.trim() ? `${current.trim()}\n\n${memoCheck.bodyPatch}` : memoCheck.bodyPatch)}>부족 항목 넣기</button>}
        </div>
      </div>
      <label>메모<textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="고객이 말한 내용, 담당자 반응, 다음 약속을 그대로 적어주세요." /></label>
      <button type="button" onClick={() => { void submit() }} disabled={submitting || !body.trim()}><Send size={16} />{submitting ? '저장 중' : '메모 저장'}</button>
    </ActionFormScreen>
  )
}

function OpportunitySupportAction({
  opportunity,
  createOpportunitySupportAction,
  openPartner,
}: {
  opportunity: OpportunityRecord
  createOpportunitySupportAction: (opportunityId: number, input: { title: string; body: string; requestType: SupportRequestType; requestedDueDate?: string }) => Promise<void>
  openPartner: (view: PartnerView) => void
}) {
  const requestTypes: SupportRequestType[] = ['자료 요청', '기술 검토', '견적 방향', '제안서 방향', '동행 미팅', '기타']
  const [requestType, setRequestType] = useState<SupportRequestType>('자료 요청')
  const [title, setTitle] = useState('')
  const [requestedDueDate, setRequestedDueDate] = useState('')
  const [body, setBody] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const agentGuide = buildSupportRequestAgentGuide(requestType)
  const classification = buildSupportRequestClassification(body, requestType)
  const completenessCheck = buildSupportRequestCompletenessCheck(requestType, body)
  const dueSuggestion = buildSupportRequestDueSuggestion(requestType, opportunity)
  const composer = buildPartnerSupportRequestComposer(body, requestType, opportunity)

  const submit = async () => {
    if (!body.trim()) return
    setSubmitting(true)
    try {
      await createOpportunitySupportAction(opportunity.id, {
        title: title.trim() || `${requestType} 지원 요청`,
        body: body.trim(),
        requestType,
        requestedDueDate: requestedDueDate || undefined,
      })
    } finally {
      setSubmitting(false)
    }
  }

  const applyComposer = () => {
    setRequestType(composer.recommendedRequestType)
    setTitle((current) => current.trim() ? current : composer.title)
    setRequestedDueDate((current) => current || composer.urgencyDate)
    setBody((current) => current.trim() === composer.suggestedBody.trim() ? current : composer.suggestedBody)
  }

  return (
    <ActionFormScreen title="THEKIE에 지원 요청" opportunity={opportunity} openPartner={openPartner}>
      <div className="chip-picker">
        {requestTypes.map((item) => (
          <button type="button" className={requestType === item ? 'active' : ''} key={item} onClick={() => setRequestType(item)}>{item}</button>
        ))}
      </div>
      <div className="support-agent-guide">
        <div>
          <strong>{agentGuide.agentName}</strong>
          <span>빠른 처리를 위해 필요한 항목</span>
        </div>
        <div>
          {agentGuide.requiredFields.map((field) => <span key={field}>{field}</span>)}
        </div>
        <div>
          {agentGuide.questionButtons.map((question) => (
            <button type="button" key={question} onClick={() => setBody((current) => appendLine(current, question))}>{question}</button>
          ))}
        </div>
      </div>
      <div className={`support-classification confidence-${classification.confidenceLabel}`}>
        <div>
          <strong>요청 분류 에이전트</strong>
          <span>{classification.agentName}</span>
          <small>{classification.confidenceLabel} · {classification.reason}</small>
        </div>
        <div>
          <button type="button" disabled={classification.recommendedRequestType === requestType} onClick={() => setRequestType(classification.recommendedRequestType)}>{classification.actionLabel}</button>
          {classification.bodyPatch && <button type="button" onClick={() => setBody((current) => current.trim() ? `${current.trim()}\n\n${classification.bodyPatch}` : classification.bodyPatch)}>부족 항목 넣기</button>}
        </div>
      </div>
      <div className={`support-composer-agent tone-${composer.tone}`}>
        <div>
          <strong>요청 작성 에이전트</strong>
          <span>{composer.agentName}</span>
          <small>{composer.urgencyLabel} · {composer.submitReadiness}</small>
        </div>
        <p>{composer.title}</p>
        <div>
          {composer.missingFields.length ? composer.missingFields.map((field) => <span key={field}>{field}</span>) : <span>바로 제출 가능</span>}
        </div>
        <div>
          <button type="button" onClick={applyComposer}>{composer.primaryActionLabel}</button>
          {composer.quickQuestions.map((question) => (
            <button type="button" key={question} onClick={() => setBody((current) => appendLine(current, question))}>{question}</button>
          ))}
        </div>
      </div>
      <label>요청 제목<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={agentGuide.titlePlaceholder} /></label>
      <div className="support-due-suggestion">
        <div>
          <strong>추천 회신일</strong>
          <span>{dueSuggestion.label}</span>
          <small>{dueSuggestion.reason}</small>
        </div>
        <button type="button" onClick={() => setRequestedDueDate(dueSuggestion.date)}>{dueSuggestion.date} 적용</button>
      </div>
      <label>희망 회신일<input type="date" value={requestedDueDate} onChange={(event) => setRequestedDueDate(event.target.value)} /></label>
      <QuickTemplateButtons
        title="요청 뼈대"
        items={[{ label: `${requestType} 예시`, body: supportRequestTemplate(requestType) }, { label: '필수 항목 넣기', body: agentGuide.bodyTemplate }]}
        onSelect={(templateBody) => setBody((current) => current ? `${current}\n\n${templateBody}` : templateBody)}
      />
      <div className={`support-completeness tone-${completenessCheck.tone}`}>
        <div>
          <strong>요청 완성도</strong>
          <span>{completenessCheck.score}점</span>
          <small>{completenessCheck.summary}</small>
        </div>
        <div>
          {completenessCheck.missingFields.length ? completenessCheck.missingFields.map((field) => <span key={field}>{field}</span>) : <span>필수 항목 반영 완료</span>}
        </div>
      </div>
      <label>요청 내용<textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="필요한 자료, 검토 범위, 고객에게 답해야 할 질문을 적어주세요." /></label>
      <button type="button" onClick={() => { void submit() }} disabled={submitting || !body.trim()}><Send size={16} />{submitting ? '요청 중' : '지원 요청 보내기'}</button>
    </ActionFormScreen>
  )
}

function OpportunityProgressAction({
  opportunity,
  createOpportunityProgressAction,
  openPartner,
}: {
  opportunity: OpportunityRecord
  createOpportunityProgressAction: (opportunityId: number, input: { resultStatus: ProgressResultStatus; amountKrw?: number; expectedCloseDate?: string; winProbability?: number; body: string }) => Promise<void>
  openPartner: (view: PartnerView) => void
}) {
  const statuses: ProgressResultStatus[] = ['상담중', '견적제출', '수주', '실패', '보류']
  const [resultStatus, setResultStatus] = useState<ProgressResultStatus>('상담중')
  const [amountKrw, setAmountKrw] = useState(opportunity.dealAmountKrw ? String(opportunity.dealAmountKrw) : '')
  const [expectedCloseDate, setExpectedCloseDate] = useState(opportunity.expectedCloseDate)
  const [winProbability, setWinProbability] = useState(String(opportunity.winProbability))
  const [body, setBody] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const progressCheck = buildProgressResultAgentCheck({
    resultStatus,
    amountKrw: parseOptionalNumber(amountKrw),
    expectedCloseDate,
    winProbability: parseOptionalNumber(winProbability),
    body,
  })

  const submit = async () => {
    if (!body.trim()) return
    setSubmitting(true)
    try {
      await createOpportunityProgressAction(opportunity.id, {
        resultStatus,
        amountKrw: parseOptionalNumber(amountKrw),
        expectedCloseDate: expectedCloseDate || undefined,
        winProbability: parseOptionalNumber(winProbability),
        body: body.trim(),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ActionFormScreen title="진행 결과 입력" opportunity={opportunity} openPartner={openPartner}>
      <div className="chip-picker">
        {statuses.map((item) => (
          <button type="button" className={resultStatus === item ? 'active' : ''} key={item} onClick={() => setResultStatus(item)}>{item}</button>
        ))}
      </div>
      <label>예상/확정 금액<input inputMode="numeric" value={amountKrw} onChange={(event) => setAmountKrw(event.target.value)} placeholder="예: 30000000" /></label>
      <label>예상 마감일<input type="date" value={expectedCloseDate} onChange={(event) => setExpectedCloseDate(event.target.value)} /></label>
      <label>수주 확률<input inputMode="numeric" value={winProbability} onChange={(event) => setWinProbability(event.target.value)} placeholder="0-100" /></label>
      <QuickTemplateButtons
        title="결과 뼈대"
        items={[{ label: `${resultStatus} 예시`, body: progressResultTemplate(resultStatus) }]}
        onSelect={(templateBody) => setBody((current) => current ? `${current}\n\n${templateBody}` : templateBody)}
      />
      <div className={`progress-agent-check tone-${progressCheck.tone}`}>
        <div>
          <strong>{progressCheck.agentName}</strong>
          <span>{progressCheck.score}점</span>
          <small>{progressCheck.summary}</small>
        </div>
        <div>
          {progressCheck.missingFields.length ? progressCheck.missingFields.map((field) => <span key={field}>{field}</span>) : <span>실적 공유 항목 반영 완료</span>}
        </div>
        {progressCheck.bodyPatch && <button type="button" onClick={() => setBody((current) => current.trim() ? `${current.trim()}\n\n${progressCheck.bodyPatch}` : progressCheck.bodyPatch)}>부족 항목 넣기</button>}
      </div>
      <label>결과 내용<textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="진행 상태가 바뀐 이유, 고객 반응, 다음 액션을 적어주세요." /></label>
      <button type="button" onClick={() => { void submit() }} disabled={submitting || !body.trim()}><Send size={16} />{submitting ? '공유 중' : '진행 결과 공유'}</button>
    </ActionFormScreen>
  )
}

function QuickTemplateButtons({ title, items, onSelect }: { title: string; items: { label: string; body: string }[]; onSelect: (body: string) => void }) {
  return (
    <div className="quick-template-grid">
      <strong>{title}</strong>
      <div>
        {items.map((item) => (
          <button type="button" key={item.label} onClick={() => onSelect(item.body)}>{item.label}</button>
        ))}
      </div>
    </div>
  )
}

function ActionFormScreen({
  title,
  opportunity,
  openPartner,
  children,
}: {
  title: string
  opportunity: OpportunityRecord
  openPartner: (view: PartnerView) => void
  children: ReactNode
}) {
  return (
    <div className="action-form-screen">
      <button type="button" className="back-link" onClick={() => openPartner('opportunityDetail')}>상세로 돌아가기</button>
      <PageTitle title={title} desc={`${opportunity.title}에 기록됩니다.`} />
      <section>
        <BoardStagePill stage={opportunity.stage} />
        <strong>{opportunity.localGovernment} · {opportunity.contactPerson}</strong>
      </section>
      <div className="action-form-fields">{children}</div>
    </div>
  )
}

function ChipPicker({ options, selected, onChange }: { options: string[]; selected: string[]; onChange: (chips: string[]) => void }) {
  const toggle = (chip: string) => {
    onChange(selected.includes(chip) ? selected.filter((item) => item !== chip) : [...selected, chip])
  }

  return (
    <div className="chip-picker">
      {options.map((chip) => (
        <button type="button" className={selected.includes(chip) ? 'active' : ''} key={chip} onClick={() => toggle(chip)}>{chip}</button>
      ))}
    </div>
  )
}

function BoardStagePill({ stage }: { stage: OpportunityRecord['stage'] }) {
  return <span className={`board-stage-pill stage-${stage.replace(/\s/g, '-')}`}>{stage}</span>
}

function boardItemTypeLabel(type: BoardItemRecord['type']) {
  const labels: Record<BoardItemRecord['type'], string> = {
    sales_memo: '메모',
    support_request: '지원 요청',
    progress_result: '진행 결과',
    material_notice: '자료',
    status_change: '상태 변경',
    admin_response: 'THEKIE 답변',
    internal_note: '내부 메모',
  }
  return labels[type]
}

function isOpportunityDueSoon(opportunity: OpportunityRecord) {
  if (!opportunity.expectedCloseDate) return false
  const dueAt = new Date(`${opportunity.expectedCloseDate}T00:00:00`)
  if (Number.isNaN(dueAt.getTime())) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diffDays = Math.ceil((dueAt.getTime() - today.getTime()) / 86400000)
  return diffDays >= 0 && diffDays <= 14
}

function comparePartnerOpportunities(left: OpportunityRecord, right: OpportunityRecord) {
  const leftDueSoon = isOpportunityDueSoon(left) ? 1 : 0
  const rightDueSoon = isOpportunityDueSoon(right) ? 1 : 0
  if (leftDueSoon !== rightDueSoon) return rightDueSoon - leftDueSoon
  if (left.daysSinceRegistered !== right.daysSinceRegistered) return left.daysSinceRegistered - right.daysSinceRegistered
  return right.winProbability - left.winProbability
}

type OpportunityBoardSummary = {
  totalCount: number
  supportCount: number
  openSupportCount: number
  doneSupportCount: number
  progressResultCount: number
  latestTitle: string
}

type AdminOpportunitySortMode = '대응필요순' | '등록 빠른순' | '마감순' | '금액순'

function emptyOpportunityBoardSummary(): OpportunityBoardSummary {
  return {
    totalCount: 0,
    supportCount: 0,
    openSupportCount: 0,
    doneSupportCount: 0,
    progressResultCount: 0,
    latestTitle: '',
  }
}

function summarizeOpportunityBoard(boardItems: BoardItemRecord[]): OpportunityBoardSummary {
  const supportRequests = boardItems.filter((item) => item.type === 'support_request')
  const progressResults = boardItems.filter((item) => item.type === 'progress_result')
  const respondedSupportIds = new Set(
    boardItems
      .filter((item) => item.type === 'admin_response' && item.parentBoardItemId !== undefined)
      .map((item) => item.parentBoardItemId),
  )
  return {
    totalCount: boardItems.length,
    supportCount: supportRequests.length,
    openSupportCount: supportRequests.filter((item) => item.supportStatus !== '답변완료' && !respondedSupportIds.has(item.id)).length,
    doneSupportCount: supportRequests.filter((item) => item.supportStatus === '답변완료' || respondedSupportIds.has(item.id)).length,
    progressResultCount: progressResults.length,
    latestTitle: boardItems[0]?.title ?? '',
  }
}

function compareAdminOpportunities(
  left: OpportunityRecord,
  right: OpportunityRecord,
  summaries: Record<number, OpportunityBoardSummary>,
  sortMode: AdminOpportunitySortMode,
) {
  if (sortMode === '금액순') return right.dealAmountKrw - left.dealAmountKrw
  if (sortMode === '등록 빠른순') return left.daysSinceRegistered - right.daysSinceRegistered
  if (sortMode === '마감순') return compareDateString(left.expectedCloseDate, right.expectedCloseDate)

  const leftSummary = summaries[left.id] ?? emptyOpportunityBoardSummary()
  const rightSummary = summaries[right.id] ?? emptyOpportunityBoardSummary()
  if (leftSummary.openSupportCount !== rightSummary.openSupportCount) return rightSummary.openSupportCount - leftSummary.openSupportCount
  const leftDueSoon = isOpportunityDueSoon(left) ? 1 : 0
  const rightDueSoon = isOpportunityDueSoon(right) ? 1 : 0
  if (leftDueSoon !== rightDueSoon) return rightDueSoon - leftDueSoon
  return left.daysSinceRegistered - right.daysSinceRegistered
}

function compareDateString(leftDate: string, rightDate: string) {
  const leftTime = leftDate ? new Date(`${leftDate}T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER
  const rightTime = rightDate ? new Date(`${rightDate}T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER
  const safeLeftTime = Number.isNaN(leftTime) ? Number.MAX_SAFE_INTEGER : leftTime
  const safeRightTime = Number.isNaN(rightTime) ? Number.MAX_SAFE_INTEGER : rightTime
  return safeLeftTime - safeRightTime
}

function parseOptionalNumber(value: string) {
  if (!value.trim()) return undefined
  const parsed = Number(value.replace(/[^0-9]/g, ''))
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

function appendLine(current: string, nextLine: string) {
  return current.trim() ? `${current.trim()}\n- ${nextLine}` : `- ${nextLine}`
}

function isPastDate(value: string | undefined) {
  if (!value) return false
  const target = Date.parse(`${value}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Number.isFinite(target) && target < today.getTime()
}

function MemoInbox({
  memoList,
  selectedMemo,
  setSelectedMemoId,
  openPartner,
  createMemo,
  editMemo,
  shareMemo,
  addMemoComment,
}: {
  memoList: Memo[]
  selectedMemo: Memo
  setSelectedMemoId: (id: number) => void
  openPartner: (view: PartnerView) => void
  createMemo: (body: string) => void
  editMemo: (memo: Memo, body: string) => void
  shareMemo: (memo: Memo) => void
  addMemoComment: (memo: Memo, body: string) => void
}) {
  return (
    <div className="memo-screen">
      <PageTitle title="메모함" desc="고객 단서, 담당자, 일정, 예산, 입찰 전후 상태를 빠르게 남기고 THEKIE와 공유합니다." />
      <MemoComposer createMemo={createMemo} />
      <div className="filter-row">
        {['전체', '내 메모', 'THEKIE 공유', '추가정보', '완료'].map((item, index) => (
          <button type="button" className={index === 0 ? 'active' : ''} key={item}>{item}</button>
        ))}
      </div>
      <div className="keep-grid">
        {memoList.map((memo) => (
          <button type="button" className={memo.id === selectedMemo.id ? 'memo-note active' : 'memo-note'} key={memo.id} onClick={() => setSelectedMemoId(memo.id)}>
            <div className="note-top">
              <StatusPill status={memo.shared ? memo.status : '내 메모'} />
              <span>{memo.attachments.length > 0 ? <Paperclip size={15} /> : null}</span>
            </div>
            <strong>{memo.title}</strong>
            <p>{memo.aiSummary || memo.body}</p>
            <div className="tag-row">{memo.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
            <small>{memo.sharedAt ? `${memo.sharedAt} 공유` : memo.changed}</small>
          </button>
        ))}
      </div>

      <MemoDetail key={`${selectedMemo.id}-${selectedMemo.versions.length}`} memo={selectedMemo} openPartner={openPartner} editMemo={editMemo} shareMemo={shareMemo} addMemoComment={addMemoComment} />
    </div>
  )
}

function MemoComposer({ createMemo }: { createMemo: (body: string) => void }) {
  const [body, setBody] = useState('')
  const submit = () => {
    if (!body.trim()) return
    createMemo(body.trim())
    setBody('')
  }

  return (
    <section className="composer-card">
      <input aria-label="빠른 메모" placeholder="고객명, 현장, 들은 이야기를 바로 메모..." value={body} onChange={(event) => setBody(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') submit() }} />
      <div className="composer-actions">
        <button type="button"><Paperclip size={16} />첨부</button>
        <button type="button" onClick={submit}><Sparkles size={16} />메모 저장</button>
      </div>
    </section>
  )
}

function MemoDetail({ memo, openPartner, editMemo, shareMemo, addMemoComment }: { memo: Memo; openPartner: (view: PartnerView) => void; editMemo: (memo: Memo, body: string) => void; shareMemo: (memo: Memo) => void; addMemoComment: (memo: Memo, body: string) => void }) {
  const [comment, setComment] = useState('')
  const [draftBody, setDraftBody] = useState(memo.originalBody || memo.body)
  const categoryTag = memo.tags.find((tag) => tag !== '고객소개') ?? memo.tags[0]
  const submitComment = () => {
    if (!comment.trim()) return
    addMemoComment(memo, comment.trim())
    setComment('')
  }
  const submitEdit = () => {
    if (!draftBody.trim() || draftBody.trim() === (memo.originalBody || memo.body).trim()) return
    editMemo(memo, draftBody.trim())
  }

  return (
    <section className="detail-sheet">
      <div className="detail-title">
        <StatusPill status={memo.status} />
        <h2>{memo.title}</h2>
        <p>{memo.originalBody || memo.body}</p>
      </div>
      <div className="memo-edit-box">
        <strong>빠른 수정</strong>
        <textarea aria-label="메모 원문 수정" value={draftBody} onChange={(event) => setDraftBody(event.target.value)} />
        <button type="button" onClick={submitEdit}><Sparkles size={15} />수정 저장</button>
      </div>
      <div className="ai-share-box">
        <strong><MessageSquareText size={17} /> THEKIE 공유 준비</strong>
        <p>{memo.aiSummary || `요청 유형은 ${categoryTag}입니다. 고객/기관/담당자와 예산, 일정, 입찰 전후 상태를 확인한 뒤 THEKIE에 공유합니다.`}</p>
        <ul>
          <li>모르는 내용은 빈칸처럼 남겨도 됩니다.</li>
          <li>담당자, 예산, 마감일, 조달 구분이 있으면 대응이 빨라집니다.</li>
          <li>공유 후 댓글로 추가정보와 THEKIE 답변을 이어갑니다.</li>
        </ul>
        <div className="memo-history-strip">
          <span>원문 보존</span>
          <span>{memo.sharedAt ? `${memo.sharedAt} 공유` : '미공유'}</span>
          <span>버전 {memo.versions.length}</span>
        </div>
      </div>
      <div className="attachment-row">
        {memo.attachments.length ? memo.attachments.map((file) => <span key={file}><Paperclip size={14} />{file}</span>) : <span>첨부 없음</span>}
      </div>
      <div className="comment-thread">
        <strong>댓글</strong>
        {memo.comments.length ? memo.comments.map((comment) => (
          <article className={comment.role} key={`${comment.author}-${comment.time}`}>
            <small>{comment.author} · {comment.time}</small>
            <p>{comment.body}</p>
          </article>
        )) : <p className="empty-text">아직 댓글이 없습니다.</p>}
        <div className="reply-box">
          <input aria-label="댓글 입력" placeholder="댓글 또는 추가정보 입력" value={comment} onChange={(event) => setComment(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') submitComment() }} />
          <button type="button" onClick={submitComment}><Send size={16} /></button>
        </div>
      </div>
      <div className="primary-row">
        <button type="button" onClick={() => shareMemo(memo)}><Send size={16} />THEKIE에 공유</button>
        <button type="button" onClick={() => openPartner('opportunities')}><ClipboardCheck size={16} />영업건 보기</button>
      </div>
    </section>
  )
}

function ZebReview({ partnerToken, addAlert, refreshAdminZebCases, openPartner }: { partnerToken: string; addAlert: (alert: AlertItem) => void; refreshAdminZebCases: () => Promise<void>; openPartner: (view: PartnerView) => void }) {
  const [form, setForm] = useState({
    address: zebCase.address,
    buildingUse: zebCase.use,
    areaM2: 7800,
    floors: zebCase.floors,
    buildingType: zebCase.buildingType,
    primaryDemandKwhM2Year: 86,
    primaryProductionKwhM2Year: 42,
    hasEnergyManagementSystem: true,
    note: 'BEMS 없음, 태양광 설치 가능성 있음',
  })
  const [result, setResult] = useState<PartnerZebResult | null>(null)
  const [reviewFiles, setReviewFiles] = useState<ReviewFile[]>([])
  const [rejectedFiles, setRejectedFiles] = useState<RejectedFile[]>([])
  const [submitting, setSubmitting] = useState(false)

  const updateForm = (key: keyof typeof form, value: string | boolean) => {
    setForm((current) => ({
      ...current,
      [key]: ['areaM2', 'primaryDemandKwhM2Year', 'primaryProductionKwhM2Year'].includes(key)
        ? Number(String(value).replace(/[^0-9.]/g, ''))
        : value,
    }))
  }

  const handleFileSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const selectedFiles = Array.from(input.files ?? [])
    const validation = validateReviewFiles(selectedFiles.map((file) => ({ name: file.name, size: file.size })))
    const registeredFiles: ReviewFile[] = []

    setRejectedFiles(validation.rejected)

    for (const file of validation.accepted) {
      const registeredFile = await runtimeApiClient.uploadFile(
        partnerToken,
        {
          ...buildReviewFileInput(file, 'zeb_case', result?.id ?? 1),
          contentBase64: await fileToBase64(selectedFiles.find((selectedFile) => selectedFile.name === file.name && selectedFile.size === file.size)),
        },
      )
      registeredFiles.push(registeredFile)
    }

    if (registeredFiles.length > 0) {
      setReviewFiles((current) => [...registeredFiles, ...current])
      addAlert({
        title: 'ZEB 파일 등록',
        body: `${registeredFiles.length}개 파일이 보안 검사 대기 상태로 등록되었습니다.`,
        meta: 'API 처리 + extraction queue 대기',
      })
    }

    if (validation.rejected.length > 0) {
      addAlert({
        title: 'ZEB 파일 등록 실패',
        body: `${validation.rejected.length}개 파일은 형식 또는 용량 기준을 충족하지 못했습니다.`,
        meta: '앱 검증에서 차단',
      })
    }

    await refreshAdminZebCases()
    input.value = ''
  }

  const submitZebReview = async () => {
    setSubmitting(true)
    try {
      const nextResult = await runtimeApiClient.createZebCase(partnerToken, {
        address: form.address,
        buildingUse: form.buildingUse,
        areaM2: form.areaM2,
        floors: form.floors,
        buildingType: form.buildingType,
        primaryDemandKwhM2Year: form.primaryDemandKwhM2Year,
        primaryProductionKwhM2Year: form.primaryProductionKwhM2Year,
        hasEnergyManagementSystem: form.hasEnergyManagementSystem,
      })
      setResult(nextResult)
      await refreshAdminZebCases()
      addAlert({
        title: 'ZEB 검토 접수',
        body: `${nextResult.expectedGrade} / ${nextResult.status} 결과가 생성되었습니다.`,
        meta: 'API 처리 + 관리자 비공개 근거 분리',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const visibleResult = result ?? {
    id: 0,
    confidence: zebCase.confidence,
    expectedGrade: zebCase.expectedGrade,
    status: zebCase.status,
    missing: zebCase.missing,
    disclaimer: '입력자료 기반 예비 검토 결과이며, 최종 인증 판단이 아닙니다.',
    nextStepNotice: 'THEKIE 검토 후 확정 결과와 보완자료 요청을 안내합니다.',
  }

  return (
    <div className="zeb-screen">
      <PageTitle title="ZEB 검토 접수" desc="예비인증/본인증 여부, 담당자, 예산, 일정, 자료 보유 상태를 접수합니다." />
      <section className="zeb-form">
        <div className="field-grid">
          <label>주소<input value={form.address} onChange={(event) => updateForm('address', event.target.value)} /></label>
          <label>건물 용도<input value={form.buildingUse} onChange={(event) => updateForm('buildingUse', event.target.value)} /></label>
          <label>연면적<input value={`${form.areaM2}`} onChange={(event) => updateForm('areaM2', event.target.value)} /></label>
          <label>층수<input value={form.floors} onChange={(event) => updateForm('floors', event.target.value)} /></label>
          <label>신축/기축<input value={form.buildingType} onChange={(event) => updateForm('buildingType', event.target.value)} /></label>
          <label>1차에너지소요량<input value={`${form.primaryDemandKwhM2Year}`} onChange={(event) => updateForm('primaryDemandKwhM2Year', event.target.value)} /></label>
          <label>1차에너지생산량<input value={`${form.primaryProductionKwhM2Year}`} onChange={(event) => updateForm('primaryProductionKwhM2Year', event.target.value)} /></label>
          <label className="check-field"><input type="checkbox" checked={form.hasEnergyManagementSystem} onChange={(event) => updateForm('hasEnergyManagementSystem', event.target.checked)} />BEMS/원격검침 확인</label>
          <label>상담 메모<input value={form.note} onChange={(event) => updateForm('note', event.target.value)} /></label>
        </div>
        <label className="upload-zone">
          <input className="file-input" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls,.docx,.hwp" onChange={handleFileSelection} />
          <Upload size={20} />
          <strong>도면, 사진, 에너지 사용 자료 업로드</strong>
          <span>PDF, 이미지, 엑셀, 워드/한글 문서를 첨부합니다.</span>
        </label>
        <div className="zeb-action-row">
          <button type="button" onClick={submitZebReview} disabled={submitting}><Calculator size={16} />{submitting ? '접수 중' : '검토 접수'}</button>
        </div>
        {rejectedFiles.length > 0 && (
          <div className="file-reject-grid">
            {rejectedFiles.map((file) => (
              <span key={`${file.name}-${file.reason}`}>{file.name} · {file.reason}</span>
            ))}
          </div>
        )}
        {reviewFiles.length > 0 && (
          <div className="file-status-grid">
            {reviewFiles.map((file) => (
              <span key={file.id}><FileCheck2 size={14} />{file.fileName} · {file.scanStatus} · {file.extractionStatus}</span>
            ))}
          </div>
        )}
      </section>

      <section className="zeb-result">
        <div className="score-ring">
          <strong>{visibleResult.confidence}점</strong>
          <span>검토 신뢰도</span>
        </div>
        <div>
          <h2>{visibleResult.expectedGrade}</h2>
          <p>{visibleResult.status}</p>
          {'energyIndependenceRate' in visibleResult && visibleResult.energyIndependenceRate !== null && <small>에너지자립률 {visibleResult.energyIndependenceRate}% 기준</small>}
          <div className="zeb-disclaimer">
            <small>{visibleResult.disclaimer}</small>
            <small>{visibleResult.nextStepNotice}</small>
          </div>
        </div>
      </section>

      <section className="home-section">
        <SectionHead title="부족자료" />
        <div className="missing-list">
          {visibleResult.missing.map((item) => <span key={item}>{item}</span>)}
        </div>
      </section>

      <section className="summary-only">
        <strong>앱 안 고객 설명용 요약</strong>
        <p>외부 링크/PDF 없이 앱 화면에서만 보여주는 요약입니다. 예상 등급, 보완 필요 항목, THEKIE 상담 필요 안내만 포함합니다.</p>
        <button type="button" onClick={() => openPartner('memo')}>상담/견적 요청으로 연결</button>
      </section>
    </div>
  )
}

async function fileToBase64(file: File | undefined) {
  if (!file) throw new Error('업로드할 파일을 찾을 수 없습니다.')
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return globalThis.btoa(binary)
}

function MaterialCenter({ materialList, newsList }: { materialList: MaterialItem[]; newsList: NewsItem[] }) {
  const [selectedNewsId, setSelectedNewsId] = useState(newsList[0]?.id ?? 0)
  const selectedNews = newsList.find((item) => item.id === selectedNewsId) ?? newsList[0]

  return (
    <div className="material-screen">
      <PageTitle title="자료실" desc="고객 설명용, 파트너 필요용, 공지, 정책 트렌드, 제도 사례를 모아둡니다." />
      <section className="home-section end-news">
        <SectionHead title="공지·정책 트렌드·제도 사례" />
        <div className="content-board">
          <div className="content-board-list">
            {newsList.map((item) => (
              <button type="button" className={selectedNews?.id === item.id ? 'active' : ''} key={item.id} onClick={() => setSelectedNewsId(item.id)}>
                <span>{item.pinned ? '고정 공지' : item.category ?? item.meta}</span>
                <strong>{item.title}</strong>
                <small>{item.excerpt ?? item.meta}</small>
              </button>
            ))}
          </div>
          {selectedNews && (
            <article className="content-board-detail">
              <div>
                <Archive size={17} />
                <span>{selectedNews.category ?? selectedNews.meta}</span>
              </div>
              <strong>{selectedNews.title}</strong>
              <p>{selectedNews.body ?? selectedNews.excerpt ?? selectedNews.meta}</p>
              <small>{selectedNews.updatedAt ?? '앱 안에서 보기'} · 외부 링크 없이 파트너 포털에서만 확인</small>
            </article>
          )}
        </div>
        <div className="legacy-news-list">
          {newsList.slice(0, 2).map((item) => (
          <article key={item.id}>
            <Archive size={17} />
            <div><span>{item.category ?? item.meta}</span><strong>{item.title}</strong></div>
          </article>
          ))}
        </div>
      </section>
      <div className="material-list compact-materials">
        {materialList.map((item) => (
          <article key={item.title}>
            <span>{item.type}</span>
            <strong>{item.title}</strong>
            <p>{item.desc}</p>
            <button type="button">앱 안에서 보기<ChevronRight size={16} /></button>
          </article>
        ))}
      </div>
    </div>
  )
}

function AlertCenter({ alerts, openPartner, openOpportunity, markAlertRead }: { alerts: AlertItem[]; openPartner: (view: PartnerView) => void; openOpportunity: (id: number) => void; markAlertRead: (alert: AlertItem) => void }) {
  const [activeFilter, setActiveFilter] = useState<PartnerAlertFilter>(() => (countPendingOpportunityAlerts(alerts) > 0 ? '처리 필요' : '전체'))
  const alertCounts: Record<PartnerAlertFilter, number> = {
    '처리 필요': countPendingOpportunityAlerts(alerts),
    전체: alerts.length,
    읽음: alerts.filter((alert) => alert.read).length,
  }
  const visibleAlerts = sortPartnerAlerts(filterPartnerAlerts(alerts, activeFilter))
  const runAlertAction = (alert: AlertItem) => {
    if (!alert.action) return
    markAlertRead(alert)
    if (alert.action.type === 'opportunity' && alert.action.opportunityId !== undefined) {
      openOpportunity(alert.action.opportunityId)
      return
    }
    if (alert.action.type === 'partnerView' && alert.action.view) {
      openPartner(alert.action.view)
    }
  }

  return (
    <div className="alert-screen">
      <PageTitle title="알림센터" desc="관리자 댓글, 추가자료 요청, 상태 변경은 앱 알림과 이메일로 함께 전달됩니다." />
      <div className="alert-filter-row" aria-label="알림 필터">
        {partnerAlertFilters.map((filter) => (
          <button type="button" className={activeFilter === filter ? 'active' : ''} key={filter} onClick={() => setActiveFilter(filter)}>
            {filter}<span>{alertCounts[filter]}</span>
          </button>
        ))}
      </div>
      <div className="alert-list">
        {visibleAlerts.length ? visibleAlerts.map((alert) => (
          <button type="button" className={[alert.action ? 'actionable' : '', alert.read ? 'read' : ''].filter(Boolean).join(' ')} key={`${alert.title}-${alert.meta}`} onClick={() => runAlertAction(alert)} disabled={!alert.action}>
            <Bell size={18} />
            <div>
              <strong>{alert.title}</strong>
              <p>{alert.body}</p>
              <span>{alert.action?.label ?? alert.meta}</span>
            </div>
            {alert.action && <ChevronRight size={16} />}
          </button>
        )) : (
          <div className="alert-empty-state">
            <strong>{activeFilter} 알림이 없습니다</strong>
            <p>새로운 THEKIE 답변이나 요청이 생기면 이곳에 표시됩니다.</p>
            {activeFilter !== '전체' && <button type="button" onClick={() => setActiveFilter('전체')}>전체 보기</button>}
          </div>
        )}
      </div>
      <section className="summary-only">
        <strong>이메일 발송 기준</strong>
        <p>추가정보 요청, 관리자 댓글, 상태 변경, ZEB 검토 결과 갱신 시 파트너 담당자 이메일로 발송합니다.</p>
        <button type="button" onClick={() => openPartner('memo')}>공유 메모 확인</button>
      </section>
    </div>
  )
}

function MyPage({
  profile,
  refreshProfile,
  createPartnerRequest,
  openAdmin,
  logoutPartner,
  openPartner,
}: {
  profile: PartnerProfileSummary | null
  refreshProfile: () => Promise<void>
  createPartnerRequest: (input: { kind: PartnerRequestKind; title: string; body: string; customerName?: string }) => Promise<void>
  openAdmin: () => void
  logoutPartner: () => void
  openPartner: (view: PartnerView) => void
}) {
  const [kind, setKind] = useState<PartnerRequestKind>('고객 소개')
  const [customerName, setCustomerName] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!profile) void refreshProfile()
  }, [profile, refreshProfile])

  const submitRequest = async () => {
    if (!body.trim()) return
    setSubmitting(true)
    try {
      await createPartnerRequest({
        kind,
        title: title.trim() || `${customerName.trim() || '고객'} ${kind}`,
        body: body.trim(),
        customerName: customerName.trim() || undefined,
      })
      setTitle('')
      setCustomerName('')
      setBody('')
      setKind('고객 소개')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="my-screen">
      <PageTitle title="마이" desc="파트너 정보, 알림, 설정을 관리합니다." />
      <section className="profile-card">
        <div className="avatar"><UserRound size={24} /></div>
        <div>
          <strong>{profile?.partnerName ?? '승인 파트너'}</strong>
          <span>{profile?.partnerType ?? '영업 파트너'} · 모든 기능 사용 가능</span>
        </div>
      </section>
      <section className="partner-benefit-card">
        <strong>파트너 혜택 기준</strong>
        <p>{profile?.benefitSummary ?? '고객 소개와 메모 공유 성과를 기준으로 혜택 후보가 누적됩니다.'}</p>
        <div>
          {(profile?.recommendedActions ?? ['고객 상담 메모를 먼저 작성하고 THEKIE에 공유']).map((action) => (
            <span key={action}><CheckCircle2 size={14} />{action}</span>
          ))}
        </div>
      </section>
      <section className="partner-request-card">
        <strong>빠른 문의 접수</strong>
        <div className="request-kind-row">
          {(['고객 소개', '지원 요청', '자료 요청', '기술 문의'] as const).map((item) => (
            <button type="button" className={kind === item ? 'active' : ''} key={item} onClick={() => setKind(item)}>{item}</button>
          ))}
        </div>
        <label>고객명<input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="예: OO공장" /></label>
        <label>제목<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="비워두면 자동 생성" /></label>
        <label>내용<textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="들은 내용을 그대로 적어도 됩니다. THEKIE가 메모로 정리합니다." /></label>
        <button type="button" onClick={() => { void submitRequest() }} disabled={submitting || !body.trim()}><Send size={16} />{submitting ? '접수 중' : 'THEKIE에 접수'}</button>
      </section>
      <div className="settings-list">
        <button type="button" onClick={() => openPartner('alerts')}><Bell size={18} />알림센터<ChevronRight size={16} /></button>
        <button type="button"><Mail size={18} />이메일 알림 설정<ChevronRight size={16} /></button>
        <button type="button" onClick={() => openAdmin()}><LayoutDashboard size={18} />관리자 페이지 보기<ChevronRight size={16} /></button>
        <button type="button" onClick={logoutPartner}><KeyRound size={18} />로그아웃<ChevronRight size={16} /></button>
      </div>
    </div>
  )
}

function PartnerTabs({ active, openPartner }: { active: PartnerView; openPartner: (view: PartnerView) => void }) {
  const tabs = [
    { id: 'home' as const, label: '홈', icon: Home },
    { id: 'opportunities' as const, label: '영업건', icon: ClipboardCheck },
    { id: 'memo' as const, label: '메모함', icon: MessageSquareText },
    { id: 'materials' as const, label: '자료실', icon: FileText },
    { id: 'my' as const, label: '마이', icon: UserRound },
  ]
  const activeTab = ['opportunityDetail', 'memoAction', 'supportAction', 'progressAction'].includes(active) ? 'opportunities' : active
  return (
    <nav className="tabbar" aria-label="파트너 하단 탭">
      {tabs.map((tab) => (
        <button type="button" className={activeTab === tab.id ? 'active' : ''} key={tab.id} onClick={() => openPartner(tab.id)}>
          <tab.icon size={20} />
          {tab.label}
        </button>
      ))}
    </nav>
  )
}

function AdminApp({
  active,
  setActive,
  memoList,
  selectedMemo,
  setSelectedMemoId,
  openPartner,
  addMemoComment,
  changeMemoStatus,
  createInternalMemoNote,
  internalMemoNotes,
  convertMemoToOpportunity,
  convertMemoToZebCase,
  opportunities,
  refreshOpportunities,
  updateOpportunity,
  createOpportunity,
  listBoardItems,
  createBoardResponse,
  changeBoardItemStatus,
  adminBoardInbox,
  refreshAdminBoardInbox,
  partnerRequests,
  refreshPartnerRequests,
  partnerAccounts,
  refreshPartnerAccounts,
  createPartnerAccount,
  updatePartnerAccount,
  resetPartnerPassword,
  adminZebCases,
  refreshAdminZebCases,
  setReviewFileScanStatus,
  downloadReviewFile,
  deleteReviewFile,
  adminName,
  logoutAdmin,
  materialList,
  newsList,
  createMaterial,
  updateMaterial,
  createNews,
  updateNews,
  toggleMaterialPublished,
  toggleNewsPublished,
  dispatchEmails,
  emailDispatchSummary,
  emailOutboxItems,
  refreshEmailOutbox,
  auditLogs,
  refreshAuditLogs,
  runtimeDoctor,
  refreshRuntimeDoctor,
}: {
  active: AdminView
  setActive: (view: AdminView) => void
  memoList: Memo[]
  selectedMemo: Memo
  setSelectedMemoId: (id: number) => void
  openPartner: (view: PartnerView) => void
  addMemoComment: (memo: Memo, body: string, role?: 'partner' | 'admin') => void
  changeMemoStatus: (memo: Memo, status: MemoStatus) => void
  createInternalMemoNote: (memo: Memo, body: string) => Promise<void>
  internalMemoNotes: InternalMemoNote[]
  convertMemoToOpportunity: (memo: Memo) => Promise<void>
  convertMemoToZebCase: (memo: Memo) => Promise<void>
  opportunities: OpportunityRecord[]
  refreshOpportunities: () => Promise<void>
  updateOpportunity: (opportunityId: number, input: Partial<Omit<OpportunityRecord, 'id' | 'sourceMemoId' | 'assignedPartnerIds' | 'partnerName' | 'partnerType' | 'title' | 'createdBy' | 'createdAt' | 'daysSinceRegistered'>>) => Promise<void>
  createOpportunity: (input: AdminOpportunityCreateInput) => Promise<void>
  listBoardItems: (opportunityId: number) => Promise<BoardItemRecord[]>
  createBoardResponse: (opportunityId: number, input: { parentBoardItemId?: number; body: string; visibility?: BoardItemVisibility }) => Promise<void>
  changeBoardItemStatus: (boardItemId: number, status: SupportRequestStatus, internalNote?: string) => Promise<void>
  adminBoardInbox: AdminBoardInboxItem[]
  refreshAdminBoardInbox: () => Promise<void>
  partnerRequests: PartnerRequestRecord[]
  refreshPartnerRequests: () => Promise<void>
  partnerAccounts: AdminPartnerAccount[]
  refreshPartnerAccounts: () => Promise<void>
  createPartnerAccount: (input: Pick<PartnerAccount, 'partnerName' | 'email' | 'partnerType'>) => Promise<void>
  updatePartnerAccount: (partnerId: number, input: Partial<Pick<PartnerAccount, 'partnerType' | 'status'>>) => Promise<void>
  resetPartnerPassword: (partnerId: number) => Promise<void>
  adminZebCases: AdminZebCaseView[]
  refreshAdminZebCases: () => Promise<void>
  setReviewFileScanStatus: (file: ReviewFile, scanStatus: ReviewFile['scanStatus']) => Promise<void>
  downloadReviewFile: (file: ReviewFile) => Promise<void>
  deleteReviewFile: (file: ReviewFile) => Promise<void>
  adminName: string
  logoutAdmin: () => void
  materialList: MaterialItem[]
  newsList: NewsItem[]
  createMaterial: (input: Omit<MaterialItem, 'id'>) => Promise<void>
  updateMaterial: (material: MaterialItem, input: Partial<Omit<MaterialItem, 'id'>>) => Promise<void>
  createNews: (input: Omit<NewsItem, 'id'>) => Promise<void>
  updateNews: (newsItem: NewsItem, input: Partial<Omit<NewsItem, 'id'>>) => Promise<void>
  toggleMaterialPublished: (material: MaterialItem) => Promise<void>
  toggleNewsPublished: (newsItem: NewsItem) => Promise<void>
  dispatchEmails: () => Promise<void>
  emailDispatchSummary: { sent: number; failed: number } | null
  emailOutboxItems: EmailOutboxItem[]
  refreshEmailOutbox: () => Promise<void>
  auditLogs: AuditLogItem[]
  refreshAuditLogs: () => Promise<void>
  runtimeDoctor: RuntimeDoctorReport | null
  refreshRuntimeDoctor: () => Promise<void>
}) {
  const [dashboardFocusItem, setDashboardFocusItem] = useState<AdminBoardInboxItem | undefined>()
  const [dashboardAgentFilter, setDashboardAgentFilter] = useState('전체')
  const nav = [
    { id: 'dashboard' as const, label: '대시보드', icon: LayoutDashboard },
    { id: 'sharedMemo' as const, label: '공유 메모', icon: MessageSquareText },
    { id: 'adminZeb' as const, label: 'ZEB 검토', icon: Calculator },
    { id: 'opportunity' as const, label: '영업기회', icon: ClipboardCheck },
    { id: 'partners' as const, label: '파트너', icon: ShieldCheck },
    { id: 'content' as const, label: '자료/공지', icon: FileText },
    { id: 'settings' as const, label: '설정', icon: Settings },
  ]
  const openBoardWorkCount = countAdminBoardInboxOpenWork(adminBoardInbox)

  const selectAdminView = (view: AdminView) => {
    setDashboardFocusItem(undefined)
    setDashboardAgentFilter('전체')
    setActive(view)
    if (view === 'adminZeb') {
      void refreshAdminZebCases()
    }
    if (view === 'settings') {
      void refreshAuditLogs()
      void refreshEmailOutbox()
      void refreshRuntimeDoctor()
    }
    if (view === 'opportunity') {
      void refreshOpportunities()
      void refreshPartnerRequests()
      void refreshPartnerAccounts()
      void refreshAdminBoardInbox()
    }
    if (view === 'partners') {
      void refreshPartnerAccounts()
    }
    if (view === 'dashboard') {
      void refreshPartnerRequests()
      void refreshAdminBoardInbox()
    }
  }

  const focusBoardItemFromDashboard = (item: AdminBoardInboxItem) => {
    setDashboardFocusItem(item)
    setDashboardAgentFilter('전체')
    setActive('opportunity')
    void refreshOpportunities()
    void refreshPartnerRequests()
    void refreshPartnerAccounts()
    void refreshAdminBoardInbox()
  }

  const focusAgentWorkloadFromDashboard = (agentName: string) => {
    setDashboardFocusItem(undefined)
    setDashboardAgentFilter(agentName)
    setActive('opportunity')
    void refreshOpportunities()
    void refreshPartnerRequests()
    void refreshPartnerAccounts()
    void refreshAdminBoardInbox()
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <button type="button" className="admin-logo" onClick={() => openPartner('home')}>THEKIE</button>
        <div className="admin-account">
          <span>관리자</span>
          <strong>{adminName}</strong>
        </div>
        <nav>
          {nav.map((item) => (
            <button type="button" className={active === item.id ? 'active' : ''} key={item.id} onClick={() => selectAdminView(item.id)}>
              <item.icon size={18} />
              <span>{item.label}</span>
              {item.id === 'opportunity' && openBoardWorkCount > 0 && <b>{openBoardWorkCount > 99 ? '99+' : openBoardWorkCount}</b>}
            </button>
          ))}
        </nav>
        <button type="button" className="admin-back" onClick={() => openPartner('home')}>파트너 앱으로 이동</button>
        <button type="button" className="admin-back" onClick={logoutAdmin}>관리자 로그아웃</button>
      </aside>
      <main className="admin-main">
        {active === 'dashboard' && <AdminDashboard memoList={memoList} partnerRequests={partnerRequests} opportunities={opportunities} adminBoardInbox={adminBoardInbox} partnerAccounts={partnerAccounts} listBoardItems={listBoardItems} refreshPartnerRequests={refreshPartnerRequests} refreshAdminBoardInbox={refreshAdminBoardInbox} setSelectedMemoId={setSelectedMemoId} setActive={selectAdminView} focusBoardItem={focusBoardItemFromDashboard} focusAgentWorkload={focusAgentWorkloadFromDashboard} />}
        {active === 'sharedMemo' && <AdminMemoDetail memoList={memoList} selectedMemo={selectedMemo} setSelectedMemoId={setSelectedMemoId} addMemoComment={addMemoComment} changeMemoStatus={changeMemoStatus} createInternalMemoNote={createInternalMemoNote} internalMemoNotes={internalMemoNotes} convertMemoToOpportunity={convertMemoToOpportunity} convertMemoToZebCase={convertMemoToZebCase} />}
        {active === 'adminZeb' && <AdminZebDetail adminZebCases={adminZebCases} refreshAdminZebCases={refreshAdminZebCases} setReviewFileScanStatus={setReviewFileScanStatus} downloadReviewFile={downloadReviewFile} deleteReviewFile={deleteReviewFile} />}
        {active === 'opportunity' && <AdminOpportunity opportunities={opportunities} adminBoardInbox={adminBoardInbox} initialFocusItem={dashboardFocusItem} initialAgentFilter={dashboardAgentFilter} refreshAdminBoardInbox={refreshAdminBoardInbox} partnerRequests={partnerRequests} refreshPartnerRequests={refreshPartnerRequests} setSelectedMemoId={setSelectedMemoId} setActive={selectAdminView} refreshOpportunities={refreshOpportunities} updateOpportunity={updateOpportunity} createOpportunity={createOpportunity} listBoardItems={listBoardItems} createBoardResponse={createBoardResponse} changeBoardItemStatus={changeBoardItemStatus} partnerAccounts={partnerAccounts} />}
        {active === 'partners' && <AdminPartners partnerAccounts={partnerAccounts} opportunities={opportunities} listBoardItems={listBoardItems} refreshPartnerAccounts={refreshPartnerAccounts} createPartnerAccount={createPartnerAccount} updatePartnerAccount={updatePartnerAccount} resetPartnerPassword={resetPartnerPassword} />}
        {active === 'content' && <AdminContent materialList={materialList} newsList={newsList} createMaterial={createMaterial} updateMaterial={updateMaterial} createNews={createNews} updateNews={updateNews} toggleMaterialPublished={toggleMaterialPublished} toggleNewsPublished={toggleNewsPublished} />}
        {active === 'settings' && <AdminSettings dispatchEmails={dispatchEmails} emailDispatchSummary={emailDispatchSummary} emailOutboxItems={emailOutboxItems} refreshEmailOutbox={refreshEmailOutbox} auditLogs={auditLogs} refreshAuditLogs={refreshAuditLogs} runtimeDoctor={runtimeDoctor} refreshRuntimeDoctor={refreshRuntimeDoctor} />}
      </main>
    </div>
  )
}

function AdminDashboard({
  memoList,
  partnerRequests,
  opportunities,
  adminBoardInbox,
  partnerAccounts,
  listBoardItems,
  refreshPartnerRequests,
  refreshAdminBoardInbox,
  setSelectedMemoId,
  setActive,
  focusBoardItem,
  focusAgentWorkload,
}: {
  memoList: Memo[]
  partnerRequests: PartnerRequestRecord[]
  opportunities: OpportunityRecord[]
  adminBoardInbox: AdminBoardInboxItem[]
  partnerAccounts: AdminPartnerAccount[]
  listBoardItems: (opportunityId: number) => Promise<BoardItemRecord[]>
  refreshPartnerRequests: () => Promise<void>
  refreshAdminBoardInbox: () => Promise<void>
  setSelectedMemoId: (id: number) => void
  setActive: (view: AdminView) => void
  focusBoardItem: (item: AdminBoardInboxItem) => void
  focusAgentWorkload: (agentName: string) => void
}) {
  const boardCounts = {
    unanswered: adminBoardInbox.filter((item) => item.status === '미답변').length,
    waiting: adminBoardInbox.filter((item) => item.status === '확인대기').length,
    held: adminBoardInbox.filter((item) => item.status === '보류').length,
  }
  const dueCounts = countAdminBoardInboxDueStates(adminBoardInbox)
  const priorityBoardItems = sortAdminBoardInboxItems(adminBoardInbox, '대응필요순').slice(0, 3)
  const agentWorkloads = summarizeAdminResponseAgentWorkloads(adminBoardInbox).slice(0, 4)
  const agentOperationReports = summarizeAdminAgentOperations(adminBoardInbox).slice(0, 4)
  const agentEscalations = buildAdminAgentEscalations(adminBoardInbox).slice(0, 3)
  const agentEscalationBriefing = buildAdminAgentEscalationBriefing(adminBoardInbox)
  const [dashboardBoardSummaries, setDashboardBoardSummaries] = useState<Record<number, OpportunityBoardSummary>>({})
  const [dashboardBoardItems, setDashboardBoardItems] = useState<BoardItemRecord[]>([])
  const performanceOpportunities = opportunities.filter((opportunity) => (dashboardBoardSummaries[opportunity.id]?.progressResultCount ?? 0) > 0)
  const dashboardPartnerReports = buildAdminPartnerPerformanceReports(partnerAccounts, opportunities, dashboardBoardItems)
  const dailyBriefing = buildAdminAgentDailyBriefing(adminBoardInbox, dashboardPartnerReports, performanceOpportunities.length)

  useEffect(() => {
    let cancelled = false
    const loadSummaries = async () => {
      try {
        const entries = await Promise.all(opportunities.map(async (opportunity) => {
          const items = await listBoardItems(opportunity.id)
          return [opportunity.id, items, summarizeOpportunityBoard(items)] as const
        }))
        if (!cancelled) {
          setDashboardBoardItems(entries.flatMap((entry) => entry[1]))
          setDashboardBoardSummaries(Object.fromEntries(entries.map(([id, , summary]) => [id, summary])))
        }
      } catch {
        if (!cancelled) {
          setDashboardBoardItems([])
          setDashboardBoardSummaries({})
        }
      }
    }
    void loadSummaries()
    return () => {
      cancelled = true
    }
  }, [listBoardItems, opportunities])

  return (
    <>
      <AdminHeader title="관리자 대시보드" desc="공유 메모, 영업기회, 입찰 일정, 자료/공지 운영을 한 화면에서 관리합니다." />
      <section className="admin-kpis">
        {[
          ['보드 미답변', String(boardCounts.unanswered), dueCounts.overdue ? `회신지연 ${dueCounts.overdue}건` : '처리 대기 없음'],
          ['확인 대기', String(boardCounts.waiting), '파트너 확인 필요'],
          ['실적 공유', String(performanceOpportunities.length), '파트너 결과 보고'],
          ['파트너 문의', String(partnerRequests.length), '마이페이지 접수'],
        ].map(([label, value, meta]) => (
          <article key={label}><span>{label}</span><strong>{value}</strong><small>{meta}</small></article>
        ))}
      </section>
      <section className="admin-agent-briefing-panel">
        <div>
          <strong>{dailyBriefing.title}</strong>
          <span>{dailyBriefing.summary}</span>
        </div>
        <div>
          {dailyBriefing.actions.slice(0, 4).map((action) => (
            <button type="button" className={`tone-${action.tone}`} key={`${action.source}-${action.label}-${action.detail}`} onClick={() => {
              if (action.source === '보드 대응' || action.source === '영업기회') setActive('opportunity')
              if (action.source === '파트너 관리') setActive('partners')
            }}>
              <span>{action.source}</span>
              <strong>{action.label}</strong>
              <small>{action.detail}</small>
            </button>
          ))}
        </div>
      </section>
      <section className="admin-grid">
        <div className="admin-panel wide">
          <PanelHead title="보드 우선 처리 큐" desc="파트너 지원 요청과 답변 확인 상태를 대응 순서대로 봅니다." action="새로고침" onAction={() => { void refreshAdminBoardInbox() }} />
          <div className="dashboard-board-queue">
            {priorityBoardItems.length ? priorityBoardItems.map((item) => {
              const signals = buildAdminBoardInboxWorkSignals(item)
              const triagePlan = buildAdminBoardInboxTriagePlan(item)
              return (
                <button type="button" key={item.boardItemId} onClick={() => focusBoardItem(item)}>
                  <span className={`board-inbox-status status-${item.status}`}>{item.status}</span>
                  <div>
                    <strong>{item.title}</strong>
                    <small>{item.opportunityTitle} · {item.partnerName}</small>
                    <div className="board-inbox-triage">
                      <span className={`tone-${triagePlan.tone}`}>{triagePlan.rankLabel}</span>
                      <b>{triagePlan.nextAction}</b>
                      <small>{triagePlan.agentName}</small>
                    </div>
                    <div className="board-inbox-signals">
                      {signals.slice(0, 5).map((signal) => <span className={`tone-${signal.tone}`} key={`${item.boardItemId}-${signal.label}`}>{signal.label}</span>)}
                    </div>
                  </div>
                  <ChevronRight size={16} />
                </button>
              )
            }) : (
              <div className="board-inbox-empty">
                <strong>처리할 보드 요청이 없습니다.</strong>
                <p>파트너 지원 요청이 생기면 이곳에 우선순위대로 표시됩니다.</p>
              </div>
            )}
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="에이전트 워크로드" desc="지원 요청을 대응 성격별로 나눠 어느 영역이 밀렸는지 봅니다." action="영업기회 보기" onAction={() => setActive('opportunity')} />
          <div className="dashboard-agent-workloads">
            {agentWorkloads.length ? agentWorkloads.map((agent) => (
              <button type="button" key={agent.agentName} className={`tone-${agentOperationReports.find((report) => report.agentName === agent.agentName)?.tone ?? agent.tone}`} onClick={() => focusAgentWorkload(agent.agentName)}>
                <div>
                  <strong>{agent.agentName}</strong>
                  <small>{agent.topRequestTitle} · {agent.topHandoffNote}</small>
                  {(() => {
                    const report = agentOperationReports.find((item) => item.agentName === agent.agentName)
                    return report ? (
                      <div className="agent-operation-report">
                        <span>{report.riskLabel}</span>
                        <b>{report.actionLabel}</b>
                        <small>{report.operationSummary}</small>
                        <em>{report.qualityFocus.join(' · ')}</em>
                      </div>
                    ) : null
                  })()}
                  <div className="agent-workload-breakdown">
                    {agent.unansweredCount > 0 && <i>미답변 {agent.unansweredCount}</i>}
                    {agent.waitingCount > 0 && <i>확인대기 {agent.waitingCount}</i>}
                    {agent.heldCount > 0 && <i>보류 {agent.heldCount}</i>}
                  </div>
                </div>
                <span>{agent.openCount}건{agent.urgentCount > 0 ? ` · 긴급 ${agent.urgentCount}` : ''}</span>
              </button>
            )) : (
              <div className="board-inbox-empty">
                <strong>열린 에이전트 업무가 없습니다.</strong>
                <p>파트너 지원 요청이 들어오면 자료, 기술, 견적, 미팅 단위로 자동 분류됩니다.</p>
              </div>
            )}
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="에이전트 에스컬레이션" desc="회신 지연, 오늘 회신, 고액 미답변을 먼저 올립니다." action="영업기회 보기" onAction={() => setActive('opportunity')} />
          <div className="agent-escalation-list">
            <div className={agentEscalationBriefing.criticalCount > 0 ? 'agent-escalation-briefing critical' : 'agent-escalation-briefing'}>
              <strong>{agentEscalationBriefing.title}</strong>
              <span>{agentEscalationBriefing.summary}</span>
              {agentEscalationBriefing.body && <p>{agentEscalationBriefing.body.split('\n')[0]}</p>}
            </div>
            {agentEscalations.length ? agentEscalations.map((item) => {
              const target = adminBoardInbox.find((inboxItem) => inboxItem.boardItemId === item.boardItemId)
              return (
                <button type="button" key={item.boardItemId} className={item.severity} onClick={() => { if (target) focusBoardItem(target) }}>
                  <span>{item.severity === 'critical' ? '긴급' : '주의'}</span>
                  <div>
                    <strong>{item.title}</strong>
                    <small>{item.agentName} · {item.message}</small>
                    <b>{item.actionLabel}</b>
                  </div>
                  <ChevronRight size={16} />
                </button>
              )
            }) : (
              <div className="board-inbox-empty">
                <strong>에스컬레이션할 요청이 없습니다.</strong>
                <p>지연 또는 오늘 회신해야 할 미답변 요청이 생기면 이곳에 표시됩니다.</p>
              </div>
            )}
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="영업 실적 공유" desc="파트너가 수주확률, 금액, 결과 상태를 공유한 영업건입니다." action="파이프라인 보기" onAction={() => setActive('opportunity')} />
          <div className="dashboard-performance-list">
            {performanceOpportunities.length ? performanceOpportunities.slice(0, 3).map((opportunity) => {
              const summary = dashboardBoardSummaries[opportunity.id] ?? emptyOpportunityBoardSummary()
              return (
                <button type="button" key={opportunity.id} onClick={() => setActive('opportunity')}>
                  <div>
                    <strong>{opportunity.title}</strong>
                    <small>{opportunity.partnerName} · {opportunity.stage} · 수주확률 {opportunity.winProbability}%</small>
                  </div>
                  <span>{summary.progressResultCount}건</span>
                </button>
              )
            }) : (
              <div className="board-inbox-empty">
                <strong>공유된 실적이 없습니다.</strong>
                <p>파트너가 진행 결과를 남기면 수주확률과 금액 기준으로 이곳에 표시됩니다.</p>
              </div>
            )}
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="공유 메모 검토함" desc="메모를 분류하고 댓글로 파트너와 대화합니다." action="전체 보기" onAction={() => setActive('sharedMemo')} />
          <AdminMemoTable memoList={memoList} compact />
        </div>
        <div className="admin-panel wide">
          <PanelHead title="파트너 문의 접수함" desc="마이페이지 빠른 문의가 공유 메모로 전환된 항목입니다." action="새로고침" onAction={() => { void refreshPartnerRequests() }} />
          <PartnerRequestInbox partnerRequests={partnerRequests} setSelectedMemoId={setSelectedMemoId} setActive={setActive} compact />
        </div>
        <div className="admin-panel">
          <PanelHead title="ZEB 품질" desc="파트너에게 숨긴 계산/근거 영역입니다." />
          <div className="admin-score"><strong>82점</strong><span>평균 검토 신뢰도</span></div>
          <ul className="admin-list"><li>공사비 관리자 전용</li><li>관제점 추천 관리자 전용</li><li>계산식/근거 비공개</li></ul>
        </div>
        <div className="admin-panel">
          <PanelHead title="파트너 구분" desc="라벨과 필터로 관리합니다." />
          <div className="partner-type-grid"><span>전략적 5</span><span>영업 42</span><span>우수 8</span></div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="운영 바로가기" desc="런칭 기준 관리자 전원이 접근합니다." />
          <div className="admin-task-grid">
            <button type="button" onClick={() => setActive('content')}><Upload size={18} />자료 등록</button>
            <button type="button" onClick={() => setActive('content')}><Bell size={18} />공지 등록</button>
            <button type="button" onClick={() => setActive('adminZeb')}><Gauge size={18} />관제점 검토</button>
            <button type="button" onClick={() => setActive('partners')}><ShieldCheck size={18} />파트너 필터</button>
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="배포 전 필수 확인" desc="기능 잠금이 아니라 운영 안전장치 중심으로 확인합니다." action="설정 보기" onAction={() => setActive('settings')} />
          <div className="launch-check-grid">
            {launchChecks.slice(0, 4).map((item) => <span key={item}><CheckCircle2 size={16} />{item}</span>)}
          </div>
        </div>
      </section>
    </>
  )
}

function AdminMemoDetail({
  memoList,
  selectedMemo,
  setSelectedMemoId,
  addMemoComment,
  changeMemoStatus,
  createInternalMemoNote,
  internalMemoNotes,
  convertMemoToOpportunity,
  convertMemoToZebCase,
}: {
  memoList: Memo[]
  selectedMemo: Memo
  setSelectedMemoId: (id: number) => void
  addMemoComment: (memo: Memo, body: string, role?: 'partner' | 'admin') => void
  changeMemoStatus: (memo: Memo, status: MemoStatus) => void
  createInternalMemoNote: (memo: Memo, body: string) => Promise<void>
  internalMemoNotes: InternalMemoNote[]
  convertMemoToOpportunity: (memo: Memo) => Promise<void>
  convertMemoToZebCase: (memo: Memo) => Promise<void>
}) {
  const [adminComment, setAdminComment] = useState('')
  const [internalNoteBody, setInternalNoteBody] = useState('')
  const sendAdminComment = () => {
    if (!adminComment.trim()) return
    addMemoComment(selectedMemo, adminComment.trim(), 'admin')
    setAdminComment('')
  }
  const saveInternalNote = () => {
    if (!internalNoteBody.trim()) return
    void createInternalMemoNote(selectedMemo, internalNoteBody.trim())
    setInternalNoteBody('')
  }

  return (
    <>
      <AdminHeader title="공유 메모 상세" desc="관리자는 메모 중심으로 검토하고, 필요하면 ZEB 검토 또는 영업기회로 전환합니다." />
      <div className="admin-two-col">
        <section className="admin-panel">
          <PanelHead title="공유 메모 목록" desc="상태별로 빠르게 선택합니다." />
          <AdminMemoTable memoList={memoList} onPick={setSelectedMemoId} />
        </section>
        <section className="admin-panel detail-admin">
          <StatusPill status={selectedMemo.status} />
          <h2>{selectedMemo.title}</h2>
          <p>{selectedMemo.originalBody || selectedMemo.body}</p>
          <div className="admin-meta-grid">
            <span>파트너: {selectedMemo.partner}</span>
            <span>구분: {selectedMemo.partnerType}</span>
            <span>첨부: {selectedMemo.attachments.length}개</span>
            <span>변경: {selectedMemo.changed}</span>
            <span>공유시각: {selectedMemo.sharedAt ?? '미공유'}</span>
            <span>버전: {selectedMemo.versions.length}개</span>
          </div>
          <div className="admin-ai">
            <strong>공유 요약</strong>
            <p>{selectedMemo.aiSummary || '고객 니즈, 요청 유형, 부족정보, 추천 분류를 정리했습니다. 부족정보가 많으면 신뢰도 낮음으로 표시됩니다.'}</p>
          </div>
          <div className="memo-version-box">
            <strong>메모 버전 이력</strong>
            {selectedMemo.versions.slice().reverse().map((version) => (
              <article key={version.version}>
                <small>v{version.version} · {version.event} · {version.actor} · {version.at}</small>
                <p>{version.aiSummary}</p>
              </article>
            ))}
          </div>
          <div className="admin-actions-row">
            <button type="button" onClick={() => changeMemoStatus(selectedMemo, '제안 준비')}>상태 변경</button>
            <button type="button" onClick={() => { void convertMemoToZebCase(selectedMemo) }}>ZEB 검토 전환</button>
            <button type="button" onClick={() => { void convertMemoToOpportunity(selectedMemo) }}>영업기회 전환</button>
            <button type="button" onClick={() => sendAdminComment()}><Mail size={16} />댓글+이메일 발송</button>
          </div>
          <div className="comment-thread admin-thread">
            <strong>대화형 댓글</strong>
            {selectedMemo.comments.map((comment) => (
              <article className={comment.role} key={`${comment.author}-${comment.time}`}>
                <small>{comment.author} · {comment.time}</small>
                <p>{comment.body}</p>
              </article>
            ))}
            <div className="reply-box"><input aria-label="관리자 댓글" placeholder="파트너에게 보낼 댓글" value={adminComment} onChange={(event) => setAdminComment(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') sendAdminComment() }} /><button type="button" onClick={sendAdminComment}><Send size={16} /></button></div>
          </div>
          <div className="internal-note-box">
            <div>
              <strong>THEKIE 내부 메모</strong>
              <small>파트너 앱과 이메일에 노출되지 않습니다.</small>
            </div>
            <textarea aria-label="내부 메모" placeholder="검토 판단, 고객 온도감, 다음 액션을 내부용으로 기록" value={internalNoteBody} onChange={(event) => setInternalNoteBody(event.target.value)} />
            <button type="button" onClick={saveInternalNote}><LockKeyhole size={15} />내부 저장</button>
            <div className="internal-note-list">
              {internalMemoNotes.length ? internalMemoNotes.map((note) => (
                <article key={note.id}>
                  <small>actor {note.createdBy} · {note.createdAt}</small>
                  <p>{note.body}</p>
                </article>
              )) : <span>아직 내부 메모가 없습니다.</span>}
            </div>
          </div>
        </section>
      </div>
    </>
  )
}

function AdminZebDetail({
  adminZebCases,
  refreshAdminZebCases,
  setReviewFileScanStatus,
  downloadReviewFile,
  deleteReviewFile,
}: {
  adminZebCases: AdminZebCaseView[]
  refreshAdminZebCases: () => Promise<void>
  setReviewFileScanStatus: (file: ReviewFile, scanStatus: ReviewFile['scanStatus']) => Promise<void>
  downloadReviewFile: (file: ReviewFile) => Promise<void>
  deleteReviewFile: (file: ReviewFile) => Promise<void>
}) {
  const selectedCase = adminZebCases.at(-1)
  const meteringItems = selectedCase?.meteringRecommendation.length
    ? selectedCase.meteringRecommendation
    : ['파트너가 ZEB 검토를 실행하면 관제점 추천 후보가 표시됩니다.']

  return (
    <>
      <AdminHeader title="ZEB 검토 상세" desc="파트너에게는 간단 결과만, 관리자에게는 계산 근거와 관제점/공사비를 보여줍니다." />
      <div className="admin-two-col">
        <section className="admin-panel">
          <PanelHead title="AI 추출/분류" desc="업로드 파일에서 추출한 값을 검토자가 확인합니다." action="새로고침" onAction={() => { void refreshAdminZebCases() }} />
          <div className="extract-grid">
            {selectedCase?.files.length ? selectedCase.files.map((file) => (
              <article className="file-review-row" key={file.id}>
                <div>
                  <strong>{file.fileName}</strong>
                  <small>{file.extension.toUpperCase()} · {(file.byteSize / 1024 / 1024).toFixed(1)}MB · {file.extractionStatus}</small>
                </div>
                <div className="file-actions">
                  <span className={`scan-${file.scanStatus}`}>{scanLabel(file.scanStatus)}</span>
                  <button type="button" aria-label={`${file.fileName} 정상 처리`} onClick={() => { void setReviewFileScanStatus(file, 'clean') }}>
                    <CheckCircle2 size={14} />
                  </button>
                  <button type="button" aria-label={`${file.fileName} 차단 처리`} onClick={() => { void setReviewFileScanStatus(file, 'blocked') }}>
                    <ShieldCheck size={14} />
                  </button>
                  <button type="button" aria-label={`${file.fileName} 다운로드`} disabled={file.scanStatus !== 'clean'} onClick={() => { void downloadReviewFile(file) }}>
                    <FileCheck2 size={14} />
                  </button>
                  <button type="button" aria-label={`${file.fileName} 삭제`} onClick={() => { void deleteReviewFile(file) }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            )) : (
              <>
                <span>등록된 파일 없음</span>
                <span>파트너 ZEB 화면에서 파일 등록 시 표시</span>
              </>
            )}
          </div>
          <div className="field-grid admin-fields">
            <label>파트너<input value={selectedCase?.partnerName ?? '대기 중'} readOnly /></label>
            <label>주소<input value={selectedCase?.address ?? zebCase.address} readOnly /></label>
            <label>용도<input value={selectedCase?.buildingUse ?? zebCase.use} readOnly /></label>
            <label>연면적<input value={selectedCase ? `${selectedCase.areaM2}㎡` : zebCase.area} readOnly /></label>
            <label>층수<input value={selectedCase?.floors ?? zebCase.floors} readOnly /></label>
            <label>상태<input value={selectedCase?.status ?? '파트너 제출 대기'} readOnly /></label>
          </div>
        </section>
        <section className="admin-panel">
          <PanelHead title="비공개 검토 결과" desc="계산식, 공사비, 관제점 추천은 관리자 전용입니다." />
          <div className="zeb-result admin-result">
            <div className="score-ring"><strong>{selectedCase?.confidence ?? zebCase.confidence}점</strong><span>검토 신뢰도</span></div>
            <div><h2>{selectedCase?.expectedGrade ?? zebCase.expectedGrade} / {selectedCase?.status ?? zebCase.status}</h2><p>{selectedCase?.privateFormula ?? '파트너가 ZEB 검토를 실행하면 내부 계산 근거가 표시됩니다.'}</p></div>
          </div>
          <div className="private-box">{selectedCase?.privateCost ?? '관리자 참고 공사비 범위 대기'}</div>
          <div className="point-table">
            {meteringItems.map((point) => <span key={point}>{point}</span>)}
          </div>
        </section>
      </div>
    </>
  )
}

function scanLabel(status: ReviewFile['scanStatus']) {
  if (status === 'clean') return '다운로드 가능'
  if (status === 'blocked') return '차단됨'
  return '검사대기'
}

function PartnerRequestInbox({
  partnerRequests,
  setSelectedMemoId,
  setActive,
  compact = false,
}: {
  partnerRequests: PartnerRequestRecord[]
  setSelectedMemoId: (id: number) => void
  setActive: (view: AdminView) => void
  compact?: boolean
}) {
  if (!partnerRequests.length) {
    return (
      <div className="empty-opportunity">
        <MessageSquareText size={28} />
        <strong>접수된 파트너 문의가 없습니다.</strong>
        <p>파트너 앱 마이페이지에서 빠른 문의를 접수하면 이곳에 표시됩니다.</p>
      </div>
    )
  }

  return (
    <div className={compact ? 'partner-request-list compact' : 'partner-request-list'}>
      {partnerRequests.slice(0, compact ? 3 : 12).map((request) => (
        <article key={request.id}>
          <div>
            <span>{request.kind} · {request.status}</span>
            <strong>{request.title}</strong>
            <small>{request.partnerName} · {request.partnerType} · 메모 #{request.sourceMemoId}</small>
            {!compact && <p>{request.body}</p>}
          </div>
          <button type="button" onClick={() => {
            setSelectedMemoId(request.sourceMemoId)
            setActive('sharedMemo')
          }}>메모 열기<ChevronRight size={15} /></button>
        </article>
      ))}
    </div>
  )
}

function AdminBoardInbox({ items, initialAgentFilter = '전체', focusOpportunity }: { items: AdminBoardInboxItem[]; initialAgentFilter?: string; focusOpportunity: (item: AdminBoardInboxItem) => void }) {
  const [statusFilter, setStatusFilter] = useState<AdminBoardInboxStatusFilter>('전체')
  const [dueFilter, setDueFilter] = useState<AdminBoardInboxDueFilter>('전체')
  const [escalationOnly, setEscalationOnly] = useState(false)
  const [agentFilter, setAgentFilter] = useState(initialAgentFilter)
  const [query, setQuery] = useState('')
  const [sortMode, setSortMode] = useState<AdminBoardInboxSortMode>('대응필요순')
  const counts = {
    unanswered: items.filter((item) => item.status === '미답변').length,
    awaitingAck: items.filter((item) => item.status === '확인대기').length,
    done: items.filter((item) => item.status === '확인완료').length,
    held: items.filter((item) => item.status === '보류').length,
  }
  const dueCounts = countAdminBoardInboxDueStates(items)
  const escalationItems = filterAdminBoardInboxEscalations(items)
  const agentWorkloads = summarizeAdminResponseAgentWorkloads(items)
  const baseItems = escalationOnly ? escalationItems : items
  const baseFilteredItems = filterAdminBoardInboxItems(baseItems, statusFilter, query, dueFilter)
  const filteredItems = sortAdminBoardInboxItems(filterAdminBoardInboxItemsByAgent(baseFilteredItems, agentFilter), sortMode)

  if (!items.length) {
    return (
      <div className="empty-opportunity">
        <MessageSquareText size={28} />
        <strong>파트너 보드 요청이 없습니다.</strong>
        <p>파트너가 영업건에서 지원 요청을 남기면 이곳에 대응 순서대로 표시됩니다.</p>
      </div>
    )
  }

  return (
    <div className="admin-board-inbox">
      <div className="board-inbox-summary">
        <button type="button" className={statusFilter === '미답변' ? 'active' : ''} onClick={() => setStatusFilter((current) => current === '미답변' ? '전체' : '미답변')}>미답변 <b>{counts.unanswered}</b></button>
        <button type="button" className={statusFilter === '확인대기' ? 'active' : ''} onClick={() => setStatusFilter((current) => current === '확인대기' ? '전체' : '확인대기')}>확인대기 <b>{counts.awaitingAck}</b></button>
        <button type="button" className={statusFilter === '확인완료' ? 'active' : ''} onClick={() => setStatusFilter((current) => current === '확인완료' ? '전체' : '확인완료')}>확인완료 <b>{counts.done}</b></button>
        <button type="button" className={statusFilter === '보류' ? 'active' : ''} onClick={() => setStatusFilter((current) => current === '보류' ? '전체' : '보류')}>보류 <b>{counts.held}</b></button>
      </div>
      <div className="board-inbox-due-filters">
        <button type="button" className={escalationOnly ? 'active danger' : ''} onClick={() => setEscalationOnly((current) => !current)}>에스컬레이션 <b>{escalationItems.length}</b></button>
        <button type="button" className={dueFilter === '회신지연' ? 'active danger' : ''} onClick={() => setDueFilter((current) => current === '회신지연' ? '전체' : '회신지연')}>회신지연 <b>{dueCounts.overdue}</b></button>
        <button type="button" className={dueFilter === '오늘회신' ? 'active' : ''} onClick={() => setDueFilter((current) => current === '오늘회신' ? '전체' : '오늘회신')}>오늘회신 <b>{dueCounts.today}</b></button>
        <button type="button" className={dueFilter === '회신미정' ? 'active' : ''} onClick={() => setDueFilter((current) => current === '회신미정' ? '전체' : '회신미정')}>회신미정 <b>{dueCounts.unset}</b></button>
      </div>
      <div className="board-inbox-agent-filters">
        <button type="button" className={agentFilter === '전체' ? 'active' : ''} onClick={() => setAgentFilter('전체')}>전체 에이전트 <b>{items.filter((item) => item.status !== '확인완료').length}</b></button>
        {agentWorkloads.map((agent) => (
          <button type="button" key={agent.agentName} className={agentFilter === agent.agentName ? `active tone-${agent.tone}` : `tone-${agent.tone}`} onClick={() => setAgentFilter((current) => current === agent.agentName ? '전체' : agent.agentName)}>
            {agent.agentName.replace(' 에이전트', '')} <b>{agent.openCount}</b>
          </button>
        ))}
      </div>
      <div className="board-inbox-tools">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="파트너/기관/영업건 검색" />
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as AdminBoardInboxStatusFilter)}>
          {(['전체', '미답변', '확인대기', '확인완료', '보류'] as const).map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
        <select value={sortMode} onChange={(event) => setSortMode(event.target.value as AdminBoardInboxSortMode)}>
          {(['대응필요순', '등록 최신순', '마감 임박순'] as const).map((mode) => <option key={mode} value={mode}>{mode}</option>)}
        </select>
      </div>
      <div className="board-inbox-list">
        {filteredItems.length ? filteredItems.slice(0, 10).map((item) => {
          const signals = buildAdminBoardInboxWorkSignals(item)
          const triagePlan = buildAdminBoardInboxTriagePlan(item)
          const escalationBadge = buildAdminAgentEscalationBadge(item)
          return (
            <button type="button" key={item.boardItemId} onClick={() => focusOpportunity(item)}>
              <span className={`board-inbox-status status-${item.status}`}>{item.status}</span>
              <div>
                <strong>{item.title}</strong>
                <small>{item.opportunityTitle} · {item.partnerName} · {item.requestType ?? '지원 요청'}</small>
                {escalationBadge && (
                  <div className={`board-inbox-escalation tone-${escalationBadge.tone}`}>
                    <span>{escalationBadge.label}</span>
                    <b>{escalationBadge.actionLabel}</b>
                    <small>{escalationBadge.message}</small>
                  </div>
                )}
                <div className="board-inbox-triage">
                  <span className={`tone-${triagePlan.tone}`}>{triagePlan.rankLabel}</span>
                  <b>{triagePlan.nextAction}</b>
                  <small>{triagePlan.agentName} · {triagePlan.checklistPreview.join(', ')}</small>
                </div>
                <div className="board-inbox-signals">
                  {signals.slice(0, 5).map((signal) => (
                    <span className={`tone-${signal.tone}`} key={`${item.boardItemId}-${signal.label}`}>{signal.label}</span>
                  ))}
                </div>
                <p>{item.localGovernment} · {item.ownerDepartment} · 프로젝트 {item.expectedCloseDate || '확인 필요'} · {item.priority}</p>
                <span className={isPastDate(item.requestedDueDate) ? 'board-inbox-due overdue' : 'board-inbox-due'}>회신 {item.requestedDueDate || '협의 필요'}</span>
              </div>
              <ChevronRight size={16} />
            </button>
          )
        }) : (
          <div className="board-inbox-empty">
            <strong>조건에 맞는 요청이 없습니다.</strong>
            <p>상태나 검색어를 조정하면 다른 보드 요청을 확인할 수 있습니다.</p>
          </div>
        )}
      </div>
    </div>
  )
}

function AdminOpportunity({
  opportunities,
  adminBoardInbox,
  initialFocusItem,
  initialAgentFilter,
  refreshAdminBoardInbox,
  partnerRequests,
  refreshPartnerRequests,
  setSelectedMemoId,
  setActive,
  refreshOpportunities,
  updateOpportunity,
  createOpportunity,
  listBoardItems,
  createBoardResponse,
  changeBoardItemStatus,
  partnerAccounts,
}: {
  opportunities: OpportunityRecord[]
  adminBoardInbox: AdminBoardInboxItem[]
  initialFocusItem?: AdminBoardInboxItem
  initialAgentFilter?: string
  refreshAdminBoardInbox: () => Promise<void>
  partnerRequests: PartnerRequestRecord[]
  refreshPartnerRequests: () => Promise<void>
  setSelectedMemoId: (id: number) => void
  setActive: (view: AdminView) => void
  refreshOpportunities: () => Promise<void>
  updateOpportunity: (opportunityId: number, input: Partial<Omit<OpportunityRecord, 'id' | 'sourceMemoId' | 'assignedPartnerIds' | 'partnerName' | 'partnerType' | 'title' | 'createdBy' | 'createdAt' | 'daysSinceRegistered'>>) => Promise<void>
  createOpportunity: (input: AdminOpportunityCreateInput) => Promise<void>
  listBoardItems: (opportunityId: number) => Promise<BoardItemRecord[]>
  createBoardResponse: (opportunityId: number, input: { parentBoardItemId?: number; body: string; visibility?: BoardItemVisibility }) => Promise<void>
  changeBoardItemStatus: (boardItemId: number, status: SupportRequestStatus, internalNote?: string) => Promise<void>
  partnerAccounts: AdminPartnerAccount[]
}) {
  const stages: OpportunityRecord['stage'][] = ['상담 예정', '견적 준비', '제안 진행', '계약', '보류', '실패']
  const priorities: OpportunityRecord['priority'][] = ['낮음', '보통', '높음']
  const [query, setQuery] = useState(initialFocusItem?.opportunityTitle ?? '')
  const [stageFilter, setStageFilter] = useState<'전체' | OpportunityRecord['stage']>('전체')
  const [bidFilter, setBidFilter] = useState<'전체' | OpportunityRecord['bidStatus']>('전체')
  const [boardFilter, setBoardFilter] = useState<'전체' | '지원요청 미답변' | '실적 공유' | '답변완료' | '보드없음'>('전체')
  const [sortMode, setSortMode] = useState<'대응필요순' | '등록 빠른순' | '마감순' | '금액순'>('대응필요순')
  const [boardSummaries, setBoardSummaries] = useState<Record<number, OpportunityBoardSummary>>({})
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [focusedBoardItemId, setFocusedBoardItemId] = useState<number | undefined>(initialFocusItem?.boardItemId)
  const refreshOpportunitySummary = useCallback(async (opportunityId: number) => {
    try {
      const items = await listBoardItems(opportunityId)
      setBoardSummaries((current) => ({ ...current, [opportunityId]: summarizeOpportunityBoard(items) }))
    } catch {
      setBoardSummaries((current) => ({ ...current, [opportunityId]: emptyOpportunityBoardSummary() }))
    }
  }, [listBoardItems])

  useEffect(() => {
    let cancelled = false
    const loadSummaries = async () => {
      try {
        const entries = await Promise.all(opportunities.map(async (opportunity) => {
          const items = await listBoardItems(opportunity.id)
          return [opportunity.id, summarizeOpportunityBoard(items)] as const
        }))
        if (!cancelled) setBoardSummaries(Object.fromEntries(entries))
      } catch {
        if (!cancelled) setBoardSummaries({})
      }
    }
    void loadSummaries()
    return () => {
      cancelled = true
    }
  }, [listBoardItems, opportunities])

  const filteredOpportunities = opportunities.filter((opportunity) => {
    const summary = boardSummaries[opportunity.id] ?? emptyOpportunityBoardSummary()
    const queryText = query.trim().toLowerCase()
    const matchesQuery = !queryText || [
      opportunity.title,
      opportunity.partnerName,
      opportunity.localGovernment,
      opportunity.ownerDepartment,
      opportunity.contactPerson,
      opportunity.ministry,
      opportunity.procurementChannel,
      opportunity.internalNote,
    ].join(' ').toLowerCase().includes(queryText)
    const matchesStage = stageFilter === '전체' || opportunity.stage === stageFilter
    const matchesBid = bidFilter === '전체' || opportunity.bidStatus === bidFilter
    const matchesBoard = boardFilter === '전체'
      || (boardFilter === '지원요청 미답변' && summary.openSupportCount > 0)
      || (boardFilter === '실적 공유' && summary.progressResultCount > 0)
      || (boardFilter === '답변완료' && summary.doneSupportCount > 0)
      || (boardFilter === '보드없음' && summary.totalCount === 0)
    return matchesQuery && matchesStage && matchesBid && matchesBoard
  }).sort((left, right) => compareAdminOpportunities(left, right, boardSummaries, sortMode))

  return (
    <>
      <AdminHeader title="영업기회" desc="공유 메모에서 전환된 고객 소개와 상담 파이프라인을 관리합니다." />
      <section className="admin-panel board-inbox-panel">
        <PanelHead title="파트너 보드 대응함" desc="지원 요청, 답변 대기, 확인 완료 상태를 영업건과 함께 봅니다." action="새로고침" onAction={() => { void refreshAdminBoardInbox() }} />
        <AdminBoardInbox
          items={adminBoardInbox}
          initialAgentFilter={initialAgentFilter}
          focusOpportunity={(item) => {
            setQuery(item.opportunityTitle)
            setStageFilter('전체')
            setBidFilter('전체')
            setBoardFilter('전체')
            setFocusedBoardItemId(item.boardItemId)
          }}
        />
      </section>
      <section className="admin-panel partner-request-panel">
        <PanelHead title="문의 접수함" desc="파트너가 대충 남긴 상담 단서를 메모 상세에서 기회로 전환합니다." action="새로고침" onAction={() => { void refreshPartnerRequests() }} />
        <PartnerRequestInbox partnerRequests={partnerRequests} setSelectedMemoId={setSelectedMemoId} setActive={setActive} />
      </section>
      <section className="admin-panel">
        <PanelHead title="파이프라인 목록" desc="메모 원문은 파트너 앱에 남기고, 관리자는 기회 단계만 운영합니다." action="새로고침" onAction={() => { void refreshOpportunities() }} />
        <div className="opportunity-toolbar">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="고객/기관/현장/담당자 검색" />
          <select value={stageFilter} onChange={(event) => setStageFilter(event.target.value as typeof stageFilter)}>
            {(['전체', ...stages] as const).map((stage) => <option key={stage} value={stage}>{stage}</option>)}
          </select>
          <select value={bidFilter} onChange={(event) => setBidFilter(event.target.value as typeof bidFilter)}>
            {(['전체', '입찰 전', '입찰 후', '수의 검토', '미정'] as const).map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <select value={boardFilter} onChange={(event) => setBoardFilter(event.target.value as typeof boardFilter)}>
            {(['전체', '지원요청 미답변', '실적 공유', '답변완료', '보드없음'] as const).map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <select value={sortMode} onChange={(event) => setSortMode(event.target.value as typeof sortMode)}>
            {(['대응필요순', '등록 빠른순', '마감순', '금액순'] as const).map((mode) => <option key={mode} value={mode}>{mode}</option>)}
          </select>
          <button type="button" onClick={() => setShowCreateForm((current) => !current)}>{showCreateForm ? '등록 닫기' : '영업건 등록'}</button>
        </div>
        {showCreateForm && (
          <AdminOpportunityCreateForm
            partnerAccounts={partnerAccounts}
            createOpportunity={async (input) => {
              await createOpportunity(input)
              setShowCreateForm(false)
            }}
          />
        )}
        <div className="opportunity-board">
          {filteredOpportunities.length ? filteredOpportunities.map((opportunity) => {
            const summary = boardSummaries[opportunity.id] ?? emptyOpportunityBoardSummary()
            return (
            <article key={opportunity.id} className={[
              summary.openSupportCount > 0 ? 'needs-response' : '',
              focusedBoardItemId !== undefined && adminBoardInbox.some((item) => item.boardItemId === focusedBoardItemId && item.opportunityId === opportunity.id) ? 'focused-board-item' : '',
            ].filter(Boolean).join(' ')}>
              <div>
                <span>{opportunity.stage}</span>
                <strong>{opportunity.title}</strong>
                <small>{opportunity.partnerName} · {opportunity.partnerType} · 메모 #{opportunity.sourceMemoId}</small>
              </div>
              <div className="opportunity-board-summary">
                <span className={summary.openSupportCount > 0 ? 'attention' : ''}>미답변 {summary.openSupportCount}</span>
                <span>지원요청 {summary.supportCount}</span>
                <span className={summary.progressResultCount > 0 ? 'attention' : ''}>실적공유 {summary.progressResultCount}</span>
                <span>보드 {summary.totalCount}</span>
                <span>{summary.latestTitle || '최근 기록 없음'}</span>
              </div>
              <div className="opportunity-meta">
                <b>{formatKrw(opportunity.dealAmountKrw)}</b>
                <small>종료 {opportunity.projectEndDate} · 수주확률 {opportunity.winProbability}%</small>
              </div>
              <div className="opportunity-sales-grid">
                <span>등록 {opportunity.registeredAt} · D+{opportunity.daysSinceRegistered}</span>
                <span>{opportunity.localGovernment} · {opportunity.ownerDepartment}</span>
                <span>{opportunity.contactPerson}</span>
                <span>{opportunity.certificationType}</span>
                <span>{opportunity.procurementChannel} · {opportunity.bidStatus}</span>
                <span>{opportunity.ministry} · {opportunity.budgetRange}</span>
                <span>시작 {opportunity.projectStartDate}</span>
                <span>예상 마감 {opportunity.expectedCloseDate}</span>
                <span>부여 파트너 {opportunity.assignedPartnerIds.join(', ') || '없음'}</span>
                <span>{opportunity.internalNote || '내부 노트 없음'}</span>
              </div>
              <div className="opportunity-controls">
                <div>
                  {stages.map((stage) => (
                    <button type="button" className={opportunity.stage === stage ? 'active' : ''} key={stage} onClick={() => { void updateOpportunity(opportunity.id, { stage }) }}>{stage}</button>
                  ))}
                </div>
                <div>
                  {priorities.map((priority) => (
                    <button type="button" className={opportunity.priority === priority ? 'active' : ''} key={priority} onClick={() => { void updateOpportunity(opportunity.id, { priority }) }}>{priority}</button>
                  ))}
                </div>
                <div>
                  {(['입찰 전', '입찰 후', '수의 검토'] as const).map((bidStatus) => (
                    <button type="button" className={opportunity.bidStatus === bidStatus ? 'active' : ''} key={bidStatus} onClick={() => { void updateOpportunity(opportunity.id, { bidStatus }) }}>{bidStatus}</button>
                  ))}
                </div>
                <div>
                  {[30, 50, 70, 90].map((winProbability) => (
                    <button type="button" className={opportunity.winProbability === winProbability ? 'active' : ''} key={winProbability} onClick={() => { void updateOpportunity(opportunity.id, { winProbability }) }}>{winProbability}%</button>
                  ))}
                </div>
              </div>
              <AdminOpportunityBoard
                opportunity={opportunity}
                listBoardItems={listBoardItems}
                createBoardResponse={createBoardResponse}
                changeBoardItemStatus={changeBoardItemStatus}
                onBoardChanged={() => { void refreshOpportunitySummary(opportunity.id) }}
                focusedBoardItemId={focusedBoardItemId}
              />
            </article>
            )
          }) : (
            <div className="empty-opportunity">
              <ClipboardCheck size={28} />
              <strong>{opportunities.length ? '조건에 맞는 영업기회가 없습니다.' : '아직 전환된 영업기회가 없습니다.'}</strong>
              <p>{opportunities.length ? '검색어 또는 필터를 조정해주세요.' : '공유 메모 상세에서 전환하거나 관리자 등록으로 영업건을 만들 수 있습니다.'}</p>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

function AdminOpportunityCreateForm({
  partnerAccounts,
  createOpportunity,
}: {
  partnerAccounts: AdminPartnerAccount[]
  createOpportunity: (input: AdminOpportunityCreateInput) => Promise<void>
}) {
  const approvedPartners = partnerAccounts.filter((partner) => partner.status === 'approved')
  const fallbackPartnerId = approvedPartners[0]?.id ?? partnerAccounts[0]?.id ?? 1
  const [form, setForm] = useState({
    partnerId: String(fallbackPartnerId),
    title: '',
    sourceBody: '',
    localGovernment: '',
    ownerDepartment: '',
    contactPerson: '',
    certificationType: '해당없음' as OpportunityRecord['certificationType'],
    budgetRange: '',
    procurementChannel: '조달청' as OpportunityRecord['procurementChannel'],
    ministry: '지자체' as OpportunityRecord['ministry'],
    bidStatus: '입찰 전' as OpportunityRecord['bidStatus'],
    projectStartDate: '',
    projectEndDate: '',
    expectedCloseDate: '',
    dealAmountKrw: '',
    winProbability: '50',
    internalNote: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const updateForm = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const submit = async () => {
    if (!form.title.trim()) {
      setError('영업건 제목을 입력해주세요.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await createOpportunity({
        partnerId: Number(form.partnerId),
        title: form.title.trim(),
        sourceBody: form.sourceBody.trim() || undefined,
        localGovernment: form.localGovernment.trim() || undefined,
        ownerDepartment: form.ownerDepartment.trim() || undefined,
        contactPerson: form.contactPerson.trim() || undefined,
        certificationType: form.certificationType,
        budgetRange: form.budgetRange.trim() || undefined,
        procurementChannel: form.procurementChannel,
        ministry: form.ministry,
        bidStatus: form.bidStatus,
        projectStartDate: form.projectStartDate || undefined,
        projectEndDate: form.projectEndDate || undefined,
        expectedCloseDate: form.expectedCloseDate || undefined,
        dealAmountKrw: parseOptionalNumber(form.dealAmountKrw),
        winProbability: parseOptionalNumber(form.winProbability),
        internalNote: form.internalNote.trim() || undefined,
      })
      setForm((current) => ({
        ...current,
        title: '',
        sourceBody: '',
        localGovernment: '',
        ownerDepartment: '',
        contactPerson: '',
        budgetRange: '',
        projectStartDate: '',
        projectEndDate: '',
        expectedCloseDate: '',
        dealAmountKrw: '',
        winProbability: '50',
        internalNote: '',
      }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="opportunity-create-form">
      <div className="form-grid tight">
        <label>부여 파트너<select value={form.partnerId} onChange={(event) => updateForm('partnerId', event.target.value)}>
          {(approvedPartners.length ? approvedPartners : partnerAccounts).map((partner) => <option key={partner.id} value={partner.id}>{partner.partnerName} · {partner.partnerType}</option>)}
        </select></label>
        <label>영업건 제목<input value={form.title} onChange={(event) => updateForm('title', event.target.value)} placeholder="예: 성남시 공공청사 EMS 제안" /></label>
        <label>지자체/기관<input value={form.localGovernment} onChange={(event) => updateForm('localGovernment', event.target.value)} placeholder="성남시" /></label>
        <label>담당부서<input value={form.ownerDepartment} onChange={(event) => updateForm('ownerDepartment', event.target.value)} placeholder="시설관리과" /></label>
        <label>담당자<input value={form.contactPerson} onChange={(event) => updateForm('contactPerson', event.target.value)} placeholder="김담당" /></label>
        <label>예산범위<input value={form.budgetRange} onChange={(event) => updateForm('budgetRange', event.target.value)} placeholder="3억~5억" /></label>
        <label>예비/본인증<select value={form.certificationType} onChange={(event) => updateForm('certificationType', event.target.value)}>
          {(['예비인증', '본인증', '해당없음'] as const).map((item) => <option key={item} value={item}>{item}</option>)}
        </select></label>
        <label>조달 구분<select value={form.procurementChannel} onChange={(event) => updateForm('procurementChannel', event.target.value)}>
          {(['조달청', '수의/직접', '민간', '기타'] as const).map((item) => <option key={item} value={item}>{item}</option>)}
        </select></label>
        <label>소관/발주<select value={form.ministry} onChange={(event) => updateForm('ministry', event.target.value)}>
          {(['국방부', '국토부', '산업부', '환경부', '지자체', '기타'] as const).map((item) => <option key={item} value={item}>{item}</option>)}
        </select></label>
        <label>입찰 전/후<select value={form.bidStatus} onChange={(event) => updateForm('bidStatus', event.target.value)}>
          {(['입찰 전', '입찰 후', '수의 검토', '미정'] as const).map((item) => <option key={item} value={item}>{item}</option>)}
        </select></label>
        <label>시작일<input type="date" value={form.projectStartDate} onChange={(event) => updateForm('projectStartDate', event.target.value)} /></label>
        <label>종료일<input type="date" value={form.projectEndDate} onChange={(event) => updateForm('projectEndDate', event.target.value)} /></label>
        <label>예상 마감일<input type="date" value={form.expectedCloseDate} onChange={(event) => updateForm('expectedCloseDate', event.target.value)} /></label>
        <label>금액<input inputMode="numeric" value={form.dealAmountKrw} onChange={(event) => updateForm('dealAmountKrw', event.target.value)} placeholder="300000000" /></label>
        <label>수주확률<input inputMode="numeric" value={form.winProbability} onChange={(event) => updateForm('winProbability', event.target.value)} placeholder="0-100" /></label>
        <label>내부 노트<input value={form.internalNote} onChange={(event) => updateForm('internalNote', event.target.value)} placeholder="관리자 참고 메모" /></label>
      </div>
      <label className="wide-textarea">상담 원문/출처<textarea value={form.sourceBody} onChange={(event) => updateForm('sourceBody', event.target.value)} placeholder="전화/미팅에서 들은 내용을 그대로 남기면 파트너 메모로 보존됩니다." /></label>
      {error && <p className="form-error">{error}</p>}
      <button type="button" onClick={() => { void submit() }} disabled={submitting}>{submitting ? '등록 중' : '영업건 등록'}</button>
    </div>
  )
}

function AdminOpportunityBoard({
  opportunity,
  listBoardItems,
  createBoardResponse,
  changeBoardItemStatus,
  onBoardChanged,
  focusedBoardItemId,
}: {
  opportunity: OpportunityRecord
  listBoardItems: (opportunityId: number) => Promise<BoardItemRecord[]>
  createBoardResponse: (opportunityId: number, input: { parentBoardItemId?: number; body: string; visibility?: BoardItemVisibility }) => Promise<void>
  changeBoardItemStatus: (boardItemId: number, status: SupportRequestStatus, internalNote?: string) => Promise<void>
  onBoardChanged?: () => void
  focusedBoardItemId?: number
}) {
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [boardItems, setBoardItems] = useState<BoardItemRecord[]>([])
  const [selectedParentId, setSelectedParentId] = useState<number | undefined>()
  const [responseBody, setResponseBody] = useState('')
  const [statusNote, setStatusNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const supportRequests = boardItems.filter((item) => item.type === 'support_request')
  const selectedParent = supportRequests.find((item) => item.id === selectedParentId)
  const selectedParentRelatedItems = selectedParent ? boardItems.filter((item) => item.parentBoardItemId === selectedParent.id) : []
  const selectedParentResponseCount = selectedParentRelatedItems.filter((item) => item.type === 'admin_response').length
  const selectedParentAcknowledged = selectedParentRelatedItems.some((item) => item.type === 'status_change' && item.title.includes('확인'))
  const responseAgent = recommendAdminResponseAgent(selectedParent, opportunity)
  const statusPlan = selectedParent ? buildAdminSupportRequestStatusPlan(selectedParent, opportunity) : undefined
  const agentActionLogs = buildAdminAgentActionLog(boardItems, opportunity)
  const responseQualityCheck = buildAdminResponseQualityCheck(selectedParent, opportunity, responseBody)
  const responseActionPack = buildAdminResponseActionPack(selectedParent, opportunity, responseBody)
  const responseCommand = buildAdminBoardResponseCommand(selectedParent, opportunity, responseBody, undefined, {
    responseCount: selectedParentResponseCount,
    acknowledged: selectedParentAcknowledged,
  })

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const nextItems = await listBoardItems(opportunity.id)
      setBoardItems(nextItems)
      setSelectedParentId((current) => (
        focusedBoardItemId !== undefined && nextItems.some((item) => item.id === focusedBoardItemId && item.type === 'support_request')
          ? focusedBoardItemId
          : current ?? nextItems.find((item) => item.type === 'support_request')?.id
      ))
    } catch {
      setBoardItems([])
      setSelectedParentId(undefined)
    } finally {
      setLoading(false)
    }
  }, [focusedBoardItemId, listBoardItems, opportunity.id])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void refresh()
    }, 0)
    return () => window.clearTimeout(timeout)
  }, [refresh])

  useEffect(() => {
    if (focusedBoardItemId === undefined) return
    if (!boardItems.some((item) => item.id === focusedBoardItemId && item.type === 'support_request')) return
    const timeout = window.setTimeout(() => {
      panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 120)
    return () => window.clearTimeout(timeout)
  }, [boardItems, focusedBoardItemId])

  const submitResponse = async () => {
    if (!responseBody.trim()) return
    setSubmitting(true)
    try {
      await createBoardResponse(opportunity.id, {
        parentBoardItemId: selectedParentId,
        body: responseBody.trim(),
        visibility: responseCommand.recommendedVisibility,
      })
      setResponseBody('')
      await refresh()
      onBoardChanged?.()
    } finally {
      setSubmitting(false)
    }
  }

  const updateSupportStatus = async (boardItemId: number, status: SupportRequestStatus) => {
    await changeBoardItemStatus(boardItemId, status, statusNote.trim() || undefined)
    setStatusNote('')
    await refresh()
    onBoardChanged?.()
  }

  const insertDraftResponse = () => {
    const draft = responseActionPack.replyDraft || buildAdminResponseDraft(selectedParent, opportunity)
    setResponseBody((current) => current.trim() ? `${current.trim()}\n\n${draft}` : draft)
  }

  const insertCommandSuggestion = () => {
    setResponseBody((current) => current.trim() ? `${current.trim()}\n\n${responseCommand.suggestedBody}` : responseCommand.suggestedBody)
  }

  const insertQualityPatch = () => {
    const patch = responseActionPack.qualityPatch || buildAdminResponseQualityPatch(selectedParent, opportunity, responseBody)
    if (!patch) return
    setResponseBody((current) => current.trim() ? `${current.trim()}\n\n${patch}` : patch)
  }

  const insertAgentHandoffNote = () => {
    const handoffNote = buildAdminAgentHandoffNote(responseAgent)
    setStatusNote((current) => current.trim() ? `${current.trim()}\n\n${handoffNote}` : handoffNote)
  }

  const insertStatusPlanNote = () => {
    if (!statusPlan) return
    setStatusNote((current) => current.trim() ? `${current.trim()}\n\n${statusPlan.internalNote}` : statusPlan.internalNote)
  }

  const applyRecommendedStatus = async () => {
    if (!selectedParent || !statusPlan) return
    await updateSupportStatus(selectedParent.id, statusPlan.recommendedStatus)
  }

  return (
    <div className={focusedBoardItemId !== undefined && boardItems.some((item) => item.id === focusedBoardItemId) ? 'admin-board-panel focused' : 'admin-board-panel'} ref={panelRef}>
      <div className="admin-board-panel-head">
        <div>
          <strong>파트너 보드 대응</strong>
          <small>지원 요청에 답변하면 파트너 앱 타임라인에 바로 표시됩니다.</small>
        </div>
        <button type="button" onClick={() => { void refresh() }} disabled={loading}>{loading ? '확인 중' : '새로고침'}</button>
      </div>
      <div className="admin-board-response">
        <select value={selectedParentId ?? ''} onChange={(event) => setSelectedParentId(event.target.value ? Number(event.target.value) : undefined)}>
          <option value="">영업건 전체 답변</option>
          {supportRequests.map((item) => (
            <option key={item.id} value={item.id}>{item.title} · {item.supportStatus ?? '접수'}</option>
          ))}
        </select>
        {selectedParent && (
          <div className="admin-selected-request">
            <div>
              <strong>{selectedParent.title}</strong>
              <span>{selectedParent.requestType ?? '지원 요청'} · {selectedParent.supportStatus ?? '접수'} · 회신 {selectedParent.requestedDueDate || '협의 필요'}</span>
            </div>
            <p>{selectedParent.body}</p>
          </div>
        )}
        <div className={`admin-response-command tone-${responseCommand.tone}`}>
          <div>
            <span>{responseCommand.stageLabel}</span>
            <strong>{responseCommand.primaryButtonLabel}</strong>
            <small>{responseCommand.inputPrompt}</small>
          </div>
          <p>{responseCommand.operatorHint}</p>
          <div>
            <span>{responseCommand.recommendedVisibility === 'partner_visible' ? '파트너 공개' : '내부 기록'}</span>
            <span>권장 상태 {responseCommand.recommendedStatus}</span>
            {responseCommand.warningItems.map((item) => <span key={item}>{item}</span>)}
          </div>
          <button type="button" onClick={insertCommandSuggestion}>권장 문구 넣기</button>
        </div>
        <div className="admin-action-pack">
          <div>
            <strong>에이전트 추천 대응</strong>
            <span>{responseActionPack.agentName}</span>
            <small>{responseActionPack.primaryActionLabel} · {responseActionPack.statusActionLabel}</small>
          </div>
          <div>
            {responseActionPack.checklist.map((item) => <span key={item}>{item}</span>)}
          </div>
          <div>
            <button type="button" onClick={insertDraftResponse}>추천 초안</button>
            <button type="button" onClick={insertStatusPlanNote}>상태 메모</button>
            {responseActionPack.qualityPatch && <button type="button" onClick={insertQualityPatch}>부족 항목 보강</button>}
            {statusPlan && <button type="button" onClick={() => { void applyRecommendedStatus() }}>{responseActionPack.statusActionLabel}</button>}
          </div>
        </div>
        <div className={`admin-response-agent tone-${responseAgent.tone}`}>
          <div>
            <strong>{responseAgent.agentName}</strong>
            <span>{responseAgent.slaLabel} · {responseAgent.handoffNote}</span>
            <p>{responseAgent.responseGoal}</p>
          </div>
          <div>
            {responseAgent.checklist.map((item) => <span key={item}>{item}</span>)}
          </div>
          <button type="button" onClick={insertAgentHandoffNote}>인계 메모 넣기</button>
        </div>
        {statusPlan && (
          <div className={`admin-status-plan tone-${statusPlan.tone}`}>
            <div>
              <strong>권장 상태</strong>
              <span>{statusPlan.recommendedStatus}</span>
              <small>{statusPlan.actionLabel}</small>
            </div>
            <div>
              <button type="button" onClick={insertStatusPlanNote}>상태 메모 넣기</button>
              <button type="button" onClick={() => { void applyRecommendedStatus() }}>{statusPlan.actionLabel}</button>
            </div>
          </div>
        )}
        <textarea value={responseBody} onChange={(event) => setResponseBody(event.target.value)} placeholder={responseCommand.inputPrompt} />
        <div className={`admin-response-quality tone-${responseQualityCheck.tone}`}>
          <div>
            <strong>답변 품질 체크</strong>
            <span>{responseQualityCheck.score}점</span>
            <small>{responseQualityCheck.summary}</small>
          </div>
          <div>
            {responseQualityCheck.missingItems.length ? responseQualityCheck.missingItems.map((item) => <span key={item}>{item}</span>) : <span>필수 항목 반영 완료</span>}
          </div>
          {responseQualityCheck.missingItems.length > 0 && <button type="button" onClick={insertQualityPatch}>누락 항목 보강</button>}
        </div>
        <button type="button" className="draft" onClick={insertDraftResponse}>초안 넣기</button>
        <button type="button" onClick={() => { void submitResponse() }} disabled={submitting || !responseBody.trim()}>{submitting ? '전송 중' : responseCommand.primaryButtonLabel}</button>
      </div>
      {supportRequests.length > 0 && (
        <div className="admin-support-status">
          <input value={statusNote} onChange={(event) => setStatusNote(event.target.value)} placeholder="내부 메모 선택 입력" />
          {supportRequests.slice(0, 3).map((item) => (
            <div key={item.id} className={item.id === focusedBoardItemId ? 'focused' : ''}>
              <span>{item.title}</span>
              {(['접수', '답변중', '답변완료', '보류'] as SupportRequestStatus[]).map((status) => (
                <button type="button" className={item.supportStatus === status ? 'active' : ''} key={status} onClick={() => { void updateSupportStatus(item.id, status) }}>{status}</button>
              ))}
            </div>
          ))}
        </div>
      )}
      {agentActionLogs.length > 0 && (
        <div className="admin-agent-action-log">
          <strong>에이전트 처리 이력</strong>
          {agentActionLogs.slice(0, 4).map((log) => (
            <button type="button" key={log.boardItemId} className={`tone-${log.tone}`} onClick={() => setSelectedParentId(log.boardItemId)}>
              <span>{log.agentName.replace(' 에이전트', '')}</span>
              <div>
                <b>{log.requestTitle}</b>
                <small>{log.supportStatus} · 답변 {log.responseCount}건 · 내부메모 {log.internalNoteCount}건 · {log.nextAction}</small>
              </div>
            </button>
          ))}
        </div>
      )}
      <div className="admin-board-timeline">
        {boardItems.slice(0, 5).map((item) => (
          <article key={item.id} className={item.id === focusedBoardItemId ? 'focused' : ''}>
            <span>{boardItemTypeLabel(item.type)}{item.supportStatus ? ` · ${item.supportStatus}` : ''}</span>
            <strong>{item.title}</strong>
            <p>{item.body}</p>
          </article>
        ))}
        {boardItems.length === 0 && <p className="empty-text">아직 파트너 보드 항목이 없습니다.</p>}
      </div>
    </div>
  )
}

function AdminPartners({
  partnerAccounts,
  opportunities,
  listBoardItems,
  refreshPartnerAccounts,
  createPartnerAccount,
  updatePartnerAccount,
  resetPartnerPassword,
}: {
  partnerAccounts: AdminPartnerAccount[]
  opportunities: OpportunityRecord[]
  listBoardItems: (opportunityId: number) => Promise<BoardItemRecord[]>
  refreshPartnerAccounts: () => Promise<void>
  createPartnerAccount: (input: Pick<PartnerAccount, 'partnerName' | 'email' | 'partnerType'>) => Promise<void>
  updatePartnerAccount: (partnerId: number, input: Partial<Pick<PartnerAccount, 'partnerType' | 'status'>>) => Promise<void>
  resetPartnerPassword: (partnerId: number) => Promise<void>
}) {
  const [partnerName, setPartnerName] = useState('')
  const [email, setEmail] = useState('')
  const [partnerType, setPartnerType] = useState<PartnerAccount['partnerType']>('영업 파트너')
  const [error, setError] = useState('')
  const [partnerBoardItems, setPartnerBoardItems] = useState<BoardItemRecord[]>([])
  const typeCounts = ['전략적 파트너', '영업 파트너', '우수 파트너'].map((type) => ({
    type,
    count: partnerAccounts.filter((partner) => partner.partnerType === type).length,
  }))
  const performanceReports = buildAdminPartnerPerformanceReports(partnerAccounts, opportunities, partnerBoardItems)
  const performanceByPartner = new Map(performanceReports.map((report) => [report.partnerId, report]))

  useEffect(() => {
    let cancelled = false
    const loadBoardItems = async () => {
      try {
        const itemGroups = await Promise.all(opportunities.map((opportunity) => listBoardItems(opportunity.id)))
        if (!cancelled) setPartnerBoardItems(itemGroups.flat())
      } catch {
        if (!cancelled) setPartnerBoardItems([])
      }
    }
    void loadBoardItems()
    return () => {
      cancelled = true
    }
  }, [listBoardItems, opportunities])
  const submitPartner = async () => {
    setError('')
    if (!partnerName.trim() || !email.trim()) {
      setError('회사명과 이메일을 입력해주세요.')
      return
    }
    try {
      await createPartnerAccount({ partnerName: partnerName.trim(), email: email.trim(), partnerType })
      setPartnerName('')
      setEmail('')
      setPartnerType('영업 파트너')
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : '파트너 등록에 실패했습니다.')
    }
  }

  return (
    <>
      <AdminHeader title="파트너 관리" desc="승인 상태와 파트너 구분을 관리하고, 추후 금전적 혜택 기준을 붙입니다." />
      <section className="admin-grid">
        <div className="admin-panel">
          <PanelHead title="파트너 구분" desc="전략적/영업/우수 파트너 비중입니다." action="새로고침" onAction={() => { void refreshPartnerAccounts() }} />
          <div className="partner-type-grid">
            {typeCounts.map((item) => <span key={item.type}>{item.type} · {item.count}곳</span>)}
          </div>
        </div>
        <div className="admin-panel">
          <PanelHead title="신규 파트너 등록" desc="기본 승인 대기 상태로 등록합니다." />
          <div className="partner-create-form">
            <label>회사명<input value={partnerName} onChange={(event) => setPartnerName(event.target.value)} placeholder="예: 제로에너지컨설팅" /></label>
            <label>이메일<input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="partner@example.com" /></label>
            <div className="partner-type-picker">
              {(['전략적 파트너', '영업 파트너', '우수 파트너'] as const).map((type) => (
                <button type="button" className={partnerType === type ? 'active' : ''} key={type} onClick={() => setPartnerType(type)}>{type.replace(' 파트너', '')}</button>
              ))}
            </div>
            {error && <small className="form-error">{error}</small>}
            <button type="button" onClick={() => { void submitPartner() }}><ShieldCheck size={16} />승인 대기 등록</button>
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="승인 파트너 목록" desc="승인된 파트너만 실제 앱 로그인이 가능합니다." />
          <div className="partner-admin-list">
            {partnerAccounts.length ? partnerAccounts.map((partner) => (
              <article key={partner.id}>
                <div>
                  <strong>{partner.partnerName}</strong>
                  <small>{partner.email} · {partnerStatusLabel(partner.status)}</small>
                  {performanceByPartner.get(partner.id) && (
                    <div className={`partner-performance-agent tone-${performanceByPartner.get(partner.id)?.tone}`}>
                      <span>{performanceByPartner.get(partner.id)?.score}점</span>
                      <b>{performanceByPartner.get(partner.id)?.actionLabel}</b>
                      <small>{performanceByPartner.get(partner.id)?.summary}</small>
                      <div>
                        {performanceByPartner.get(partner.id)?.reasons.map((reason) => <em key={reason}>{reason}</em>)}
                      </div>
                    </div>
                  )}
                </div>
                <div className="partner-admin-actions">
                  {(['전략적 파트너', '영업 파트너', '우수 파트너'] as const).map((type) => (
                    <button type="button" className={partner.partnerType === type ? 'active' : ''} key={type} onClick={() => { void updatePartnerAccount(partner.id, { partnerType: type }) }}>{type.replace(' 파트너', '')}</button>
                  ))}
                  {(['approved', 'pending', 'blocked'] as const).map((status) => (
                    <button type="button" className={partner.status === status ? 'active' : ''} key={status} onClick={() => { void updatePartnerAccount(partner.id, { status }) }}>{partnerStatusLabel(status)}</button>
                  ))}
                  <button type="button" className="reset-password" onClick={() => { void resetPartnerPassword(partner.id) }}><KeyRound size={14} />임시 비밀번호</button>
                </div>
              </article>
            )) : (
              <div className="empty-opportunity">
                <ShieldCheck size={28} />
                <strong>파트너 목록을 불러오세요.</strong>
                <p>새로고침을 누르면 승인/대기/차단 상태를 확인합니다.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}

function AdminContent({
  materialList,
  newsList,
  createMaterial,
  updateMaterial,
  createNews,
  updateNews,
  toggleMaterialPublished,
  toggleNewsPublished,
}: {
  materialList: MaterialItem[]
  newsList: NewsItem[]
  createMaterial: (input: Omit<MaterialItem, 'id'>) => Promise<void>
  updateMaterial: (material: MaterialItem, input: Partial<Omit<MaterialItem, 'id'>>) => Promise<void>
  createNews: (input: Omit<NewsItem, 'id'>) => Promise<void>
  updateNews: (newsItem: NewsItem, input: Partial<Omit<NewsItem, 'id'>>) => Promise<void>
  toggleMaterialPublished: (material: MaterialItem) => Promise<void>
  toggleNewsPublished: (newsItem: NewsItem) => Promise<void>
}) {
  const [materialForm, setMaterialForm] = useState<Omit<MaterialItem, 'id'>>({
    title: '고객 미팅용 ZEB 체크리스트',
    type: '고객 설명용',
    desc: '아무것도 모르는 영업 파트너도 고객에게 설명할 수 있는 체크리스트',
    published: true,
  })
  const [newsForm, setNewsForm] = useState<Omit<NewsItem, 'id'>>({
    title: 'ZEB 검토 접수 전 필수자료 안내',
    meta: '공지',
    category: '공지',
    excerpt: '주소, 용도, 연면적, 층수, 에너지 자료를 먼저 확인합니다.',
    body: '파트너는 고객 상담 전 기본정보와 도면/고지서 보유 여부를 메모함에 남겨주세요.',
    pinned: true,
    published: true,
  })
  const [editingMaterialId, setEditingMaterialId] = useState<number | null>(null)
  const [editingNewsId, setEditingNewsId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState<'material' | 'news' | ''>('')

  const editingMaterial = materialList.find((material) => material.id === editingMaterialId) ?? null
  const editingNews = newsList.find((newsItem) => newsItem.id === editingNewsId) ?? null

  const submitMaterial = async () => {
    if (!materialForm.title.trim() || !materialForm.desc.trim()) return
    setSubmitting('material')
    try {
      if (editingMaterial) {
        await updateMaterial(editingMaterial, materialForm)
        setEditingMaterialId(null)
        setMaterialForm({
          title: '고객 미팅용 ZEB 체크리스트',
          type: '고객 설명용',
          desc: '아무것도 모르는 영업 파트너도 고객에게 설명할 수 있는 체크리스트',
          published: true,
        })
      } else {
        await createMaterial(materialForm)
      }
    } finally {
      setSubmitting('')
    }
  }

  const submitNews = async () => {
    if (!newsForm.title.trim() || !newsForm.meta.trim()) return
    setSubmitting('news')
    try {
      if (editingNews) {
        await updateNews(editingNews, newsForm)
        setEditingNewsId(null)
        setNewsForm({
          title: 'ZEB 검토 접수 전 필수자료 안내',
          meta: '공지',
          category: '공지',
          excerpt: '주소, 용도, 연면적, 층수, 에너지 자료를 먼저 확인합니다.',
          body: '파트너는 고객 상담 전 기본정보와 도면/고지서 보유 여부를 메모함에 남겨주세요.',
          pinned: true,
          published: true,
        })
      } else {
        await createNews(newsForm)
      }
    } finally {
      setSubmitting('')
    }
  }

  const startMaterialEdit = (material: MaterialItem) => {
    setEditingMaterialId(material.id)
    setMaterialForm({
      title: material.title,
      type: material.type,
      desc: material.desc,
      published: material.published,
    })
  }

  const startNewsEdit = (newsItem: NewsItem) => {
    setEditingNewsId(newsItem.id)
    setNewsForm({
      title: newsItem.title,
      meta: newsItem.meta,
      category: newsItem.category ?? '정책 트렌드',
      excerpt: newsItem.excerpt ?? newsItem.meta,
      body: newsItem.body ?? newsItem.title,
      pinned: newsItem.pinned ?? false,
      published: newsItem.published,
    })
  }

  const cancelMaterialEdit = () => {
    setEditingMaterialId(null)
    setMaterialForm({
      title: '고객 미팅용 ZEB 체크리스트',
      type: '고객 설명용',
      desc: '아무것도 모르는 영업 파트너도 고객에게 설명할 수 있는 체크리스트',
      published: true,
    })
  }

  const cancelNewsEdit = () => {
    setEditingNewsId(null)
    setNewsForm({
      title: 'ZEB 검토 접수 전 필수자료 안내',
      meta: '공지',
      category: '공지',
      excerpt: '주소, 용도, 연면적, 층수, 에너지 자료를 먼저 확인합니다.',
      body: '파트너는 고객 상담 전 기본정보와 도면/고지서 보유 여부를 메모함에 남겨주세요.',
      pinned: true,
      published: true,
    })
  }

  return (
    <>
      <AdminHeader title="자료/공지" desc="고객 설명용, 파트너 필요용, 공지, 정책 트렌드, 제도 사례를 관리합니다." />
      <section className="admin-two-col">
        <div className="admin-panel">
          <PanelHead title={editingMaterial ? '자료 수정' : '자료 등록'} desc="앱 안에서 보기 전용 자료를 발행합니다." />
          <div className="content-form">
            <label>자료 제목<input value={materialForm.title} onChange={(event) => setMaterialForm((current) => ({ ...current, title: event.target.value }))} /></label>
            <label>구분<select value={materialForm.type} onChange={(event) => setMaterialForm((current) => ({ ...current, type: event.target.value as MaterialItem['type'] }))}><option>고객 설명용</option><option>파트너 필요용</option><option>공지</option><option>정책 트렌드</option><option>제도 사례</option></select></label>
            <label>설명<input value={materialForm.desc} onChange={(event) => setMaterialForm((current) => ({ ...current, desc: event.target.value }))} /></label>
            <label className="inline-check"><input type="checkbox" checked={materialForm.published} onChange={(event) => setMaterialForm((current) => ({ ...current, published: event.target.checked }))} />바로 발행</label>
            <div className="content-form-actions">
              <button type="button" onClick={submitMaterial} disabled={submitting === 'material'}>{submitting === 'material' ? '저장 중' : editingMaterial ? '자료 수정' : '자료 등록'}</button>
              {editingMaterial && <button type="button" className="ghost" onClick={cancelMaterialEdit}>취소</button>}
            </div>
          </div>
        </div>
        <div className="admin-panel">
          <PanelHead title={editingNews ? '공지/정책 수정' : '공지/정책 등록'} desc="홈과 자료실의 공지·정책 트렌드·제도 사례 영역에 노출합니다." />
          <div className="content-form">
            <label>제목<input value={newsForm.title} onChange={(event) => setNewsForm((current) => ({ ...current, title: event.target.value }))} /></label>
            <label>카테고리<select value={newsForm.category ?? '정책 트렌드'} onChange={(event) => setNewsForm((current) => ({ ...current, category: event.target.value as NewsItem['category'], meta: event.target.value }))}><option>공지</option><option>정책 트렌드</option><option>제도 사례</option><option>자료</option><option>사례</option><option>가이드</option></select></label>
            <label>요약<input value={newsForm.excerpt ?? ''} onChange={(event) => setNewsForm((current) => ({ ...current, excerpt: event.target.value }))} /></label>
            <label>본문<textarea value={newsForm.body ?? ''} onChange={(event) => setNewsForm((current) => ({ ...current, body: event.target.value }))} /></label>
            <label>메타<input value={newsForm.meta} onChange={(event) => setNewsForm((current) => ({ ...current, meta: event.target.value }))} /></label>
            <label className="inline-check"><input type="checkbox" checked={newsForm.pinned ?? false} onChange={(event) => setNewsForm((current) => ({ ...current, pinned: event.target.checked }))} />상단 고정</label>
            <label className="inline-check"><input type="checkbox" checked={newsForm.published} onChange={(event) => setNewsForm((current) => ({ ...current, published: event.target.checked }))} />바로 발행</label>
            <div className="content-form-actions">
              <button type="button" onClick={submitNews} disabled={submitting === 'news'}>{submitting === 'news' ? '저장 중' : editingNews ? '공지/정책 수정' : '공지/정책 등록'}</button>
              {editingNews && <button type="button" className="ghost" onClick={cancelNewsEdit}>취소</button>}
            </div>
          </div>
        </div>
      </section>
      <section className="admin-two-col">
        <div className="admin-panel">
          <PanelHead title="자료 목록" desc="비공개 자료는 파트너 앱에 표시되지 않습니다." />
          <div className="content-list">
            {materialList.map((material) => (
              <article key={material.id}>
                <div><span>{material.type}</span><strong>{material.title}</strong><p>{material.desc}</p></div>
                <div className="content-list-actions">
                  <button type="button" onClick={() => startMaterialEdit(material)}>수정</button>
                  <button type="button" onClick={() => { void toggleMaterialPublished(material) }}>{material.published ? '발행중' : '비공개'}</button>
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className="admin-panel">
          <PanelHead title="공지/정책 목록" desc="발행중 콘텐츠만 홈과 자료실에 노출됩니다." />
          <div className="content-list">
            {newsList.map((newsItem) => (
              <article key={newsItem.id}>
                <div><span>{newsItem.pinned ? '고정' : newsItem.category ?? newsItem.meta}</span><strong>{newsItem.title}</strong><p>{newsItem.excerpt ?? newsItem.meta}</p></div>
                <div className="content-list-actions">
                  <button type="button" onClick={() => startNewsEdit(newsItem)}>수정</button>
                  <button type="button" onClick={() => { void toggleNewsPublished(newsItem) }}>{newsItem.published ? '발행중' : '비공개'}</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

function AdminSettings({
  dispatchEmails,
  emailDispatchSummary,
  emailOutboxItems,
  refreshEmailOutbox,
  auditLogs,
  refreshAuditLogs,
  runtimeDoctor,
  refreshRuntimeDoctor,
}: {
  dispatchEmails: () => Promise<void>
  emailDispatchSummary: { sent: number; failed: number } | null
  emailOutboxItems: EmailOutboxItem[]
  refreshEmailOutbox: () => Promise<void>
  auditLogs: AuditLogItem[]
  refreshAuditLogs: () => Promise<void>
  runtimeDoctor: RuntimeDoctorReport | null
  refreshRuntimeDoctor: () => Promise<void>
}) {
  return (
    <>
      <AdminHeader title="설정 · 배포 준비" desc="권한, 알림, 기준표, 감사로그, 오픈소스 참고 구조를 배포 전 점검합니다." />
      <section className="admin-grid">
        <div className="admin-panel wide">
          <PanelHead title="운영 상태 점검" desc="배포 전 런타임 모드와 필수 어댑터 설정을 확인합니다." action="다시 확인" onAction={() => { void refreshRuntimeDoctor() }} />
          <div className={runtimeDoctor?.ok ? 'runtime-doctor ok' : 'runtime-doctor blocked'}>
            <strong>{runtimeDoctor ? `${runtimeDoctor.mode} · ${runtimeDoctor.ok ? '준비됨' : '보완 필요'}` : '상태 확인 대기'}</strong>
            <div className="runtime-check-list">
              {(runtimeDoctor?.checks ?? [{ name: 'Runtime Doctor', ok: false, detail: '다시 확인을 눌러 현재 설정을 불러옵니다.' }]).map((check) => (
                <span key={check.name}>
                  {check.ok ? <CheckCircle2 size={16} /> : <ShieldCheck size={16} />}
                  <div><b>{check.name}</b><small>{check.detail}</small></div>
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="admin-panel">
          <PanelHead title="배포 전 필수 기능" desc="런칭 전에 닫혀 있으면 안 되는 운영 기능입니다." />
          <div className="launch-check-grid">
            {launchChecks.map((item) => <span key={item}><CheckCircle2 size={16} />{item}</span>)}
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="에이전트 구성" desc="파트너 지원 요청을 운영 에이전트 단위로 라우팅하는 기준입니다." />
          <div className="agent-profile-grid">
            {adminAgentProfiles.map((profile) => (
              <article key={profile.name}>
                <strong>{profile.name}</strong>
                <p>{profile.responseGoal}</p>
                <div>
                  {profile.triggers.map((trigger) => <span key={trigger}>{trigger}</span>)}
                </div>
                <small>{profile.checklist.join(' · ')}</small>
              </article>
            ))}
          </div>
        </div>
        <div className="admin-panel">
          <PanelHead title="알림/이메일 템플릿" desc="댓글과 상태 변경 시 자동 발송됩니다." action="대기함 새로고침" onAction={() => { void refreshEmailOutbox() }} />
          <div className="template-list">
            {['추가정보 요청', '검토중 변경', '제안 준비', '보류 안내'].map((item) => <button type="button" key={item}><Mail size={16} />{item}</button>)}
          </div>
          <div className="email-dispatch-box">
            <button type="button" onClick={() => { void dispatchEmails() }}><Mail size={16} />대기 이메일 발송</button>
            <span>{emailDispatchSummary ? `성공 ${emailDispatchSummary.sent}건 · 실패 ${emailDispatchSummary.failed}건` : '발송 이력 대기'}</span>
          </div>
          <div className="email-outbox-list">
            {emailOutboxItems.length ? emailOutboxItems.slice(0, 6).map((email) => (
              <article key={email.id} className={email.sendStatus}>
                <Mail size={16} />
                <div>
                  <strong>{emailTemplateLabel(email.template)} · {emailStatusLabel(email.sendStatus)}</strong>
                  <small>{email.to} · 시도 {email.attempts}회{email.providerMessageId ? ` · ${email.providerMessageId}` : ''}{email.lastError ? ` · ${email.lastError}` : ''}</small>
                </div>
              </article>
            )) : <span><Mail size={16} />대기/실패 이메일 없음</span>}
          </div>
        </div>
        <div className="admin-panel">
          <PanelHead title="ZEB 기준표/계산식" desc="관리자 전용이며 파트너 화면에 노출하지 않습니다." />
          <div className="source-stack">
            <span><Database size={16} />에너지 자립률 기준값</span>
            <span><Gauge size={16} />BEMS/원격검침 판단표</span>
            <span><FileCheck2 size={16} />공사비 산정 내부 룰</span>
          </div>
        </div>
        <div className="admin-panel">
          <PanelHead title="감사로그" desc="수정/공유/상태변경/파일 삭제 이력을 확인합니다." action="새로고침" onAction={() => { void refreshAuditLogs() }} />
          <div className="audit-list">
            {auditLogs.length ? auditLogs.slice(0, 6).map((log, index) => (
              <article key={`${log.action}-${log.targetId}-${index}`}>
                <History size={16} />
                <div>
                  <strong>{auditActionLabel(log.action)}</strong>
                  <small>{log.targetType} #{log.targetId} · actor {log.actorId} · {auditMetadataSummary(log.metadata)}</small>
                </div>
              </article>
            )) : ['메모 공유/상태 변경 후 로그 표시', '파일 검사/삭제 후 로그 표시', '이메일 발송 후 로그 표시'].map((item) => <span key={item}><History size={16} />{item}</span>)}
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="오픈소스 참고 구조" desc="코드를 그대로 붙이지 않고 제품 기능 구조에 반영합니다." />
          <div className="oss-grid">
            {openSourceRefs.map((item) => (
              <article key={item.name}>
                <Boxes size={17} />
                <strong>{item.name}</strong>
                <p>{item.use}</p>
              </article>
            ))}
          </div>
        </div>
        <div className="admin-panel wide">
          <PanelHead title="데이터 모델 설계" desc="배포 전 DB와 API가 반드시 맞춰야 하는 핵심 테이블입니다." />
          <div className="schema-grid">
            {dataModels.map((model) => (
              <article key={model.name}>
                <strong>{model.name}</strong>
                <p>{model.fields}</p>
              </article>
            ))}
          </div>
        </div>
        <div className="admin-panel">
          <PanelHead title="상태 플로우" desc="메모 중심 운영의 상태 전이를 고정합니다." />
          <div className="flow-list">
            {statusFlows.map((flow) => <span key={flow}>{flow}</span>)}
          </div>
        </div>
        <div className="admin-panel">
          <PanelHead title="보안/책임 정책" desc="출시 전에 문구와 권한을 함께 잠급니다." />
          <div className="policy-list">
            {securityPolicies.map((policy) => <span key={policy}><ShieldCheck size={16} />{policy}</span>)}
          </div>
        </div>
      </section>
    </>
  )
}

function auditActionLabel(action: string) {
  const labels: Record<string, string> = {
    'session.created': '파트너 로그인',
    'admin_session.created': '관리자 로그인',
    'memo.created': '메모 작성',
    'memo.shared': '메모 공유 접수',
    'memo.status_changed': '메모 상태 변경',
    'memo.comment_created': '댓글 등록',
    'file.registered': '파일 등록',
    'file.scan_status_changed': '파일 검사 상태 변경',
    'file.deleted': '파일 삭제',
    'zeb_case.created': 'ZEB 검토 생성',
    'email.sent': '이메일 발송 성공',
    'email.failed': '이메일 발송 실패',
    'material.created': '자료 등록',
    'material.publish_changed': '자료 공개 상태 변경',
    'news.created': '공지/정책 등록',
    'news.publish_changed': '공지/정책 공개 상태 변경',
    'partner_request.created': '파트너 문의 접수',
  }
  return labels[action] ?? action
}

function auditMetadataSummary(metadata: AuditLogItem['metadata']) {
  const entries = Object.entries(metadata).slice(0, 3)
  if (!entries.length) return '세부정보 없음'
  return entries.map(([key, value]) => `${key}: ${String(value)}`).join(' · ')
}

function emailTemplateLabel(template: EmailOutboxItem['template']) {
  const labels: Record<EmailOutboxItem['template'], string> = {
    'memo.shared': '메모 공유',
    'memo.status_changed': '상태 변경',
    'memo.comment': '댓글 알림',
    'partner.invited': '파트너 초대',
    'partner.password_reset': '비밀번호 재발급',
    'partner.request_submitted': '파트너 문의 접수',
    'board.support_requested': '보드 지원 요청',
    'board.admin_responded': '보드 답변 등록',
    'board.partner_acknowledged': '답변 확인',
    'provider.preflight': '이메일 점검',
  }
  return labels[template]
}

function emailStatusLabel(status: EmailOutboxItem['sendStatus']) {
  if (status === 'sent') return '발송 완료'
  if (status === 'failed') return '실패'
  return '대기'
}

function formatKrw(value: number) {
  if (!value) return '금액 미정'
  if (value >= 100_000_000) return `${(value / 100_000_000).toFixed(value % 100_000_000 === 0 ? 0 : 1)}억`
  return `${Math.round(value / 10_000).toLocaleString('ko-KR')}만원`
}

function partnerStatusLabel(status: PartnerAccount['status']) {
  if (status === 'approved') return '승인'
  if (status === 'pending') return '대기'
  return '차단'
}

function AdminMemoTable({ memoList, compact, onPick }: { memoList: Memo[]; compact?: boolean; onPick?: (id: number) => void }) {
  const list = compact ? memoList.slice(0, 4) : memoList
  return (
    <div className="admin-table">
      <div className="admin-table-head"><span>메모</span><span>파트너</span><span>구분</span><span>상태</span></div>
      {list.map((memo) => (
        <button type="button" className="admin-table-row" key={memo.id} onClick={() => onPick?.(memo.id)}>
          <strong>{memo.title}</strong>
          <span>{memo.partner}</span>
          <span>{memo.partnerType}</span>
          <StatusPill status={memo.status} />
        </button>
      ))}
    </div>
  )
}

function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {action && <button type="button" onClick={onAction}>{action}<ChevronRight size={15} /></button>}
    </div>
  )
}

function PageTitle({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="page-title">
      <h1>{title}</h1>
      <p>{desc}</p>
    </div>
  )
}

function PanelHead({ title, desc, action, onAction }: { title: string; desc: string; action?: string; onAction?: () => void }) {
  return (
    <div className="panel-headline">
      <div><h2>{title}</h2><p>{desc}</p></div>
      {action && <button type="button" onClick={onAction}>{action}</button>}
    </div>
  )
}

function AdminHeader({ title, desc }: { title: string; desc: string }) {
  return (
    <header className="admin-header">
      <div><h1>{title}</h1><p>{desc}</p></div>
      <div className="admin-top-actions"><button type="button">검색</button><button type="button">등록</button></div>
    </header>
  )
}

function StatusPill({ status }: { status: MemoStatus }) {
  return <span className={`status-pill status-${status.replace(/\s/g, '-')}`}>{status}</span>
}

function extractAddressHint(body: string) {
  const match = body.match(/([가-힣]+(?:시|도)\s?[가-힣]+(?:구|군|시)?)/)
  return match?.[1] ?? ''
}

function extractBuildingUseHint(body: string) {
  if (/공장|제조/i.test(body)) return '공장'
  if (/업무|사무|오피스/i.test(body)) return '업무시설'
  if (/학교|교육/i.test(body)) return '교육연구시설'
  if (/병원|의료/i.test(body)) return '의료시설'
  if (/공공|관공서|청사/i.test(body)) return '공공업무시설'
  return ''
}

export default App
