
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Skeleton from '../components/Skeleton'
import './Candidates.css'
import CandidateAvatar from '../components/CandidateAvatar'

const API_URL = 'http://127.0.0.1:8000'
const PAGE_SIZE = 9

interface Candidate {
  id: number
  name: string
  hasPhoto?: boolean
  photoUrl?: string | null
  email: string | null
  phone: string | null
  skills: string[]
  experience: number | null
  education: string | string[]
  educationDetails?: EducationDetails
  rankingCount: number
  resumeFilename: string | null
  createdAt: string
}

interface CandidateStats {
  totalCandidates: number
  rankedCandidates: number
  rankingSessions: number
  knownExperience: number
  unknownExperience: number
  averageExperience: number | null
}

interface CandidateResponse {
  totalCandidates: number
  limit: number
  offset: number
  candidates: Candidate[]
}

interface ResumeRecord {
  id: number
  filename: string
  fileType: string
  fileSizeBytes: number | null
  extractionMethod: string | null
  extractionStatus: string
  uploadedAt: string
}

interface RankingRecord {
  id: number
  sessionId: number
  jobTitle: string
  rank: number
  score: number
  totalCandidates: number
  matchedSkills: string[]
  missingSkills: string[]
  scoreBreakdown: Record<string, number>
  rankingProvisional: boolean
  rankingConsistent: boolean | null
  status: string
  createdAt: string
}

interface CandidateDetails {
  id: number
  name: string
  hasPhoto?: boolean
  photoUrl?: string | null
  email: string | null
  phone: string | null
  skills: string[]
  experience: number | null
  education: string | string[]
  educationDetails?: EducationDetails
  projects: string[]
  certifications: string[]
  additionalQualifications: string[]
  warnings: string[]
  experienceSource: string | null
  createdAt: string
  totalRankings: number
  resumes: ResumeRecord[]
  rankingHistory: RankingRecord[]
}

interface Filters {
  search: string
  education: string
  minExperience: string
  maxExperience: string
}

const initialFilters: Filters = {
  search: '',
  education: '',
  minExperience: '',
  maxExperience: '',
}

const scoreLabels: Record<string, string> = {
  skills: 'Technical Skills',
  experience: 'Experience',
  education: 'Education',
  projects: 'Projects',
  certifications: 'Certifications',
  additionalRequirements: 'Additional Requirements',
}


function formatExperience(value: number | null) {
  if (value === null) {
    return 'Not specified'
  }

  return `${value} ${value === 1 ? 'year' : 'years'}`
}


interface EducationDetails {
  qualifications?: {
    level: string
    status: string
    text?: string
    reason?: string
  }[]
}

function formatEducation(
  value: string | string[],
  details?: EducationDetails
) {
  const completed = Array.isArray(value)
    ? value.join(', ')
    : value?.trim()

  const incomplete = [
    ...new Set(
      (details?.qualifications ?? [])
        .filter((item) => item.status === 'incomplete')
        .map((item) => `${item.level} - Ongoing or incomplete`)
    ),
  ]

  return [completed, ...incomplete]
    .filter(Boolean)
    .join(', ') || 'Not specified'
}

