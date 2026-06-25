import { useEffect, useMemo, useState } from 'react'
import { alerts as seedAlerts, materials as seedMaterials, memos as seedMemos, news as seedNews } from './data/mockData'
import { countPendingOpportunityAlerts } from './client/partnerAlerts'
import { runtimeApiClient } from './client/runtimeClient'
import type { AdminOpportunityCreateInput } from './client/apiClient'
import { prependUniqueById, replaceById } from './client/appCollectionUpdates'
import { createAdminLoginSuccessPlan, createPartnerLoginSuccessPlan } from './client/appLoginSuccessPlans'
import type { PartnerOpportunityFilter } from './client/partnerOpportunityFilters'
import { clearSession, loadSession, saveSession } from './client/sessionStore'
import { createAppSessionBootstrap } from './client/appSessionBootstrap'
import { loadAdminSessionData, loadPartnerSessionData, toBoardSummaryMap } from './client/appSessionDataLoaders'
import { createAdminLogoutStatePatch, createAdminSessionStatePatch, createInvalidSessionStatePatch, createPartnerLogoutStatePatch, createPartnerSessionStatePatch } from './client/appSessionStateAdapters'
import { createAdminNavigationDecision, createPartnerNavigationDecision } from './client/appNavigationDecisions'
import { createStoredSessionRestorePlan } from './client/appStoredSessionPlans'
import { getPartnerScrollContainerSelector } from './client/appScrollTargets'
import { MaterialCenter } from './components/PartnerMaterialCenter'
import { BoardInbox } from './components/PartnerMemoInbox'
import { AdminApp } from './screens/AdminAppScreen'
import { LoginScreen } from './screens/LoginScreen'
import { AlertCenter } from './screens/PartnerAlertCenter'
import { PartnerRequestFlowScreen } from './screens/PartnerRequestFlowScreen'
import { ZebReview } from './screens/PartnerZebReview'
import { PartnerHeader, PartnerTabs } from './components/PartnerLayoutParts'
import { shouldHidePartnerTabs } from './client/partnerNavigationPresentation'
import { MyPage } from './screens/PartnerMyPage'
import { OpportunityMemoAction, OpportunityProgressAction, OpportunitySupportAction } from './components/OpportunityActionForms'
import { PartnerHome, PartnerOpportunityDetail, PartnerOpportunityList } from './components/PartnerOpportunityBoard'
import { scanLabel } from './lib/fileUtils'
import { cloneMemo, extractAddressHint, extractBuildingUseHint } from './lib/memoUtils'
import type { AdminView, AlertItem, AppMode, MaterialItem, Memo, MemoStatus, NewsItem, PartnerView } from './types/domain'
import type { AdminBoardInboxItem, AdminPartnerAccount, AdminZebCaseView, AuditLogItem, BoardItemRecord, BoardItemVisibility, EmailOutboxItem, InternalMemoNote, OpportunityRecord, PartnerAccount, PartnerOpportunityBoardSummary, PartnerProfileSummary, PartnerRequestKind, PartnerRequestRecord, ProgressResultStatus, ReviewFile, SupportRequestStatus, SupportRequestType } from './types/productionContracts'
import type { RuntimeDoctorReport } from './types/runtimeDoctor'
import './App.css'

