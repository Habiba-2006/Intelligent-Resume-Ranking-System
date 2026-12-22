import { useEffect, useRef, useState } from 'react'
import ResultsDashboard from './ResultsDashboard'
import type { RankingResponse } from './ResultsDashboard'
import Skeleton from '../components/Skeleton'
import './RankingHistory.css'

const API_URL = 'http://127.0.0.1:8000'

interface RankingSession {
  sessionId: number
  jobTitle: string
  totalCandidates: number
  rankingProvisional: boolean
  rankingConsistent: boolean | null
  status: string
  createdAt: string
  highestScore: number | null
  topK: number | null
}

interface HistoryResponse {
  totalSessions: number
  limit: number
  offset: number
  sessions: RankingSession[]
}

interface JobRequirements {
  title: string
  requiredSkills: string[]
  requiredExperience: number
  requiredEducation: string
  preferredProjects: string[]
  preferredCertifications: string[]
  additionalRequirements: string[]
  weights: Record<string, number>
}

interface SavedRankingResponse
  extends Omit<RankingResponse, 'message' | 'ranking'> {
  sessionId: number
  createdAt: string
  status: string
  jobRequirements: JobRequirements

  topK: number | null
  effectiveTopK: number
  topKDefaulted: boolean

  ranking: Omit<
    RankingResponse['ranking'],
    'rankingConsistent'
  > & {
    rankingConsistent: boolean | null
  }
}

interface DeletionResponse {
  message: string
  sessionId: number

  deletedRecords: {
    rankingSessions: number
    rankingResults: number
    candidates: number
    uploadedResumes: number
    jobs: number
  }

  preservedCandidates: number
  jobPreserved: boolean
}

