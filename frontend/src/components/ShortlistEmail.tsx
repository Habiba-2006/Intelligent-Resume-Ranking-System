import { useState } from 'react'
import './ShortlistEmail.css'

const API_URL = 'http://127.0.0.1:8000'

type Recipient = {
  id: number
  name: string
  rank: number
  score: number
  email: string | null
}

type Preview = {
  emailConfigured: boolean
  subject: string
  body: string
  candidates: Recipient[]
}

type SendResult = {
  id: number
  name?: string
  status: 'sent' | 'skipped' | 'failed'
  detail?: string
}

type Props = {
  sessionId?: number | null
}

function errorText(data: unknown, fallback: string): string {
  const detail = (data as { detail?: unknown })?.detail
  return typeof detail === 'string' ? detail : fallback
}

// Email the top-selected candidates. Nothing is sent until the
// recruiter reviews the message and presses "Send email".
function ShortlistEmail({ sessionId }: Props) {
  const [preview, setPreview] = useState<Preview | null>(null)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState<SendResult[] | null>(null)

  if (!sessionId) {
    return null
  }

  async function openPreview() {
    setLoading(true)
    setError('')
    setResults(null)

    try {
      const response = await fetch(
        `${API_URL}/ranking-history/${sessionId}/shortlist-email/preview`
      )
      const data = await response.json()

      if (!response.ok) {
        throw new Error(errorText(data, 'Unable to prepare the email.'))
      }

      const loaded = data as Preview
      setPreview(loaded)
      setSubject(loaded.subject)
      setBody(loaded.body)
      setSelected(
        new Set(
          loaded.candidates.filter((c) => c.email).map((c) => c.id)
        )
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to prepare the email.'
      )
    } finally {
      setLoading(false)
    }
  }

  function toggle(id: number) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  async function sendEmail() {
    if (!preview || selected.size === 0) {
      return
    }

    const confirmed = window.confirm(
      `Send this email to ${selected.size} shortlisted candidate(s)?`
    )

    if (!confirmed) {
      return
    }

    setSending(true)
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/ranking-history/${sessionId}/shortlist-email/send`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            candidateIds: Array.from(selected),
            subject,
            body,
          }),
        }
      )
      const data = await response.json()

      if (!response.ok) {
        throw new Error(errorText(data, 'Unable to send the email.'))
      }

      setResults((data as { results: SendResult[] }).results)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send the email.'
      )
    } finally {
      setSending(false)
    }
  }

  const sentCount = results?.filter((r) => r.status === 'sent').length ?? 0

  return (
    <div className="results-panel shortlist-email">
      <div className="results-panel-heading">
        <h3>Notify Shortlisted Candidates</h3>
        <p>
          Review the message first. Emails are sent only after you press
          the Send email button.
        </p>
      </div>

      {!preview && (
        <button
          type="button"
          className="shortlist-email-btn"
          onClick={openPreview}
          disabled={loading}
        >
          {loading ? 'Preparing…' : 'Prepare email to top candidates'}
        </button>
      )}

      {error && (
        <p className="shortlist-email-error" role="alert">
          {error}
        </p>
      )}

      {preview && (
        <div className="shortlist-email-form">
          {!preview.emailConfigured && (
            <p className="shortlist-email-error" role="alert">
              Email service is not configured. Add SMTP_EMAIL and
              SMTP_PASSWORD to backend/.env to enable sending.
            </p>
          )}

          <fieldset className="shortlist-email-recipients">
            <legend>Recipients</legend>
            {preview.candidates.map((c) => (
              <label key={c.id} className={c.email ? '' : 'is-disabled'}>
                <input
                  type="checkbox"
                  checked={selected.has(c.id)}
                  disabled={!c.email}
                  onChange={() => toggle(c.id)}
                />
                <span>
                  #{c.rank} {c.name}
                </span>
                <small>{c.email ?? 'No email found in resume'}</small>
              </label>
            ))}
          </fieldset>

          <label className="shortlist-email-field">
            Subject
            <input
              value={subject}
              maxLength={200}
              onChange={(e) => setSubject(e.target.value)}
            />
          </label>

          <label className="shortlist-email-field">
            Message (use {'{name}'} for the candidate name)
            <textarea
              rows={9}
              value={body}
              maxLength={5000}
              onChange={(e) => setBody(e.target.value)}
            />
          </label>

          <div className="shortlist-email-actions">
            <button
              type="button"
              className="shortlist-email-btn"
              onClick={sendEmail}
              disabled={
                sending ||
                selected.size === 0 ||
                !preview.emailConfigured ||
                !subject.trim() ||
                !body.trim()
              }
            >
              {sending ? 'Sending…' : `Send email (${selected.size})`}
            </button>

            <button
              type="button"
              className="shortlist-email-btn secondary"
              onClick={() => {
                setPreview(null)
                setResults(null)
              }}
              disabled={sending}
            >
              Cancel
            </button>
          </div>

          {results && (
            <div className="shortlist-email-results" role="status">
              <strong>
                {sentCount} of {results.length} email(s) sent.
              </strong>
              <ul>
                {results.map((r) => (
                  <li key={r.id} className={`is-${r.status}`}>
                    {r.name ?? `Candidate ${r.id}`}: {r.status}
                    {r.detail ? ` - ${r.detail}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default ShortlistEmail