function App() {
  const initialSession = useMemo(() => loadSession(typeof window === 'undefined' ? undefined : window.localStorage), [])
  const initialAppSession = useMemo(() => createAppSessionBootstrap(initialSession), [initialSession])
  const [mode, setMode] = useState<AppMode>(initialAppSession.mode)
  const [partnerView, setPartnerView] = useState<PartnerView>('home')
  const [partnerOpportunityFilter, setPartnerOpportunityFilter] = useState<PartnerOpportunityFilter>('전체')
  const [adminView, setAdminView] = useState<AdminView>('dashboard')
  const [selectedMemoId, setSelectedMemoId] = useState(1)
  const [partnerToken, setPartnerToken] = useState(initialAppSession.partnerToken)
  const [adminToken, setAdminToken] = useState(initialAppSession.adminToken)
  const [partnerName, setPartnerName] = useState(initialAppSession.partnerName)
  const [adminName, setAdminName] = useState(initialAppSession.adminName)
  const [memoList, setMemoList] = useState<Memo[]>(() => seedMemos.map(cloneMemo))
  const [materialList, setMaterialList] = useState<MaterialItem[]>(() => seedMaterials.map((item) => ({ ...item })))
  const [newsList, setNewsList] = useState<NewsItem[]>(() => seedNews.map((item) => ({ ...item })))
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

  const scrollPartnerMainTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    document.querySelector(getPartnerScrollContainerSelector())?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const addAlert = (alert: AlertItem) => setAlertList((current) => [alert, ...current])

  const markAlertRead = (targetAlert: AlertItem) => {
    setAlertList((current) => current.map((alert) => (alert === targetAlert ? { ...alert, read: true } : alert)))
  }

  const updateMemo = (memo: Memo) => {
    setMemoList((current) => replaceById(current, memo))
    setSelectedMemoId(memo.id)
  }

  const applyPartnerSessionState = (sessionData: Parameters<typeof createPartnerSessionStatePatch>[0]) => {
    const patch = createPartnerSessionStatePatch(sessionData)
    setMemoList(patch.memoList)
    setPartnerProfile(patch.partnerProfile)
    setPartnerOpportunities(patch.partnerOpportunities)
    setPartnerBoardSummaries(patch.partnerBoardSummaries)
    setSelectedOpportunityId(patch.selectedOpportunityId)
    setOpportunityBoardItems(patch.opportunityBoardItems)
  }

  const applyAdminSessionState = (sessionData: Parameters<typeof createAdminSessionStatePatch>[0]) => {
    const patch = createAdminSessionStatePatch(sessionData)
    setPartnerRequests(patch.partnerRequests)
    setAdminBoardInbox(patch.adminBoardInbox)
    setOpportunities(patch.opportunities)
  }

  const applyPartnerLogoutState = () => {
    const patch = createPartnerLogoutStatePatch()
    setPartnerToken(patch.partnerToken)
    setPartnerName(patch.partnerName)
    setPartnerProfile(patch.partnerProfile)
    setPartnerOpportunities(patch.partnerOpportunities)
    setPartnerBoardSummaries(patch.partnerBoardSummaries)
    setSelectedOpportunityId(patch.selectedOpportunityId)
    setOpportunityBoardItems(patch.opportunityBoardItems)
    setMode(patch.mode)
  }

  const applyAdminLogoutState = () => {
    const patch = createAdminLogoutStatePatch({ hasPartnerSession: Boolean(partnerToken) })
    setAdminToken(patch.adminToken)
    setAdminName(patch.adminName)
    setMode(patch.mode)
  }

  const applyInvalidSessionState = () => {
    const patch = createInvalidSessionStatePatch()
    setPartnerToken(patch.partnerToken)
    setAdminToken(patch.adminToken)
    setPartnerName(patch.partnerName)
    setAdminName(patch.adminName)
    setMode(patch.mode)
  }

  const createMemo = async (body: string) => {
    const memo = await runtimeApiClient.createMemo(partnerToken, body)
    setMemoList((current) => [memo, ...current])
    setSelectedMemoId(memo.id)
    setPartnerView('board')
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
    setPartnerBoardSummaries(toBoardSummaryMap(nextBoardSummaries))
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
    setPartnerOpportunities((current) => prependUniqueById(current, opportunity))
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
    setOpportunityBoardItems((current) => prependUniqueById(current, item))
    await refreshPartnerOpportunities()
    addAlert({
      title: '영업 메모 저장',
      body: item.title,
      meta: '영업건 보드에 기록됨',
      action: { type: 'opportunity', opportunityId, label: '영업건 열기' },
    })
    return item
  }

  const createOpportunitySupportAction = async (opportunityId: number, input: { title: string; body: string; requestType: SupportRequestType; requestedDueDate?: string }) => {
    const item = await runtimeApiClient.createOpportunitySupportRequest(partnerToken, opportunityId, input)
    setOpportunityBoardItems((current) => prependUniqueById(current, item))
    await refreshPartnerOpportunities()
    addAlert({
      title: '지원 요청 접수',
      body: `${item.requestType ?? '지원 요청'} · ${item.title}`,
      meta: 'THEKIE 확인 대기',
      action: { type: 'opportunity', opportunityId, label: '요청 보기' },
    })
    return item
  }

  const createOpportunityProgressAction = async (opportunityId: number, input: { resultStatus: ProgressResultStatus; amountKrw?: number; expectedCloseDate?: string; winProbability?: number; body: string }) => {
    const item = await runtimeApiClient.createOpportunityProgressResult(partnerToken, opportunityId, input)
    setOpportunityBoardItems((current) => prependUniqueById(current, item))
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
    return item
  }

  const acknowledgeAdminResponse = async (opportunityId: number, boardItemId: number) => {
    const item = await runtimeApiClient.acknowledgeAdminResponse(partnerToken, opportunityId, boardItemId)
    setOpportunityBoardItems((current) => prependUniqueById(current, item))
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
    setPartnerRequests((current) => prependUniqueById(current, request))
    setSelectedMemoId(request.sourceMemoId)
    addAlert({
      title: '게시글 접수',
      body: `${request.title} 게시글이 THEKIE 검토 게시판에 공유되었습니다.`,
      meta: '앱 알림 + 관리자 이메일 대기함 등록',
    })
  }

  const createPartnerAccount = async (input: Pick<PartnerAccount, 'partnerName' | 'email' | 'partnerType'>) => {
    const created = await runtimeApiClient.createPartner(adminToken, input)
    setPartnerAccounts((current) => prependUniqueById(current, created))
    addAlert({
      title: '신규 파트너 등록',
      body: `${created.partnerName} 파트너가 ${partnerStatusLabel(created.status)} 상태로 등록되었습니다.`,
      meta: '관리자 파트너 운영',
    })
  }

  const updatePartnerAccount = async (partnerId: number, input: Partial<Pick<PartnerAccount, 'partnerType' | 'status'>>) => {
    const updated = await runtimeApiClient.updatePartner(adminToken, partnerId, input)
    setPartnerAccounts((current) => replaceById(current, updated))
    addAlert({
      title: '파트너 정보 변경',
      body: `${updated.partnerName} · ${updated.partnerType} · ${partnerStatusLabel(updated.status)}`,
      meta: '관리자 파트너 운영',
    })
  }

  const resetPartnerPassword = async (partnerId: number) => {
    const result = await runtimeApiClient.resetPartnerPassword(adminToken, partnerId)
    setPartnerAccounts((current) => replaceById(current, result.partner))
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
    setOpportunities((current) => prependUniqueById(current, opportunity))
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
    setOpportunities((current) => replaceById(current, updated))
    addAlert({
      title: '영업기회 업데이트',
      body: `${updated.title} · ${updated.stage} · ${updated.priority}`,
      meta: '관리자 파이프라인',
    })
  }

  const createAdminOpportunity = async (input: AdminOpportunityCreateInput) => {
    const opportunity = await runtimeApiClient.createOpportunity(adminToken, input)
    setOpportunities((current) => prependUniqueById(current, opportunity))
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
    setAdminZebCases((current) => prependUniqueById(current, zebCase))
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
    setMaterialList((current) => prependUniqueById(current, material))
    addAlert({
      title: '자료 등록',
      body: `${material.title} 자료가 ${material.published ? '발행' : '비공개'} 상태로 등록되었습니다.`,
      meta: '관리자 자료/공지',
    })
  }

  const updateMaterial = async (material: MaterialItem, input: Partial<Omit<MaterialItem, 'id'>>) => {
    const updated = await runtimeApiClient.updateMaterial(adminToken, material.id, input)
    setMaterialList((current) => replaceById(current, updated))
    addAlert({
      title: '자료 수정',
      body: `${updated.title} 자료 내용이 갱신되었습니다.`,
      meta: updated.published ? '파트너 앱 노출중' : '비공개 자료',
    })
  }

  const createNews = async (input: Omit<NewsItem, 'id'>) => {
    const createdNews = await runtimeApiClient.createNews(adminToken, input)
    setNewsList((current) => prependUniqueById(current, createdNews))
    addAlert({
      title: '공지/정책 등록',
      body: `${createdNews.title} 콘텐츠가 ${createdNews.published ? '발행' : '비공개'} 상태로 등록되었습니다.`,
      meta: '관리자 자료/공지',
    })
  }

  const updateNews = async (newsItem: NewsItem, input: Partial<Omit<NewsItem, 'id'>>) => {
    const updated = await runtimeApiClient.updateNews(adminToken, newsItem.id, input)
    setNewsList((current) => replaceById(current, updated))
    addAlert({
      title: '공지/정책 수정',
      body: `${updated.title} 콘텐츠 내용이 갱신되었습니다.`,
      meta: updated.published ? '파트너 앱 노출중' : '비공개 콘텐츠',
    })
  }

  const toggleMaterialPublished = async (material: MaterialItem) => {
    const updated = await runtimeApiClient.setMaterialPublished(adminToken, material.id, !material.published)
    setMaterialList((current) => replaceById(current, updated))
  }

  const toggleNewsPublished = async (newsItem: NewsItem) => {
    const updated = await runtimeApiClient.setNewsPublished(adminToken, newsItem.id, !newsItem.published)
    setNewsList((current) => replaceById(current, updated))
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
    const decision = createPartnerNavigationDecision({ partnerToken, view })
    setMode(decision.mode)
    if (decision.mode === 'login') {
      return
    }
    setPartnerView(decision.partnerView)
    if (decision.refreshTasks.includes('partnerOpportunities')) {
      void refreshPartnerOpportunities()
    }
    if (decision.shouldScrollTop) {
      scrollPartnerMainTop()
    }
  }

  const openPartnerOpportunities = (filter: PartnerOpportunityFilter = '전체') => {
    setPartnerOpportunityFilter(filter)
    openPartner('opportunities')
  }

  const openAdmin = (view: AdminView = 'dashboard') => {
    const decision = createAdminNavigationDecision({ adminToken, view })
    setAdminView(decision.adminView)
    setMode(decision.mode)
    if (decision.mode === 'adminLogin') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (decision.refreshTasks.includes('opportunities')) {
      void refreshOpportunities()
    }
    if (decision.refreshTasks.includes('adminBoardInbox')) {
      void refreshAdminBoardInbox()
    }
    if (decision.refreshTasks.includes('adminZebCases')) {
      void refreshAdminZebCases()
    }
    if (decision.refreshTasks.includes('auditLogs')) {
      void refreshAuditLogs()
    }
    if (decision.refreshTasks.includes('emailOutbox')) {
      void refreshEmailOutbox()
    }
    if (decision.refreshTasks.includes('runtimeDoctor')) {
      void refreshRuntimeDoctor()
    }
    if (decision.refreshTasks.includes('partnerAccounts')) {
      void refreshPartnerAccounts()
    }
    if (decision.refreshTasks.includes('internalMemoNotes')) {
      void refreshInternalMemoNotes()
    }
    if (decision.shouldScrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const logoutPartner = () => {
    clearSession(typeof window === 'undefined' ? undefined : window.localStorage)
    applyPartnerLogoutState()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const logoutAdmin = () => {
    clearSession(typeof window === 'undefined' ? undefined : window.localStorage)
    applyAdminLogoutState()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const loginPartner = async (email: string, password: string) => {
    const session = await runtimeApiClient.login(email, password)
    const plan = createPartnerLoginSuccessPlan(session)
    saveSession(typeof window === 'undefined' ? undefined : window.localStorage, session)
    setPartnerToken(plan.token)
    setPartnerName(plan.displayName)
    const sessionData = await loadPartnerSessionData(runtimeApiClient, plan.token)
    applyPartnerSessionState(sessionData)
    if (plan.shouldRefreshPublishedContent) {
      await refreshPublishedContent()
    }
    setPartnerView(plan.partnerView)
    setMode(plan.mode)
    if (plan.shouldScrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const loginAdmin = async (email: string, password: string) => {
    const session = await runtimeApiClient.loginAdmin(email, password)
    const plan = createAdminLoginSuccessPlan({ session, requestedView: adminView })
    saveSession(typeof window === 'undefined' ? undefined : window.localStorage, session)
    setAdminToken(plan.token)
    setAdminName(plan.displayName)
    const sessionData = await loadAdminSessionData(runtimeApiClient, plan.token)
    applyAdminSessionState(sessionData)
    if (plan.shouldRefreshPublishedContent) {
      await refreshPublishedContent()
    }
    setMode(plan.mode)
    if (plan.followUpLoads.includes('runtimeDoctor')) {
      const report = await runtimeApiClient.getRuntimeDoctor(plan.token)
      setRuntimeDoctor(report)
    }
    if (plan.followUpLoads.includes('emailOutbox')) {
      const outbox = await runtimeApiClient.listEmailOutbox(plan.token, 20)
      setEmailOutboxItems(outbox)
    }
    if (plan.followUpLoads.includes('adminZebCases')) {
      const cases = await runtimeApiClient.listAdminZebCases(plan.token)
      setAdminZebCases(cases)
    }
    if (plan.shouldScrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  useEffect(() => {
    if (!initialSession?.token) return

    let cancelled = false

    const validateStoredSession = async () => {
      try {
        const session = await runtimeApiClient.getSession(initialSession.token)
        if (cancelled) return

        const plan = createStoredSessionRestorePlan(session)
        saveSession(typeof window === 'undefined' ? undefined : window.localStorage, session)
        if (plan.role === 'admin') {
          setAdminToken(plan.token)
          setAdminName(plan.displayName)
          setMode(plan.mode)
          const [sessionData] = await Promise.all([
            loadAdminSessionData(runtimeApiClient, plan.token),
            plan.shouldRefreshPublishedContent ? refreshPublishedContent() : Promise.resolve(),
          ])
          if (!cancelled) {
            applyAdminSessionState(sessionData)
          }
          return
        }

        setPartnerToken(plan.token)
        setPartnerName(plan.displayName)
        const [sessionData] = await Promise.all([
          loadPartnerSessionData(runtimeApiClient, plan.token),
          plan.shouldRefreshPublishedContent ? refreshPublishedContent() : Promise.resolve(),
        ])
        if (!cancelled) {
          applyPartnerSessionState(sessionData)
          setMode(plan.mode)
        }
      } catch {
        if (cancelled) return
        clearSession(typeof window === 'undefined' ? undefined : window.localStorage)
        applyInvalidSessionState()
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
        description="THEKIE Partners는 승인된 파트너만 영업건, 게시판, 자료실을 사용할 수 있는 협업 플랫폼입니다."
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
        description="파트너 게시글, 영업건, 답변 처리, 파트너 관리는 관리자 계정으로만 접근합니다."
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
          {partnerView === 'customerRegistration' && <PartnerRequestFlowScreen kind="customerRegistration" createPartnerRequest={createPartnerRequest} openPartner={openPartner} />}
          {partnerView === 'quoteRequest' && <PartnerRequestFlowScreen kind="quoteRequest" createPartnerRequest={createPartnerRequest} openPartner={openPartner} />}
          {(partnerView === 'board' || partnerView === 'memo') && <BoardInbox memoList={memoList} selectedMemo={selectedMemo} setSelectedMemoId={setSelectedMemoId} openPartner={openPartner} createMemo={createMemo} editMemo={editMemo} shareMemo={shareMemo} addMemoComment={addMemoComment} />}
          {partnerView === 'zeb' && <ZebReview partnerToken={partnerToken} addAlert={addAlert} refreshAdminZebCases={refreshAdminZebCases} openPartner={openPartner} />}
          {partnerView === 'materials' && <MaterialCenter materialList={materialList.filter((item) => item.published)} newsList={newsList.filter((item) => item.published)} />}
          {partnerView === 'alerts' && <AlertCenter alerts={alertList} openPartner={openPartner} openOpportunity={(id) => { void openOpportunity(id) }} markAlertRead={markAlertRead} />}
          {partnerView === 'my' && <MyPage profile={partnerProfile} refreshProfile={refreshPartnerProfile} openAdmin={openAdmin} logoutPartner={logoutPartner} openPartner={openPartner} />}
        </main>
        {!shouldHidePartnerTabs(partnerView) && <PartnerTabs active={partnerView} openPartner={openPartner} />}
      </div>
    </div>
  )
}

function partnerStatusLabel(status: PartnerAccount['status']) {
  if (status === 'approved') return '승인'
  if (status === 'pending') return '대기'
  return '차단'
}

export default App