function RankingHistory() {
  const [sessions, setSessions] = useState<RankingSession[]>([])
  const [totalSessions, setTotalSessions] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedSession, setSelectedSession] =
    useState<SavedRankingResponse | null>(null)

  const [detailLoading, setDetailLoading] =
    useState<number | null>(null)

  const [detailError, setDetailError] = useState('')

  // =====================================
  // DELETION STATE
  // =====================================

  const [sessionToDelete, setSessionToDelete] =
    useState<RankingSession | null>(null)

  const [deleting, setDeleting] = useState(false)

  const [deleteError, setDeleteError] = useState('')

  const [deleteSuccess, setDeleteSuccess] =
    useState<DeletionResponse | null>(null)

  const deleteDialogRef =
    useRef<HTMLDialogElement>(null)

  const deletionInProgress = useRef(false)

  // =====================================
  // RETRIEVE RANKING HISTORY
  // =====================================

  async function fetchHistory() {
    setLoading(true)
    setError('')

    try {
      const allSessions: RankingSession[] = []

      const limit = 100
      let offset = 0
      let total = 0

      do {
        const response = await fetch(
          `${API_URL}/ranking-history?limit=${limit}&offset=${offset}`
        )

        if (!response.ok) {
          throw new Error(
            'Unable to retrieve ranking history.'
          )
        }

        const data: HistoryResponse =
          await response.json()

        allSessions.push(...data.sessions)

        total = data.totalSessions
        offset += data.sessions.length

        if (data.sessions.length === 0) {
          break
        }

      } while (offset < total)

      setSessions(allSessions)
      setTotalSessions(total)

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong.'
      )

    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchHistory()
  }, [])

  // =====================================
  // MANAGE CONFIRMATION DIALOG
  // =====================================

  useEffect(() => {
    const dialog = deleteDialogRef.current

    if (!dialog) {
      return
    }

    if (sessionToDelete && !dialog.open) {
      dialog.showModal()
    }

    if (!sessionToDelete && dialog.open) {
      dialog.close()
    }

  }, [sessionToDelete])

  // =====================================
  // RETRIEVE SAVED SESSION DETAILS
  // =====================================

  async function viewSession(sessionId: number) {
    if (deletionInProgress.current) {
      return
    }

    setDetailLoading(sessionId)
    setDetailError('')

    try {
      const response = await fetch(
        `${API_URL}/ranking-history/${sessionId}`
      )

      if (response.status === 404) {
        throw new Error(
          'This ranking session no longer exists.'
        )
      }

      if (!response.ok) {
        throw new Error(
          'Unable to retrieve saved ranking results.'
        )
      }

      const data: SavedRankingResponse =
        await response.json()

      setSelectedSession(data)

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      })

    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : 'Unable to open the selected session.'
      )

    } finally {
      setDetailLoading(null)
    }
  }

  function backToHistory() {
    setSelectedSession(null)
    setDetailError('')
  }

  // =====================================
  // OPEN DELETE CONFIRMATION
  // =====================================

  function requestDelete(session: RankingSession) {
    if (
      deletionInProgress.current ||
      loading ||
      detailLoading !== null
    ) {
      return
    }

    setDeleteError('')
    setDeleteSuccess(null)
    setDetailError('')
    setSessionToDelete(session)
  }

  // =====================================
  // CANCEL DELETION
  // =====================================

  function cancelDelete() {
    if (deletionInProgress.current) {
      return
    }

    setSessionToDelete(null)
    setDeleteError('')
  }

  // =====================================
  // PERMANENTLY DELETE SESSION
  // =====================================

  async function confirmDelete() {
    if (
      sessionToDelete === null ||
      deletionInProgress.current
    ) {
      return
    }

    const sessionId = sessionToDelete.sessionId

    deletionInProgress.current = true

    setDeleting(true)
    setDeleteError('')
    setDeleteSuccess(null)

    try {
      const response = await fetch(
        `${API_URL}/ranking-history/${sessionId}`,
        {
          method: 'DELETE',
        }
      )

      if (response.status === 404) {
        setSessionToDelete(null)

        setDeleteError(
          'This session no longer exists. ' +
          'Ranking history has been refreshed.'
        )

        await fetchHistory()
        return
      }

      if (!response.ok) {
        let message =
          'Unable to delete the ranking session.'

        try {
          const errorData = await response.json()

          if (typeof errorData.detail === 'string') {
            message = errorData.detail
          }

        } catch {
          // Preserve the default error message.
        }

        throw new Error(message)
      }

      const data: DeletionResponse =
        await response.json()

      // Remove the deleted session from local state.
      setSessions((previousSessions) =>
        previousSessions.filter(
          (session) => session.sessionId !== sessionId
        )
      )

      setTotalSessions((previousTotal) =>
        Math.max(0, previousTotal - 1)
      )

      // Close confirmation dialog.
      setSessionToDelete(null)

      // Display deletion summary.
      setDeleteSuccess(data)

      // Retrieve the latest database records.
      await fetchHistory()

    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'An unexpected deletion error occurred.'
      )

    } finally {
      deletionInProgress.current = false
      setDeleting(false)
    }
  }

  // =====================================
  // SEARCH AND FILTERING
  // =====================================

  const filteredSessions = sessions.filter((session) => {
    const query = search.trim().toLowerCase()

    const matchesSearch =
      session.jobTitle.toLowerCase().includes(query) ||
      String(session.sessionId).includes(query) ||
      `#${String(session.sessionId).padStart(4, '0')}`
        .includes(query)

    const matchesStatus =
      statusFilter === 'all' ||
      (
        statusFilter === 'provisional' &&
        session.rankingProvisional
      ) ||
      (
        statusFilter === 'finalized' &&
        !session.rankingProvisional &&
        session.status === 'completed'
      )

    return matchesSearch && matchesStatus
  })

  // =====================================
  // SUMMARY STATISTICS
  // =====================================

  const totalCandidates = sessions.reduce(
    (sum, session) => sum + session.totalCandidates,
    0
  )

  const provisionalSessions = sessions.filter(
    (session) => session.rankingProvisional
  ).length

  const scores = sessions
    .map((session) => session.highestScore)
    .filter((score): score is number => score !== null)

  const highestScore =
    scores.length > 0
      ? Math.max(...scores)
      : null

  // =====================================
  // FORMATTING HELPERS
  // =====================================

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  function formatTime(date: string) {
    return new Date(date).toLocaleTimeString('en-PK', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function formatScore(score: number | null) {
    if (score === null) {
      return '—'
    }

    return `${Number(score.toFixed(2))}%`
  }

  function formatList(items: string[]) {
    return items.length > 0
      ? items.join(', ')
      : 'Not specified'
  }

  function formatSessionId(sessionId: number) {
    return `#${String(sessionId).padStart(4, '0')}`
  }

  // =====================================
  // SAVED SESSION DETAILS PAGE
  // =====================================

  if (selectedSession !== null) {
    const job = selectedSession.jobRequirements

    const displayedTopCandidates =
      selectedSession.ranking.topCandidates.length

    const dashboardResult: RankingResponse = {
      sessionId: selectedSession.sessionId,
      message: 'Saved ranking session retrieved.',
      jobTitle: selectedSession.jobTitle,
      uploadedResumes: selectedSession.uploadedResumes,
      rankingProvisional:
        selectedSession.rankingProvisional,

      ...(selectedSession.aiSummary
        ? { aiSummary: selectedSession.aiSummary }
        : {}),

      ranking: {
        ...selectedSession.ranking,
        rankingConsistent:
          selectedSession.ranking.rankingConsistent === true,
      },
    }

    return (
      <div className="history-page">

        <section className="history-intro">
          <div>
            <span className="history-eyebrow">
              SAVED RECRUITMENT SESSION
            </span>

            <h2>{selectedSession.jobTitle}</h2>

            <p>
              Session{' '}
              {formatSessionId(selectedSession.sessionId)}
              {' · '}
              {formatDate(selectedSession.createdAt)}
              {' · '}
              {formatTime(selectedSession.createdAt)}
            </p>
          </div>

          <button
            type="button"
            className="history-refresh-button"
            onClick={backToHistory}
          >
            ← Back to History
          </button>
        </section>

        {/* Original job requirements */}

        <section className="results-panel">

          <div className="results-panel-heading">
            <h3>Original Job Requirements</h3>

            <p>
              Evaluation criteria saved when this
              ranking session was created.
            </p>
          </div>

          <div className="breakdown-grid">

            <div className="breakdown-item">
              <div className="breakdown-label">
                <strong>Required Skills</strong>
              </div>

              <p>{formatList(job.requiredSkills)}</p>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <strong>Minimum Experience</strong>
              </div>

              <p>
                {job.requiredExperience > 0
                  ? `${job.requiredExperience} years`
                  : 'Not specified'}
              </p>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <strong>Required Education</strong>
              </div>

              <p>
                {job.requiredEducation || 'Not specified'}
              </p>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <strong>Preferred Projects</strong>
              </div>

              <p>
                {formatList(job.preferredProjects)}
              </p>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <strong>Preferred Certifications</strong>
              </div>

              <p>
                {formatList(job.preferredCertifications)}
              </p>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <strong>Additional Requirements</strong>
              </div>

              <p>
                {formatList(job.additionalRequirements)}
              </p>
            </div>

          </div>
        </section>

        {/* Saved scoring weights */}

        <section className="results-panel">

          <div className="results-panel-heading">
            <h3>Original Scoring Weights</h3>

            <p>
              Configured importance of each evaluation
              category. Inactive categories are excluded
              during scoring.
            </p>
          </div>

          <div className="breakdown-grid">

            {[
              ['skills', 'Skills'],
              ['experience', 'Experience'],
              ['projects', 'Projects'],
              ['education', 'Education'],
              ['certifications', 'Certifications'],
              [
                'additionalRequirements',
                'Additional Requirements',
              ],
            ].map(([key, label]) => (
              <div
                className="breakdown-item"
                key={key}
              >

                <div className="breakdown-label">
                  <span>{label}</span>

                  <strong>
                    {job.weights[key] ?? 0}%
                  </strong>
                </div>

                <div className="breakdown-track">
                  <div
                    className="breakdown-fill"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          job.weights[key] ?? 0
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ))}

          </div>
        </section>

        {/* Original ranking preferences */}

        <section className="results-panel">

          <div className="results-panel-heading">
            <h3>Original Ranking Preferences</h3>

            <p>
              Top-candidate selection and display
              preferences for this saved session.
            </p>
          </div>

          <div className="breakdown-grid">

            <div className="breakdown-item">
              <div className="breakdown-label">
                <strong>Original Top-K Selection</strong>
              </div>

              <p>
                {selectedSession.topK === null
                  ? 'Not recorded'
                  : selectedSession.topK}
              </p>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <strong>Top Candidates Displayed</strong>
              </div>

              <p>{displayedTopCandidates}</p>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <strong>Total Candidates</strong>
              </div>

              <p>
                {selectedSession.ranking.totalCandidates}
              </p>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-label">
                <strong>Selection Source</strong>
              </div>

              <p>
                {selectedSession.topKDefaulted
                  ? 'Default historical preview'
                  : 'Original recruiter preference'}
              </p>
            </div>

          </div>

          {selectedSession.topKDefaulted && (
            <div className="results-warning">
              This session was created before top-K
              preferences were recorded. A default
              preview of up to{' '}
              {selectedSession.effectiveTopK}{' '}
              candidates is displayed.
            </div>
          )}

        </section>

        {/* Saved results disclaimer */}

        <p className="results-disclaimer">
          These are saved ranking results, not a new
          evaluation.{' '}

          {selectedSession.topKDefaulted
            ? 'The original top-K selection is unavailable.'
            : `The historical preview uses the original top-K selection of ${selectedSession.topK}.`}
        </p>

        {/* Reuse the existing results dashboard */}

        <ResultsDashboard
          key={selectedSession.sessionId}
          result={dashboardResult}
        />

      </div>
    )
  }

  // =====================================
  // RANKING HISTORY MAIN PAGE
  // =====================================

  return (
    <div className="history-page">

      <section className="history-intro">
        <div>
          <span className="history-eyebrow">
            RECRUITMENT RECORDS
          </span>

          <h2>Ranking History</h2>

          <p>
            Access previous recruitment sessions,
            review candidate rankings, and revisit
            saved evaluation results.
          </p>
        </div>

        <button
          type="button"
          className="history-refresh-button"
          onClick={() => void fetchHistory()}
          disabled={
            loading ||
            detailLoading !== null ||
            deleting
          }
        >
          {loading
            ? 'Refreshing...'
            : 'Refresh History'}
        </button>
      </section>

      {/* Successful deletion notification */}

      {deleteSuccess && (
        <div
          className="history-success"
          role="status"
        >
          <div className="history-success-heading">

            <strong>
              ✓ Ranking session deleted successfully
            </strong>

            <button
              type="button"
              className="history-notification-close"
              aria-label="Dismiss success notification"
              onClick={() => setDeleteSuccess(null)}
            >
              ×
            </button>

          </div>

          <p>
            Session{' '}
            {formatSessionId(deleteSuccess.sessionId)}
            {' '}has been permanently removed.
          </p>

          <div className="history-deletion-summary">

            <div>
              <strong>
                {deleteSuccess.deletedRecords.rankingResults}
              </strong>

              <span>Ranking results removed</span>
            </div>

            <div>
              <strong>
                {deleteSuccess.deletedRecords.candidates}
              </strong>

              <span>Candidate records removed</span>
            </div>

            <div>
              <strong>
                {deleteSuccess.deletedRecords.uploadedResumes}
              </strong>

              <span>Resume records removed</span>
            </div>

            <div>
              <strong>
                {deleteSuccess.deletedRecords.jobs}
              </strong>

              <span>Job records removed</span>
            </div>

          </div>

          {deleteSuccess.preservedCandidates > 0 && (
            <p>
              {deleteSuccess.preservedCandidates}
              {' '}candidate record(s) were preserved
              because they are referenced by other sessions.
            </p>
          )}

          {deleteSuccess.jobPreserved && (
            <p>
              The associated job record was preserved.
            </p>
          )}

        </div>
      )}

      {/* Deletion error outside confirmation dialog */}

      {deleteError && sessionToDelete === null && (
        <div className="history-error" role="alert">

          <strong>Deletion notification</strong>

          <p>{deleteError}</p>

          <button
            type="button"
            onClick={() => setDeleteError('')}
          >
            Dismiss
          </button>

        </div>
      )}

      {/* History retrieval error */}

      {error && (
        <div className="history-error" role="alert">
          <strong>
            Unable to load ranking history
          </strong>

          <p>{error}</p>

          <button
            type="button"
            disabled={loading || deleting}
            onClick={() => void fetchHistory()}
          >
            Try Again
          </button>
        </div>
      )}

      {/* Session retrieval error */}

      {detailError && (
        <div className="history-error" role="alert">
          <strong>
            Unable to open ranking session
          </strong>

          <p>{detailError}</p>

          <button
            type="button"
            onClick={() => setDetailError('')}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary cards */}

      <section className="history-stats-grid" aria-busy={loading}>

        <div className="history-stat-card">
          <span>Total Sessions</span>

          <h3>
            {loading
              ? <Skeleton variant="value" />
              : error
                ? '—'
              : totalSessions}
          </h3>

          <p>Saved recruitment evaluations</p>
        </div>

        <div className="history-stat-card">
          <span>Evaluated Resumes</span>

          <h3>
            {loading
              ? <Skeleton variant="value" />
              : error
                ? '—'
              : totalCandidates}
          </h3>

          <p>Across all saved sessions</p>
        </div>

        <div className="history-stat-card">
          <span>Highest Score</span>

          <h3>
            {loading
              ? <Skeleton variant="value" />
              : error
                ? '—'
              : formatScore(highestScore)}
          </h3>

          <p>Best recorded candidate match</p>
        </div>

        <div className="history-stat-card">
          <span>Sessions Needing Review</span>

          <h3>
            {loading
              ? <Skeleton variant="value" />
              : error
                ? '—'
              : provisionalSessions}
          </h3>

          <p>Contain unverified experience</p>
        </div>

      </section>

      {/* Saved sessions table */}

      <section className="history-table-section" aria-busy={loading}>

        <div className="history-table-header">
          <div>
            <h3>Saved Ranking Sessions</h3>

            <p>
              Review and manage your recruitment records.
            </p>
          </div>

          <span className="history-record-count">
            {filteredSessions.length} records
          </span>
        </div>

        {/* Search and filters */}

        <div className="history-toolbar">

          <input
            type="search"
            className="history-search"
            placeholder="Search by job title or session ID..."
            aria-label="Search ranking sessions"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          <select
            className="history-filter"
            aria-label="Filter ranking sessions"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
          >
            <option value="all">
              All Sessions
            </option>

            <option value="finalized">
              Ranking Complete
            </option>

            <option value="provisional">
              Needs Verification
            </option>
          </select>

        </div>

        {loading ? (
          <div role="status" className="rr-loading-region">
            <p className="rr-loading-caption">
              Loading ranking history...
            </p>

            <Skeleton variant="table" count={5} />
          </div>

        ) : error ? (
          <div className="history-empty">
            <p>
              Ranking records are currently unavailable.
            </p>
          </div>

        ) : filteredSessions.length === 0 ? (
          <div className="history-empty">

            <h3>No ranking sessions found</h3>

            <p>
              {sessions.length === 0
                ? 'Complete a resume ranking to create your first session.'
                : 'Try changing your search or filter.'}
            </p>

          </div>

        ) : (
          <div className="history-table-wrapper">

            <table className="history-table">

              <thead>
                <tr>
                  <th>Session</th>
                  <th>Job Title</th>
                  <th>Date & Time</th>
                  <th>Candidates</th>
                  <th>Top-K</th>
                  <th>Top Score</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {filteredSessions.map((session) => (
                  <tr key={session.sessionId}>

                    <td>
                      <span className="history-session-id">
                        {formatSessionId(session.sessionId)}
                      </span>
                    </td>

                    <td>
                      <strong className="history-job-title">
                        {session.jobTitle}
                      </strong>
                    </td>

                    <td>
                      <div className="history-date">
                        {formatDate(session.createdAt)}
                      </div>

                      <span className="history-time">
                        {formatTime(session.createdAt)}
                      </span>
                    </td>

                    <td>
                      {session.totalCandidates}
                    </td>

                    <td>
                      {session.topK === null
                        ? '—'
                        : session.topK}
                    </td>

                    <td>
                      <div className="history-score">

                        <strong>
                          {formatScore(
                            session.highestScore
                          )}
                        </strong>

                        <div className="history-score-track">

                          <div
                            className="history-score-fill"
                            style={{
                              width: `${
                                session.highestScore ?? 0
                              }%`,
                            }}
                          />

                        </div>
                      </div>
                    </td>

                    <td>
                      <span
                        className={
                          session.status !== 'completed' ||
                          session.rankingProvisional
                            ? 'history-badge history-badge-provisional'
                            : 'history-badge history-badge-completed'
                        }
                      >
                        {session.status !== 'completed'
                          ? session.status
                          : session.rankingProvisional
                            ? 'Needs Verification'
                            : 'Ranking Complete'}
                      </span>
                    </td>

                    <td>
                      <div className="history-actions">

                        <button
                          type="button"
                          className="history-view-button"
                          disabled={
                            detailLoading !== null ||
                            deleting
                          }
                          onClick={() =>
                            void viewSession(
                              session.sessionId
                            )
                          }
                        >
                          {detailLoading === session.sessionId
                            ? 'Opening...'
                            : 'View Results'}
                        </button>

                        <button
                          type="button"
                          className="history-delete-button"
                          aria-label={
                            `Delete session ${session.sessionId}`
                          }
                          disabled={
                            detailLoading !== null ||
                            deleting
                          }
                          onClick={() =>
                            requestDelete(session)
                          }
                        >
                          Delete
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

      </section>

      {/* =====================================
          DELETE CONFIRMATION DIALOG
          ===================================== */}

      <dialog
        ref={deleteDialogRef}
        className="history-delete-dialog"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
        onCancel={(event) => {
          event.preventDefault()
          cancelDelete()
        }}
      >

        {sessionToDelete && (
          <div
            className="history-delete-dialog-content"
            aria-busy={deleting}
          >

            <div className="history-delete-dialog-icon">
              !
            </div>

            <h2 id="delete-dialog-title">
              Delete Ranking Session?
            </h2>

            <p id="delete-dialog-description">
              You are about to permanently delete
              this recruitment session.
            </p>

            {/* Selected session information */}

            <div className="history-delete-session-info">

              <div>
                <span>Session ID</span>

                <strong>
                  {formatSessionId(
                    sessionToDelete.sessionId
                  )}
                </strong>
              </div>

              <div>
                <span>Job Title</span>

                <strong>
                  {sessionToDelete.jobTitle}
                </strong>
              </div>

              <div>
                <span>Evaluated Candidates</span>

                <strong>
                  {sessionToDelete.totalCandidates}
                </strong>
              </div>

              <div>
                <span>Created On</span>

                <strong>
                  {formatDate(
                    sessionToDelete.createdAt
                  )}
                </strong>
              </div>

            </div>

            {/* Permanent deletion warning */}

            <div className="history-delete-warning">

              <strong>
                This action cannot be undone.
              </strong>

              <p>
                The ranking session and its results will
                be permanently removed from the database.
                Unreferenced candidate records, resume
                metadata and job requirements will also
                be deleted.
              </p>

              <p>
                Records referenced by other ranking
                sessions will be preserved. Original
                resume files on your computer will not
                be deleted.
              </p>

            </div>

            {/* Deletion failure */}

            {deleteError && (
              <div
                className="history-error"
                role="alert"
              >
                <strong>
                  Unable to confirm deletion
                </strong>

                <p>{deleteError}</p>

                <p>
                  If the connection was interrupted,
                  cancel and refresh history before
                  trying again.
                </p>
              </div>
            )}

            {/* Confirmation actions */}

            <div className="history-delete-dialog-actions">

              <button
                type="button"
                className="history-cancel-button"
                disabled={deleting}
                autoFocus
                onClick={cancelDelete}
              >
                Cancel
              </button>

              <button
                type="button"
                className="history-confirm-delete-button"
                disabled={deleting}
                onClick={() => void confirmDelete()}
              >
                {deleting
                  ? 'Deleting...'
                  : 'Permanently Delete'}
              </button>

            </div>

          </div>
        )}

      </dialog>

    </div>
  )
}

export default RankingHistory
