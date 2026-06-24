export function PanelHead({ title, desc, action, onAction }: { title: string; desc: string; action?: string; onAction?: () => void }) {
  return (
    <div className="panel-headline">
      <div><h2>{title}</h2><p>{desc}</p></div>
      {action && <button type="button" onClick={onAction}>{action}</button>}
    </div>
  )
}

export function AdminHeader({ title, desc }: { title: string; desc: string }) {
  return (
    <header className="admin-header">
      <div><h1>{title}</h1><p>{desc}</p></div>
      <div className="admin-top-actions"><button type="button">검색</button><button type="button">등록</button></div>
    </header>
  )
}