function formatDate(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable'
  }

  return date.toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatFileSize(bytes: number | null) {
  if (bytes === null) {
    return 'Not recorded'
  }

  if (bytes < 1024) {
    return `${bytes} B`
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatLabel(value: string) {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

async function fetchData<T>(
  url: string,
  signal: AbortSignal
): Promise<T> {
  const response = await fetch(url, {
    signal,
    cache: 'no-store',
  })

  if (!response.ok) {
    let message = `Request failed (${response.status}).`

    try {
      const data = await response.json()

      if (typeof data.detail === 'string') {
        message = data.detail
      }
    } catch {
      // Preserve the default error message.
    }

    throw new Error(message)
  }

  return (await response.json()) as T
}

function SkillList({
  skills,
  type = 'default',
}: {
  skills: string[]
  type?: 'default' | 'matched' | 'missing'
}) {
  if (skills.length === 0) {
    return (
      <p className="candidate-muted">
        {type === 'missing'
          ? 'No missing skills.'
          : type === 'matched'
            ? 'No matched skills.'
            : 'No skills recorded.'}
      </p>
    )
  }

  return (
    <div className="candidate-skills">
      {skills.map((skill, index) => (
        <span
          className={`candidate-skill candidate-skill-${type}`}
          key={`${skill}-${index}`}
        >
          {skill}
        </span>
      ))}
    </div>
  )
}

function InformationList({
  items,
  emptyMessage,
}: {
  items: string[]
  emptyMessage: string
}) {
  if (items.length === 0) {
    return <p className="candidate-muted">{emptyMessage}</p>
  }

  return (
    <ul className="candidate-information-list">
      {items.map((item, index) => (
        <li key={`${item}-${index}`}>{item}</li>
      ))}
    </ul>
  )
}

function Candidates() {
  const [stats, setStats] = useState<CandidateStats | null>(null)

  const [statsLoading, setStatsLoading] = useState(true)

  const [statsError, setStatsError] = useState('')

  const [candidates, setCandidates] = useState<Candidate[]>([])

  const [totalCandidates, setTotalCandidates] = useState(0)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [filters, setFilters] =
    useState<Filters>(initialFilters)

  const [appliedFilters, setAppliedFilters] =
    useState<Filters>(initialFilters)

  const [filterError, setFilterError] = useState('')

  const [page, setPage] = useState(1)

  const [refreshKey, setRefreshKey] = useState(0)

  const [selectedId, setSelectedId] =
    useState<number | null>(null)

  const [profile, setProfile] =
    useState<CandidateDetails | null>(null)

  const [profileLoading, setProfileLoading] = useState(false)

  const [profileError, setProfileError] = useState('')

  const [profileRefreshKey, setProfileRefreshKey] =
    useState(0)

  const totalPages = Math.max(
    1,
    Math.ceil(totalCandidates / PAGE_SIZE)
  )

  // Load overall candidate statistics.
  useEffect(() => {
    const controller = new AbortController()

    async function loadStatistics() {
      setStatsLoading(true)
      setStatsError('')

      try {
        const data = await fetchData<CandidateStats>(
          `${API_URL}/candidates/stats`,
          controller.signal
        )

        if (!controller.signal.aborted) {
          setStats(data)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setStatsError(
            err instanceof Error
              ? err.message
              : 'Unable to load candidate statistics.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setStatsLoading(false)
        }
      }
    }

    void loadStatistics()

    return () => controller.abort()
  }, [refreshKey])

  // Load candidate records with filters and pagination.
  useEffect(() => {
    const controller = new AbortController()

    async function loadCandidates() {
      setLoading(true)
      setError('')
      setCandidates([])

      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String((page - 1) * PAGE_SIZE),
      })

      if (appliedFilters.search) {
        params.set('search', appliedFilters.search)
      }

      if (appliedFilters.education) {
        params.set('education', appliedFilters.education)
      }

      if (appliedFilters.minExperience !== '') {
        params.set(
          'min_experience',
          appliedFilters.minExperience
        )
      }

      if (appliedFilters.maxExperience !== '') {
        params.set(
          'max_experience',
          appliedFilters.maxExperience
        )
      }

      try {
        const data = await fetchData<CandidateResponse>(
          `${API_URL}/candidates?${params.toString()}`,
          controller.signal
        )

        if (controller.signal.aborted) {
          return
        }

        setTotalCandidates(data.totalCandidates)

        const lastPage = Math.max(
          1,
          Math.ceil(data.totalCandidates / PAGE_SIZE)
        )

        if (page > lastPage) {
          setPage(lastPage)
          return
        }

        setCandidates(data.candidates)
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load candidate records.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadCandidates()

    return () => controller.abort()
  }, [page, appliedFilters, refreshKey])

  // Load an individual candidate profile.
  useEffect(() => {
    if (selectedId === null) {
      return
    }

    const controller = new AbortController()

    async function loadProfile() {
      setProfileLoading(true)
      setProfileError('')
      setProfile(null)

      try {
        const data = await fetchData<CandidateDetails>(
          `${API_URL}/candidates/${selectedId}`,
          controller.signal
        )

        if (!controller.signal.aborted) {
          setProfile(data)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setProfileError(
            err instanceof Error
              ? err.message
              : 'Unable to load candidate profile.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setProfileLoading(false)
        }
      }
    }

    void loadProfile()

    return () => controller.abort()
  }, [selectedId, profileRefreshKey])

  function updateFilter(
    field: keyof Filters,
    value: string
  ) {
    setFilters((previous) => ({
      ...previous,
      [field]: value,
    }))

    setFilterError('')
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const minimum =
      filters.minExperience === ''
        ? null
        : Number(filters.minExperience)

    const maximum =
      filters.maxExperience === ''
        ? null
        : Number(filters.maxExperience)

    if (
      (minimum !== null &&
        (!Number.isFinite(minimum) ||
          minimum < 0 ||
          minimum > 999.99)) ||
      (maximum !== null &&
        (!Number.isFinite(maximum) ||
          maximum < 0 ||
          maximum > 999.99))
    ) {
      setFilterError(
        'Experience must be between 0 and 999.99 years.'
      )
      return
    }

    if (
      minimum !== null &&
      maximum !== null &&
      minimum > maximum
    ) {
      setFilterError(
        'Minimum experience cannot be greater than maximum experience.'
      )
      return
    }

    setFilterError('')
    setPage(1)

    setAppliedFilters({
      search: filters.search.trim(),
      education: filters.education.trim(),
      minExperience: filters.minExperience,
      maxExperience: filters.maxExperience,
    })
  }

  function resetFilters() {
    setFilters({ ...initialFilters })
    setAppliedFilters({ ...initialFilters })
    setFilterError('')
    setPage(1)
  }

  function refreshCandidates() {
    setRefreshKey((previous) => previous + 1)
  }

  function openProfile(candidateId: number) {
    setProfile(null)
    setProfileError('')
    setProfileLoading(true)
    setSelectedId(candidateId)
  }

  function closeProfile() {
    setSelectedId(null)
    setProfile(null)
    setProfileError('')
    setProfileLoading(false)
  }

  const hasActiveFilters = Object.values(
    appliedFilters
  ).some((value) => value !== '')

  const firstRecord =
    totalCandidates === 0
      ? 0
      : (page - 1) * PAGE_SIZE + 1

  const lastRecord = Math.min(
    page * PAGE_SIZE,
    totalCandidates
  )

  const statistics = [
    {
      label: 'Candidate Records',
      value: stats?.totalCandidates ?? '—',
      description: 'Stored candidate records',
      icon: '01',
      theme: 'blue',
    },
    {
      label: 'Ranked Records',
      value: stats?.rankedCandidates ?? '—',
      description: 'Records with ranking results',
      icon: '02',
      theme: 'green',
    },
    {
      label: 'Average Experience',
      value:
        stats?.averageExperience != null
          ? `${stats.averageExperience.toFixed(2)} yrs`
          : '—',
      description: 'Based on recorded experience',
      icon: '03',
      theme: 'purple',
    },
    {
      label: 'Ranking Sessions',
      value: stats?.rankingSessions ?? '—',
      description: 'Sessions with ranking results',
      icon: '04',
      theme: 'orange',
    },
  ]

  // Individual candidate profile view.
  if (selectedId !== null) {
    return (
      <div className="candidates-page">
        <div className="candidate-profile-navigation">
          <button
            type="button"
            className="candidate-back-button"
            onClick={closeProfile}
          >
            ← Back to Candidates
          </button>

          <span className="candidate-muted">
            Candidate #{selectedId}
          </span>
        </div>

        {profileLoading && (
          <div role="status" className="rr-loading-region">
            <p className="rr-loading-caption">
              Loading candidate profile...
            </p>

            <Skeleton variant="profile" />
          </div>
        )}

        {profileError && (
          <div className="candidate-error" role="alert">
            <h3>Unable to load profile</h3>
            <p>{profileError}</p>

            <button
              type="button"
              className="candidate-primary-button"
              onClick={() =>
                setProfileRefreshKey(
                  (previous) => previous + 1
                )
              }
            >
              Try Again
            </button>
          </div>
        )}

        {!profileLoading && !profileError && profile && (
          <>
            <section className="candidate-profile-hero">
              <CandidateAvatar
                name={profile.name}
                hasPhoto={profile.hasPhoto}
                photoUrl={profile.photoUrl}
                className="candidate-profile-avatar"
                size="large"
              />

              <div className="candidate-profile-identity">
                <span className="candidate-eyebrow">
                  CANDIDATE PROFILE
                </span>

                <h2>{profile.name}</h2>

                <p>
                  {formatEducation(profile.education, profile.educationDetails)}
                  {' · '}
                  {formatExperience(profile.experience)}
                  {profile.experience !== null
                    ? ' of experience'
                    : ''}
                </p>

                <span className="candidate-profile-id">
                  Record #{profile.id}
                </span>
              </div>

              <div className="candidate-profile-rankings">
                <strong>{profile.totalRankings}</strong>
                <span>Ranking evaluations</span>
              </div>
            </section>

            <div className="candidate-profile-grid">
              <section className="candidate-panel">
                <h3>Personal Information</h3>

                <div className="candidate-detail-grid">
                  <div>
                    <span>Full Name</span>
                    <strong>{profile.name}</strong>
                  </div>

                  <div>
                    <span>Email Address</span>
                    <strong>
                      {profile.email || 'Not recorded'}
                    </strong>
                  </div>

                  <div>
                    <span>Phone Number</span>
                    <strong>
                      {profile.phone || 'Not recorded'}
                    </strong>
                  </div>

                  <div>
                    <span>Education</span>
                    <strong>
                      {formatEducation(profile.education, profile.educationDetails)}
                    </strong>
                  </div>

                  <div>
                    <span>Experience</span>
                    <strong>
                      {formatExperience(profile.experience)}
                    </strong>
                  </div>

                  <div>
                    <span>Experience Source</span>
                    <strong>
                      {profile.experienceSource
                        ? formatLabel(
                            profile.experienceSource
                          )
                        : 'Not recorded'}
                    </strong>
                  </div>

                  <div>
                    <span>Record Created</span>
                    <strong>
                      {formatDate(profile.createdAt)}
                    </strong>
                  </div>
                </div>
              </section>

              <section className="candidate-panel">
                <div className="candidate-panel-heading">
                  <h3>Technical Skills</h3>

                  <span className="candidate-count-badge">
                    {profile.skills.length}
                  </span>
                </div>

                <SkillList skills={profile.skills} />
              </section>

              <section className="candidate-panel">
                <h3>Projects</h3>

                <InformationList
                  items={profile.projects}
                  emptyMessage="No projects recorded."
                />
              </section>

              <section className="candidate-panel">
                <h3>Certifications</h3>

                <InformationList
                  items={profile.certifications}
                  emptyMessage="No certifications recorded."
                />
              </section>

              <section className="candidate-panel candidate-full-width">
                <h3>Additional Qualifications</h3>

                <InformationList
                  items={profile.additionalQualifications}
                  emptyMessage="No additional qualifications recorded."
                />
              </section>
            </div>

            {profile.warnings.length > 0 && (
              <section className="candidate-warning">
                <h3>Verification Required</h3>

                <InformationList
                  items={profile.warnings}
                  emptyMessage=""
                />
              </section>
            )}

            <section className="candidate-panel">
              <div className="candidate-panel-heading">
                <div>
                  <h3>Uploaded Resumes</h3>
                  <p>Stored resume metadata</p>
                </div>

                <span className="candidate-count-badge">
                  {profile.resumes.length}
                </span>
              </div>

              {profile.resumes.length === 0 ? (
                <p className="candidate-muted">
                  No resume records available.
                </p>
              ) : (
                <div className="candidate-resume-list">
                  {profile.resumes.map((resume) => (
                    <div
                      className="candidate-resume-record"
                      key={resume.id}
                    >
                      <div className="candidate-file-icon">
                        {resume.fileType.toUpperCase()}
                      </div>

                      <div className="candidate-file-info">
                        <strong>{resume.filename}</strong>

                        <span>
                          Uploaded{' '}
                          {formatDate(resume.uploadedAt)}
                        </span>

                        <span>
                          File size:{' '}
                          {formatFileSize(
                            resume.fileSizeBytes
                          )}
                        </span>

                        <span>
                          Extraction method:{' '}
                          {resume.extractionMethod
                            ? formatLabel(
                                resume.extractionMethod
                              )
                            : 'Not recorded'}
                        </span>
                      </div>

                      <span
                        className={`candidate-status ${
                          resume.extractionStatus ===
                          'completed'
                            ? 'candidate-status-success'
                            : 'candidate-status-neutral'
                        }`}
                      >
                        {formatLabel(
                          resume.extractionStatus
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <p className="candidate-section-note">
                Resume metadata is stored in the database.
                Original file downloads are not currently
                supported.
              </p>
            </section>

            <section className="candidate-panel">
              <div className="candidate-panel-heading">
                <div>
                  <h3>Ranking History</h3>

                  <p>
                    Previous job-specific evaluations
                  </p>
                </div>

                <span className="candidate-count-badge">
                  {profile.rankingHistory.length}
                </span>
              </div>

              {profile.rankingHistory.length === 0 ? (
                <p className="candidate-muted">
                  No ranking history available.
                </p>
              ) : (
                <div className="candidate-ranking-list">
                  {profile.rankingHistory.map((ranking) => (
                    <article
                      className="candidate-ranking-record"
                      key={ranking.id}
                    >
                      <div className="candidate-ranking-header">
                        <div>
                          <span className="candidate-eyebrow">
                            SESSION #{ranking.sessionId}
                          </span>

                          <h4>{ranking.jobTitle}</h4>

                          <p>
                            {formatDate(ranking.createdAt)}
                          </p>
                        </div>

                        <div className="candidate-ranking-score">
                          <strong>{ranking.score}%</strong>
                          <span>Match Score</span>
                        </div>
                      </div>

                      <div className="candidate-ranking-summary">
                        <div>
                          <span>Rank</span>
                          <strong>#{ranking.rank}</strong>
                        </div>

                        <div>
                          <span>Evaluated Candidates</span>
                          <strong>
                            {ranking.totalCandidates}
                          </strong>
                        </div>

                        <div>
                          <span>Evaluation Status</span>

                          <strong
                            className={
                              ranking.rankingProvisional
                                ? 'candidate-text-warning'
                                : 'candidate-text-success'
                            }
                          >
                            {ranking.rankingProvisional
                              ? 'Needs Verification'
                              : 'Non-Provisional'}
                          </strong>
                        </div>

                        <div>
                          <span>Ranking Consistency</span>

                          <strong>
                            {ranking.rankingConsistent ===
                            null
                              ? 'Not recorded'
                              : ranking.rankingConsistent
                                ? 'Consistent'
                                : 'Inconsistent'}
                          </strong>
                        </div>
                      </div>

                      <div className="candidate-ranking-skills">
                        <div>
                          <h5>Matched Skills</h5>

                          <SkillList
                            skills={ranking.matchedSkills}
                            type="matched"
                          />
                        </div>

                        <div>
                          <h5>Missing Skills</h5>

                          <SkillList
                            skills={ranking.missingSkills}
                            type="missing"
                          />
                        </div>
                      </div>

                      <div className="candidate-score-breakdown">
                        <h5>Score Breakdown</h5>

                        {Object.entries(
                          ranking.scoreBreakdown
                        ).map(([key, value]) => (
                          <div
                            className="candidate-score-row"
                            key={key}
                          >
                            <div className="candidate-score-label">
                              <span>
                                {scoreLabels[key] || key}
                              </span>

                              <strong>
                                {value < 0
                                  ? 'Not applicable'
                                  : `${Number(
                                      value.toFixed(2)
                                    )}%`}
                              </strong>
                            </div>

                            {value >= 0 && (
                              <div
                                className="candidate-score-track"
                                role="progressbar"
                                aria-label={
                                  scoreLabels[key] || key
                                }
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={Math.max(
                                  0,
                                  Math.min(100, value)
                                )}
                              >
                                <div
                                  className="candidate-score-fill"
                                  style={{
                                    width: `${Math.max(
                                      0,
                                      Math.min(100, value)
                                    )}%`,
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      <p className="candidate-section-note">
                        This score applies only to the
                        requirements of this job.
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    )
  }

  // Main candidate directory view.
  return (
    <div className="candidates-page">
      <section className="candidates-hero">
        <div>
          <span className="candidate-eyebrow">
            TALENT MANAGEMENT
          </span>

          <h2>Candidates Directory</h2>

          <p>
            Explore candidate records, review technical
            qualifications and access previous recruitment
            evaluations.
          </p>
        </div>

        <div
          className="candidates-hero-decoration"
          aria-hidden="true"
        >
          <span>HR</span>
          <small>TALENT POOL</small>
        </div>
      </section>

      <section className="candidate-statistics">
        <div className="candidate-section-heading">
          <div>
            <h3>Talent Pool Overview</h3>
            <p>Live statistics from your database</p>
          </div>

          <button
            type="button"
            className="candidate-secondary-button"
            onClick={refreshCandidates}
            disabled={loading || statsLoading}
          >
            {loading || statsLoading
              ? 'Refreshing...'
              : '↻ Refresh'}
          </button>
        </div>

        {statsError && (
          <div className="candidate-error" role="alert">
            <p>{statsError}</p>

            {stats && (
              <p>Displayed statistics may be outdated.</p>
            )}
          </div>
        )}

        <div
          className="candidate-stats-grid"
          aria-busy={statsLoading}
        >
          {statistics.map((stat) => (
            <article
              className={`candidate-stat-card candidate-stat-${stat.theme}`}
              key={stat.label}
            >
              <div className="candidate-stat-top">
                <span>{stat.label}</span>

                <span className="candidate-stat-icon">
                  {stat.icon}
                </span>
              </div>

              <strong>
                {statsLoading && !stats
                  ? <Skeleton variant="value" />
                  : stat.value}
              </strong>

              <p>{stat.description}</p>
            </article>
          ))}
        </div>

        {stats && (
          <div className="candidate-statistics-note">
            <span>
              Recorded experience:{' '}
              <strong>{stats.knownExperience}</strong>
            </span>

            <span>
              Unknown experience:{' '}
              <strong>{stats.unknownExperience}</strong>
            </span>
          </div>
        )}
      </section>

      <section className="candidate-filter-panel">
        <div className="candidate-section-heading">
          <div>
            <h3>Find Candidates</h3>

            <p>
              Search and filter your stored candidate records.
            </p>
          </div>
        </div>

        <form
          className="candidate-filter-form"
          onSubmit={applyFilters}
        >
          <div className="candidate-search-field">
            <label htmlFor="candidate-search">
              Search Candidates
            </label>

            <input
              id="candidate-search"
              type="search"
              placeholder="Search by name or technical skill..."
              value={filters.search}
              maxLength={200}
              onChange={(event) =>
                updateFilter('search', event.target.value)
              }
            />
          </div>

          <div className="candidate-filter-grid">
            <div className="candidate-filter-field">
              <label htmlFor="candidate-education">
                Education
              </label>

              <select
                id="candidate-education"
                value={filters.education}
                onChange={(event) =>
                  updateFilter(
                    'education',
                    event.target.value
                  )
                }
              >
                <option value="">
                  All education levels
                </option>

                <option value="High School">
                  High School
                </option>

                <option value="Diploma">Diploma</option>

                <option value="Associate">
                  Associate
                </option>

                <option value="Bachelor">
                  Bachelor
                </option>

                <option value="Master">Master</option>

                <option value="Doctorate">
                  Doctorate
                </option>

                <option value="PhD">PhD</option>
              </select>
            </div>

            <div className="candidate-filter-field">
              <label htmlFor="candidate-min-experience">
                Minimum Experience
              </label>

              <input
                id="candidate-min-experience"
                type="number"
                min="0"
                max="999.99"
                step="0.01"
                placeholder="Min. years"
                value={filters.minExperience}
                onChange={(event) =>
                  updateFilter(
                    'minExperience',
                    event.target.value
                  )
                }
              />
            </div>

            <div className="candidate-filter-field">
              <label htmlFor="candidate-max-experience">
                Maximum Experience
              </label>

              <input
                id="candidate-max-experience"
                type="number"
                min="0"
                max="999.99"
                step="0.01"
                placeholder="Max. years"
                value={filters.maxExperience}
                onChange={(event) =>
                  updateFilter(
                    'maxExperience',
                    event.target.value
                  )
                }
              />
            </div>
          </div>

          {filterError && (
            <div
              className="candidate-filter-error"
              role="alert"
            >
              {filterError}
            </div>
          )}

          <div className="candidate-filter-actions">
            <button
              type="submit"
              className="candidate-primary-button"
            >
              Apply Filters
            </button>

            <button
              type="button"
              className="candidate-secondary-button"
              onClick={resetFilters}
            >
              Reset Filters
            </button>
          </div>
        </form>
      </section>

      <section
        className="candidate-directory"
        aria-busy={loading}
      >
        <div className="candidate-section-heading">
          <div>
            <h3>Candidate Records</h3>

            <p aria-live="polite">
              {loading
                ? 'Loading records...'
                : error
                  ? 'Records unavailable'
                  : `${totalCandidates} ${
                      totalCandidates === 1
                        ? 'record'
                        : 'records'
                    } found`}
            </p>
          </div>

          {hasActiveFilters && (
            <span className="candidate-active-filter">
              Filters Active
            </span>
          )}
        </div>

        {loading ? (
          <div role="status" className="rr-loading-region">
            <p className="rr-loading-caption">
              Loading candidate records...
            </p>

            <Skeleton variant="cards" count={6} />
          </div>
        ) : error ? (
          <div className="candidate-error" role="alert">
            <h3>Unable to load candidates</h3>

            <p>{error}</p>

            <button
              type="button"
              className="candidate-primary-button"
              onClick={refreshCandidates}
            >
              Try Again
            </button>
          </div>
        ) : candidates.length === 0 ? (
          <div className="candidate-state">
            <div className="candidate-empty-icon">?</div>

            <h3>
              {hasActiveFilters
                ? 'No matching candidates'
                : 'No candidate records yet'}
            </h3>

            <p>
              {hasActiveFilters
                ? 'Try changing your search or filters.'
                : 'Upload and rank resumes to populate your talent pool.'}
            </p>

            {hasActiveFilters && (
              <button
                type="button"
                className="candidate-primary-button"
                onClick={resetFilters}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="candidate-card-grid">
              {candidates.map((candidate) => (
                <article
                  className="candidate-card"
                  key={candidate.id}
                >
                  <div className="candidate-card-header">
                    <CandidateAvatar
                      name={candidate.name}
                      hasPhoto={candidate.hasPhoto}
                      photoUrl={candidate.photoUrl}
                      className={`candidate-avatar candidate-avatar-${
                        candidate.id % 4
                      }`}
                      size="medium"
                    />

                    <div className="candidate-card-identity">
                      <h4>{candidate.name}</h4>

                      <span>
                        Candidate #{candidate.id}
                      </span>
                    </div>
                  </div>

                  <div className="candidate-card-details">
                    <div>
                      <span>Education</span>

                      <strong>
                        {formatEducation(
                          candidate.education,
                          candidate.educationDetails
                        )}
                      </strong>
                    </div>

                    <div>
                      <span>Experience</span>

                      <strong>
                        {formatExperience(
                          candidate.experience
                        )}
                      </strong>
                    </div>
                  </div>

                  <div className="candidate-card-skills">
                    <h5>Technical Skills</h5>

                    <div className="candidate-skills">
                      {candidate.skills
                        .slice(0, 5)
                        .map((skill, index) => (
                          <span
                            className="candidate-skill candidate-skill-default"
                            key={`${skill}-${index}`}
                          >
                            {skill}
                          </span>
                        ))}

                      {candidate.skills.length > 5 && (
                        <span className="candidate-skill candidate-skill-more">
                          +{candidate.skills.length - 5}{' '}
                          more
                        </span>
                      )}

                      {candidate.skills.length === 0 && (
                        <span className="candidate-muted">
                          No skills recorded
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="candidate-card-resume">
                    <span>Latest Resume</span>

                    <strong
                      title={
                        candidate.resumeFilename ||
                        'No resume recorded'
                      }
                    >
                      {candidate.resumeFilename ||
                        'No resume recorded'}
                    </strong>
                  </div>

                  <div className="candidate-card-footer">
                    <div>
                      <strong>
                        {candidate.rankingCount}{' '}
                        {candidate.rankingCount === 1
                          ? 'Evaluation'
                          : 'Evaluations'}
                      </strong>

                      <span>
                        Added{' '}
                        {formatDate(candidate.createdAt)}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="candidate-view-button"
                      aria-label={`View profile of ${candidate.name}, candidate ${candidate.id}`}
                      onClick={() =>
                        openProfile(candidate.id)
                      }
                    >
                      View Profile →
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="candidate-pagination">
              <p>
                Showing {firstRecord}–{lastRecord} of{' '}
                {totalCandidates} records
              </p>

              <div className="candidate-pagination-controls">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() =>
                    setPage((previous) =>
                      Math.max(1, previous - 1)
                    )
                  }
                >
                  ← Previous
                </button>

                <span className="candidate-page-indicator">
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setPage((previous) =>
                      Math.min(totalPages, previous + 1)
                    )
                  }
                >
                  Next →
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <div className="candidate-directory-note">
        <strong>About candidate records</strong>

        <p>
          Each record represents a stored candidate entry
          associated with a resume upload. Repeated uploads
          may create multiple records for the same person.
          Ranking scores are specific to individual job
          requirements.
        </p>
      </div>
    </div>
  )
}

export default Candidates
