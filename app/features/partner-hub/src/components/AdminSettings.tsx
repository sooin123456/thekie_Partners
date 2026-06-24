import { Boxes, CheckCircle2, Database, FileCheck2, Gauge, History, Mail, ShieldCheck } from 'lucide-react'
import { dataModels, launchChecks, openSourceRefs, securityPolicies, statusFlows } from '../data/mockData'
import { adminAgentProfiles } from '../client/adminResponseAgents'
import type { AuditLogItem, EmailOutboxItem } from '../types/productionContracts'
import type { RuntimeDoctorReport } from '../types/runtimeDoctor'
import { AdminHeader, PanelHead } from './AdminLayoutParts'

export function AdminSettings({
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
