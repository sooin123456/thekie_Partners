import { useState } from 'react'
import { LockKeyhole } from 'lucide-react'

export function LoginScreen({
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
        <div className="login-brand">THEKIE Partners</div>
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
