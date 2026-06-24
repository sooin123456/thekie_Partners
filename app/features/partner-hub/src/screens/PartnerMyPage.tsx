import { useEffect, useState } from 'react'
import { Bell, CheckCircle2, ChevronRight, KeyRound, LayoutDashboard, Mail, Send, UserRound } from 'lucide-react'
import type { PartnerView } from '../types/domain'
import type { PartnerProfileSummary, PartnerRequestKind } from '../types/productionContracts'
import { PageTitle } from '../components/SharedUi'

export function MyPage({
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
