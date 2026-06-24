import { ChevronRight } from 'lucide-react'
import type { MemoStatus } from '../types/domain'

export function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {action && <button type="button" onClick={onAction}>{action}<ChevronRight size={15} /></button>}
    </div>
  )
}

export function PageTitle({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="page-title">
      <h1>{title}</h1>
      <p>{desc}</p>
    </div>
  )
}

export function StatusPill({ status }: { status: MemoStatus }) {
  return <span className={`status-pill status-${status.replace(/\s/g, '-')}`}>{status}</span>
}
