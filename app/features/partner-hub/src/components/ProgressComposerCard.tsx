import type { PartnerProgressResultComposer } from '../client/partnerActionTemplates'

type ProgressComposerCardProps = {
  composer: PartnerProgressResultComposer
  onApply: () => void
  onQuestion: (question: string) => void
}

export function ProgressComposerCard({ composer, onApply, onQuestion }: ProgressComposerCardProps) {
  return (
    <div className={`progress-composer-agent tone-${composer.tone}`}>
      <div>
        <strong>{composer.agentName}</strong>
        <span>{composer.shareReadiness}</span>
        <small>{composer.primaryActionLabel}</small>
      </div>
      <div>
        {composer.missingFields.length ? composer.missingFields.map((field) => <span key={field}>{field}</span>) : <span>바로 공유 가능</span>}
      </div>
      <div>
        <button type="button" onClick={onApply}>{composer.primaryActionLabel}</button>
        {composer.quickQuestions.map((question) => (
          <button type="button" key={question} onClick={() => onQuestion(question)}>{question}</button>
        ))}
      </div>
    </div>
  )
}
