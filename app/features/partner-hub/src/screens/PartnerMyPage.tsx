import { useEffect } from 'react'
import { Bell, CheckCircle2, ChevronRight, FileText, KeyRound, LayoutDashboard, Mail, UserPlus, UserRound } from 'lucide-react'
import type { PartnerView } from '../types/domain'
import type { PartnerProfileSummary } from '../types/productionContracts'
import { PageTitle } from '../components/SharedUi'

export function MyPage({
  profile,
  refreshProfile,
  openAdmin,
  logoutPartner,
  openPartner,
}: {
  profile: PartnerProfileSummary | null
  refreshProfile: () => Promise<void>
  openAdmin: () => void
  logoutPartner: () => void
  openPartner: (view: PartnerView) => void
}) {
  useEffect(() => {
    if (!profile) void refreshProfile()
  }, [profile, refreshProfile])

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
        <p>{profile?.benefitSummary ?? '영업건 등록과 게시판 공유 성과를 기준으로 혜택 후보가 누적됩니다.'}</p>
        <div>
          {(profile?.recommendedActions ?? ['영업 상담 내용을 게시판에 공유']).map((action) => (
            <span key={action}><CheckCircle2 size={14} />{action}</span>
          ))}
        </div>
      </section>
      <section className="partner-request-card">
        <strong>작업 시작</strong>
        <p>입력, 확인, 완료 화면을 거쳐 THEKIE에 접수됩니다.</p>
        <div className="request-launch-grid">
          <button type="button" onClick={() => openPartner('customerRegistration')}>
            <UserPlus size={18} />
            <span>영업건 등록</span>
            <small>고객 정보와 니즈 게시</small>
          </button>
          <button type="button" onClick={() => openPartner('quoteRequest')}>
            <FileText size={18} />
            <span>견적 요청</span>
            <small>제품/수량/특이사항 게시</small>
          </button>
        </div>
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
