import { useEffect, useState } from 'react'
import { KeyRound, ShieldCheck } from 'lucide-react'
import { buildAdminPartnerPerformanceReports } from '../client/adminPartnerPerformance'
import type { AdminPartnerAccount, BoardItemRecord, OpportunityRecord, PartnerAccount } from '../types/productionContracts'
import { AdminHeader, PanelHead } from './AdminLayoutParts'

export function AdminPartners({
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

function partnerStatusLabel(status: PartnerAccount['status']) {
  if (status === 'approved') return '승인'
  if (status === 'pending') return '대기'
  return '차단'
}
