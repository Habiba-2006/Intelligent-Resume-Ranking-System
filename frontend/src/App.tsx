
import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react'

import RankResumes from './pages/RankResumes'
import RankingHistory from './pages/RankingHistory'
import Candidates from './pages/Candidates'
import About from './pages/About'
import DSAExplorer from './pages/DSAExplorer'
import AppIcon from './components/AppIcon'
import Skeleton from './components/Skeleton'
import './App.css'

const API_URL = 'http://127.0.0.1:8000'

const HEALTH_CHECK_INTERVAL = 30000
const HEALTH_CHECK_TIMEOUT = 15000

// ==========================================
// DASHBOARD STATISTICS TYPES
// ==========================================

interface DashboardStats {
  totalResumes: number
  totalCandidates: number
  rankedCandidates: number
  totalJobs: number
  totalRankingSessions: number
  totalEvaluations: number
  completedSessions: number
  provisionalSessions: number
  finalizedSessions: number
  highestScore: number | null
  averageScore: number | null
  lastRankingAt: string | null
}

// ==========================================
// SYSTEM HEALTH TYPES
// ==========================================

interface SystemHealth {
  status: 'healthy' | 'degraded'
  backendConnected: boolean
  databaseConnected: boolean
  engineExists: boolean
  aiIntegrated: boolean
  aiReady: boolean
  aiServerConnected: boolean
  aiModelAvailable: boolean
  aiModel: string
  aiError: string | null
  timestamp: string
}

type HealthState =
  | 'checking'
  | 'healthy'
  | 'degraded'
  | 'offline'

// ==========================================
// FORMATTING FUNCTIONS
// ==========================================

function formatScore(score: number | null): string {
  if (score === null) {
    return '—'
  }

  return `${Number(score.toFixed(2))}%`
}

function formatDateTime(value: string | null): string {
  if (!value) {
    return 'No ranking sessions yet'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable'
  }

  return date.toLocaleString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ==========================================
// HEALTH RESPONSE VALIDATION
// ==========================================

function isValidHealthResponse(
  value: unknown
): value is SystemHealth {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const data = value as Record<string, unknown>

  return (
    (
      data.status === 'healthy' ||
      data.status === 'degraded'
    ) &&
    data.backendConnected === true &&
    typeof data.databaseConnected === 'boolean' &&
    typeof data.engineExists === 'boolean' &&
    typeof data.aiIntegrated === 'boolean' &&
    typeof data.aiReady === 'boolean' &&
    typeof data.aiServerConnected === 'boolean' &&
    typeof data.aiModelAvailable === 'boolean' &&
    typeof data.aiModel === 'string' &&
    (
      data.aiError === null ||
      typeof data.aiError === 'string'
    ) &&
    typeof data.timestamp === 'string' &&
    !Number.isNaN(new Date(data.timestamp).getTime())
  )
}

// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {
  const [activePage, setActivePage] =
    useState('Dashboard')

  const mainContentRef =
    useRef<HTMLElement | null>(null)

  const pageHeadingRef =
    useRef<HTMLHeadingElement | null>(null)

  const previousPageRef =
    useRef(activePage)

  useEffect(() => {
    if (previousPageRef.current === activePage) {
      return
    }

    previousPageRef.current = activePage

    pageHeadingRef.current?.focus({
      preventScroll: true,
    })

    window.scrollTo({
      top: 0,
      behavior: 'instant',
    })
  }, [activePage])

  const [dashboardStats, setDashboardStats] =
    useState<DashboardStats | null>(null)

  const [statsLoading, setStatsLoading] =
    useState(true)

  const [statsError, setStatsError] =
    useState('')

  const [lastUpdated, setLastUpdated] =
    useState<string | null>(null)

  // ========================================
  // SYSTEM HEALTH STATE
  // ========================================

  const [systemHealth, setSystemHealth] =
    useState<SystemHealth | null>(null)

  const [healthState, setHealthState] =
    useState<HealthState>('checking')

  const [healthLoading, setHealthLoading] =
    useState(true)

  const [healthError, setHealthError] =
    useState('')

  const [lastHealthCheck, setLastHealthCheck] =
    useState<string | null>(null)

  const [showHealthPanel, setShowHealthPanel] =
    useState(false)

  const healthControllerRef =
    useRef<AbortController | null>(null)

  const healthPanelRef =
    useRef<HTMLDivElement | null>(null)

  const healthButtonRef =
    useRef<HTMLButtonElement | null>(null)

  const menuItems = [
    'Dashboard',
    'Rank Resumes',
    'Ranking History',
    'Candidates',
    'DSA Explorer',
    'About Project',
  ]

  // ========================================
  // FETCH SYSTEM HEALTH
  // ========================================

  const fetchSystemHealth = useCallback(
    async () => {
      // Prevent overlapping health requests.
      if (healthControllerRef.current) {
        return
      }

      const controller = new AbortController()

      healthControllerRef.current = controller

      let timedOut = false

      setHealthLoading(true)
      setHealthError('')

      const timeoutId = window.setTimeout(() => {
        timedOut = true
        controller.abort()
      }, HEALTH_CHECK_TIMEOUT)

      try {
        const response = await fetch(
          `${API_URL}/health`,
          {
            method: 'GET',
            cache: 'no-store',
            signal: controller.signal,
          }
        )

        if (!response.ok) {
          throw new Error(
            `Health API returned HTTP ${response.status}.`
          )
        }

        const data: unknown = await response.json()

        if (!isValidHealthResponse(data)) {
          throw new Error(
            'Invalid health response received.'
          )
        }

        if (healthControllerRef.current !== controller) {
          return
        }

        setSystemHealth(data)

        const coreServicesAvailable =
          data.status === 'healthy' &&
          data.backendConnected &&
          data.databaseConnected &&
          data.engineExists

        setHealthState(
          coreServicesAvailable
            ? 'healthy'
            : 'degraded'
        )

        setLastHealthCheck(
          new Date().toISOString()
        )
      } catch (error) {
        if (healthControllerRef.current !== controller) {
          return
        }

        if (controller.signal.aborted && !timedOut) {
          return
        }

        // Clear previous results so unavailable
        // components are not shown as healthy.
        setSystemHealth(null)
        setHealthState('offline')

        setLastHealthCheck(
          new Date().toISOString()
        )

        if (timedOut) {
          setHealthError(
            'The system health request timed out.'
          )
        } else if (error instanceof Error) {
          setHealthError(error.message)
        } else {
          setHealthError(
            'Unable to contact the backend.'
          )
        }
      } finally {
        window.clearTimeout(timeoutId)

        if (healthControllerRef.current === controller) {
          healthControllerRef.current = null
          setHealthLoading(false)
        }
      }
    },
    []
  )

  // ========================================
  // AUTOMATIC HEALTH MONITORING
  // ========================================

  useEffect(() => {
    void fetchSystemHealth()

    const intervalId = window.setInterval(
      () => {
        void fetchSystemHealth()
      },
      HEALTH_CHECK_INTERVAL
    )

    return () => {
      window.clearInterval(intervalId)

      const controller = healthControllerRef.current

      healthControllerRef.current = null

      controller?.abort()
    }
  }, [fetchSystemHealth])

  // ========================================
  // CLOSE HEALTH PANEL
  // ========================================

  useEffect(() => {
    if (!showHealthPanel) {
      return
    }

    function handleOutsideClick(event: MouseEvent) {
      if (
        healthPanelRef.current &&
        event.target instanceof Node &&
        !healthPanelRef.current.contains(event.target)
      ) {
        setShowHealthPanel(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setShowHealthPanel(false)
        healthButtonRef.current?.focus()
      }
    }

    document.addEventListener(
      'mousedown',
      handleOutsideClick
    )

    document.addEventListener(
      'keydown',
      handleEscape
    )

    return () => {
      document.removeEventListener(
        'mousedown',
        handleOutsideClick
      )

      document.removeEventListener(
        'keydown',
        handleEscape
      )
    }
  }, [showHealthPanel])

  // ========================================
  // HEALTH DISPLAY VALUES
  // ========================================

  const healthLabels: Record<HealthState, string> = {
    checking: 'Checking System',
    healthy: 'System Operational',
    degraded: 'System Degraded',
    offline: 'Backend Offline',
  }

  const healthComponents = [
    {
      name: 'React Frontend',
      description: 'User interface',
      status: 'Running',
      tone: 'healthy',
    },
    {
      name: 'FastAPI Backend',
      description: 'Application API',

      status: systemHealth
        ? 'Connected'
        : healthState === 'checking'
          ? 'Checking...'
          : 'Unreachable',

      tone: systemHealth
        ? 'healthy'
        : healthState === 'checking'
          ? 'pending'
          : 'offline',
    },
    {
      name: 'PostgreSQL Database',
      description: 'Persistent data storage',

      status: systemHealth
        ? systemHealth.databaseConnected
          ? 'Connected'
          : 'Unavailable'
        : 'Unknown',

      tone: systemHealth
        ? systemHealth.databaseConnected
          ? 'healthy'
          : 'offline'
        : 'pending',
    },
    {
      name: 'C++ Ranking Engine',
      description: 'DSA executable availability',

      status: systemHealth
        ? systemHealth.engineExists
          ? 'Executable available'
          : 'Executable missing'
        : 'Unknown',

      tone: systemHealth
        ? systemHealth.engineExists
          ? 'healthy'
          : 'offline'
        : 'pending',
    },
    {
      name: 'Ollama AI Service',
      description: 'Local AI server connectivity',

      status: systemHealth
        ? systemHealth.aiServerConnected
          ? 'Connected'
          : 'Unavailable'
        : 'Unknown',

      tone: systemHealth
        ? systemHealth.aiServerConnected
          ? 'healthy'
          : 'degraded'
        : 'pending',
    },
    {
      name: 'AI Model',
      description: systemHealth
        ? systemHealth.aiModel
        : 'Local language model',

      status: systemHealth
        ? !systemHealth.aiServerConnected
          ? 'Unconfirmed'
          : systemHealth.aiModelAvailable
            ? 'Available'
            : 'Not installed'
        : 'Unknown',

      tone: systemHealth
        ? systemHealth.aiModelAvailable
          ? 'healthy'
          : 'degraded'
        : 'pending',
    },
    {
      name: 'AI-assisted Processing',
      description: 'Optional intelligent extraction',

      status: systemHealth
        ? !systemHealth.aiIntegrated
          ? 'Not integrated'
          : systemHealth.aiReady
            ? 'Ready'
            : 'Unavailable'
        : 'Unknown',

      tone: systemHealth
        ? systemHealth.aiReady
          ? 'healthy'
          : 'degraded'
        : 'pending',
    },
  ]

  // ========================================
  // FETCH DASHBOARD STATISTICS
  // ========================================

  const fetchDashboardStats = useCallback(
    async (signal?: AbortSignal) => {
      setStatsLoading(true)
      setStatsError('')

      try {
        const response = await fetch(
          `${API_URL}/dashboard-stats`,
          {
            method: 'GET',
            cache: 'no-store',
            signal,
          }
        )

        if (!response.ok) {
          throw new Error(
            'Unable to retrieve dashboard statistics.'
          )
        }

        const data: DashboardStats =
          await response.json()

        if (signal?.aborted) {
          return
        }

        setDashboardStats(data)

        setLastUpdated(
          new Date().toISOString()
        )
      } catch (error) {
        if (signal?.aborted) {
          return
        }

        if (error instanceof Error) {
          setStatsError(error.message)
        } else {
          setStatsError(
            'An unexpected error occurred.'
          )
        }
      } finally {
        if (!signal?.aborted) {
          setStatsLoading(false)
        }
      }
    },
    []
  )

  // ========================================
  // REFRESH WHEN RETURNING TO DASHBOARD
  // ========================================

  useEffect(() => {
    if (activePage !== 'Dashboard') {
      return
    }

    const controller = new AbortController()

    void fetchDashboardStats(controller.signal)

    return () => {
      controller.abort()
    }
  }, [activePage, fetchDashboardStats])

  // ========================================
  // DASHBOARD CARD VALUES
  // ========================================

  const statistics = [
    {
      label: 'Total Resumes',

      value: dashboardStats
        ? dashboardStats.totalResumes.toLocaleString()
        : '—',

      description: 'Stored resume records',
      icon: '01',
      theme: 'blue',
    },
    {
      label: 'Ranked Candidates',

      value: dashboardStats
        ? dashboardStats.rankedCandidates.toLocaleString()
        : '—',

      description: 'Distinct ranked candidate records',
      icon: '02',
      theme: 'purple',
    },
    {
      label: 'Ranking Sessions',

      value: dashboardStats
        ? dashboardStats.totalRankingSessions.toLocaleString()
        : '—',

      description: 'Saved recruitment evaluations',
      icon: '03',
      theme: 'teal',
    },
    {
      label: 'Highest Match',

      value: dashboardStats
        ? formatScore(dashboardStats.highestScore)
        : '—',

      description: 'Highest recorded match score',
      icon: '04',
      theme: 'green',
    },
    {
      label: 'Average Match',

      value: dashboardStats
        ? formatScore(dashboardStats.averageScore)
        : '—',

      description: 'Average across saved evaluations',
      icon: '05',
      theme: 'orange',
    },
    {
      label: 'Sessions Needing Review',

      value: dashboardStats
        ? dashboardStats.provisionalSessions.toLocaleString()
        : '—',

      description: 'Sessions flagged as provisional',
      icon: '06',
      theme: 'red',
    },
  ]

  // ========================================
  // APPLICATION LAYOUT
  // ========================================

  return (
    <div className="app-layout">

      <a
        className="rr-skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          mainContentRef.current?.focus()
        }}
      >
        Skip to main content
      </a>

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">R</div>

          <div>
            <h2>ResumeRank</h2>
            <span>Intelligent Recruitment</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {menuItems.map((item) => (
            <button
              key={item}
              type="button"
              className={`nav-item ${
                activePage === item ? 'active' : ''
              }`}
              aria-current={activePage === item ? "page" : undefined}
              onClick={() => setActivePage(item)}
            >
              <AppIcon name={item} size={20} />
              <span className="nav-item-label">{item}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <p>Intelligent Resume Ranking System</p>

          <span>
            AI + Data Structures & Algorithms
          </span>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main
        id="main-content"
        className="main-content"
        ref={mainContentRef}
        tabIndex={-1}
      >

        {/* TOPBAR */}

        <header className="topbar">

          <div>
            <p className="breadcrumb">
              Workspace / {activePage}
            </p>

            <h1
              ref={pageHeadingRef}
              tabIndex={-1}
            >
              {activePage}
            </h1>
          </div>

          <div className="topbar-right">

            {/* LIVE SYSTEM STATUS */}

            <div
              className="system-health-wrapper"
              ref={healthPanelRef}
            >
              <button
                ref={healthButtonRef}
                type="button"
                className={`system-status system-status-${healthState}`}
                aria-expanded={showHealthPanel}
                aria-controls="system-health-panel"
                onClick={() =>
                  setShowHealthPanel(
                    (previous) => !previous
                  )
                }
              >
                <span
                  className={`status-dot status-dot-${healthState}`}
                  aria-hidden="true"
                />

                <span aria-live="polite">
                  {healthLabels[healthState]}
                </span>

                <span
                  className={`health-chevron ${
                    showHealthPanel
                      ? 'health-chevron-open'
                      : ''
                  }`}
                  aria-hidden="true"
                >
                  ▾
                </span>
              </button>

              {/* EXPANDABLE HEALTH PANEL */}

              {showHealthPanel && (
                <section
                  id="system-health-panel"
                  className="system-health-panel"
                  aria-label="System health details"
                >
                  <div className="health-panel-header">

                    <div>
                      <span className="health-panel-eyebrow">
                        LIVE MONITORING
                      </span>

                      <h3>System Health</h3>

                      <p>
                        Service availability and
                        integration status.
                      </p>
                    </div>

                    <button
                      type="button"
                      className="health-close-button"
                      aria-label="Close system health panel"
                      onClick={() => {
                        setShowHealthPanel(false)
                        healthButtonRef.current?.focus()
                      }}
                    >
                      ×
                    </button>

                  </div>

                  <div
                    className={`health-overall health-overall-${healthState}`}
                  >
                    <span
                      className={`health-component-dot health-dot-${healthState}`}
                      aria-hidden="true"
                    />

                    <strong>
                      {healthLabels[healthState]}
                    </strong>
                  </div>

                  <div className="health-component-list">

                    {healthComponents.map((component) => (
                      <div
                        className="health-component"
                        key={component.name}
                      >
                        <span
                          className={`health-component-dot health-dot-${component.tone}`}
                          aria-hidden="true"
                        />

                        <div className="health-component-info">

                          <strong>
                            {component.name}
                          </strong>

                          <span>
                            {component.description}
                          </span>

                        </div>

                        <span
                          className={`health-component-status health-text-${component.tone}`}
                        >
                          {component.status}
                        </span>

                      </div>
                    ))}

                  </div>

                  {healthError && (
                    <div
                      className="health-error-message"
                      role="alert"
                    >
                      <strong>
                        Health check unsuccessful
                      </strong>

                      <p>{healthError}</p>

                      <p>
                        Make sure the FastAPI
                        backend is running.
                      </p>
                    </div>
                  )}

                  <div className="health-panel-note">

                    {systemHealth ? (
                      <>
                        <p>
                          <strong
                            className={
                              systemHealth.aiReady
                                ? 'health-text-healthy'
                                : 'health-text-degraded'
                            }
                          >
                            {systemHealth.aiReady
                              ? 'AI-assisted processing available'
                              : 'AI-assisted processing unavailable'}
                          </strong>
                        </p>

                        <p>
                          {systemHealth.aiReady
                            ? 'Local AI extraction is ready. Automatic rule-based fallback is enabled.'
                            : 'Resume extraction can continue using the rule-based parser.'}
                        </p>

                        {systemHealth.aiError && (
                          <p>
                            AI status: {systemHealth.aiError}
                          </p>
                        )}
                      </>
                    ) : (
                      <p>
                        AI availability cannot be verified
                        until the backend responds.
                      </p>
                    )}

                    <p>
                      Engine availability does not verify
                      algorithm correctness. AI readiness
                      does not guarantee successful inference.
                    </p>

                  </div>

                  <div className="health-panel-footer">

                    <div className="health-check-time">

                      <span>Last checked</span>

                      <strong>
                        {lastHealthCheck
                          ? formatDateTime(lastHealthCheck)
                          : 'Checking...'}
                      </strong>

                      <small>
                        Auto-check every 30 seconds
                      </small>

                    </div>

                    <button
                      type="button"
                      className="health-refresh-button"
                      disabled={healthLoading}
                      onClick={() => {
                        void fetchSystemHealth()
                      }}
                    >
                      {healthLoading
                        ? 'Checking...'
                        : '↻ Check Now'}
                    </button>

                  </div>

                </section>
              )}

            </div>

          </div>

        </header>

        {/* DASHBOARD PAGE */}

        {activePage === 'Dashboard' ? (
          <>

            {/* WELCOME BANNER */}

            <section className="welcome-banner">

              <div>
                <span className="eyebrow">
                  SMART RECRUITMENT PLATFORM
                </span>

                <h2>Find the right talent, faster.</h2>

                <p>
                  Analyze resumes, compare candidate
                  qualifications, and rank applicants
                  using intelligent algorithms.
                </p>

                <button
                  type="button"
                  className="primary-button"
                  onClick={() =>
                    setActivePage('Rank Resumes')
                  }
                >
                  Start Ranking Resumes
                </button>

              </div>

              <div className="banner-decoration">
                AI
              </div>

            </section>

            {/* DASHBOARD STATISTICS */}

            <section
              className="dashboard-overview"
              aria-busy={statsLoading}
            >
              <div className="dashboard-section-heading">

                <div>
                  <span className="dashboard-eyebrow">
                    RECRUITMENT ANALYTICS
                  </span>

                  <h2>Recruitment Overview</h2>

                  <p>
                    Statistics from your saved ranking
                    sessions.
                  </p>
                </div>

                <button
                  type="button"
                  className="dashboard-refresh-button"
                  disabled={statsLoading}
                  onClick={() => {
                    void fetchDashboardStats()
                  }}
                >
                  {statsLoading
                    ? 'Refreshing...'
                    : '↻ Refresh Statistics'}
                </button>

              </div>

              {/* ERROR MESSAGE */}

              {statsError && (
                <div
                  className="dashboard-error"
                  role="alert"
                >
                  <strong>
                    Statistics unavailable
                  </strong>

                  <p>{statsError}</p>

                  <p>
                    Make sure the FastAPI backend and
                    PostgreSQL database are running.
                  </p>

                  {dashboardStats && (
                    <p>
                      Previously retrieved statistics
                      are displayed below and may be
                      outdated.
                    </p>
                  )}

                  <button
                    type="button"
                    className="dashboard-retry-button"
                    disabled={statsLoading}
                    onClick={() => {
                      void fetchDashboardStats()
                    }}
                  >
                    Try Again
                  </button>

                </div>
              )}

              {/* LOADING MESSAGE */}

              {statsLoading && (
                <div
                  className="dashboard-loading"
                  role="status"
                >
                  <span className="dashboard-spinner" />

                  <span>
                    Retrieving recruitment statistics...
                  </span>
                </div>
              )}

              {/* STATISTICS CARDS */}

              <div className="stats-grid dashboard-stats-grid">

                {statistics.map((stat) => (
                  <div
                    key={stat.label}
                    className={`stat-card dashboard-stat-card stat-${stat.theme}`}
                  >
                    <div className="stat-card-top">

                      <span>{stat.label}</span>

                      <div
                        className="stat-icon"
                        aria-hidden="true"
                      >
                        <AppIcon name={stat.icon} size={22} />
                      </div>

                    </div>

                    <h3>
                      {statsLoading && !dashboardStats
                        ? <Skeleton variant="value" />
                        : stat.value}
                    </h3>

                    <p>{stat.description}</p>

                  </div>
                ))}

              </div>

              {/* STATISTICS TIMESTAMP */}

              <div className="dashboard-update-info">

                <span>
                  Last updated:{' '}

                  <strong>
                    {lastUpdated
                      ? formatDateTime(lastUpdated)
                      : 'Not yet retrieved'}
                  </strong>
                </span>

                {statsError && dashboardStats && (
                  <span className="dashboard-stale-label">
                    Outdated statistics
                  </span>
                )}

              </div>

            </section>

            {/* RANKING ACTIVITY SUMMARY */}

            {dashboardStats && (
              <section className="dashboard-activity">

                <div className="dashboard-section-heading">

                  <div>
                    <span className="dashboard-eyebrow">
                      DATABASE SUMMARY
                    </span>

                    <h2>Ranking Activity</h2>

                    <p>
                      Overview of stored recruitment
                      operations.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="dashboard-refresh-button"
                    onClick={() =>
                      setActivePage('Ranking History')
                    }
                  >
                    View Ranking History
                  </button>

                </div>

                <div className="dashboard-activity-grid">

                  <div className="activity-item">

                    <span>Stored Jobs</span>

                    <strong>
                      {dashboardStats.totalJobs}
                    </strong>

                  </div>

                  <div className="activity-item">

                    <span>Total Evaluations</span>

                    <strong>
                      {dashboardStats.totalEvaluations}
                    </strong>

                  </div>

                  <div className="activity-item">

                    <span>Completed Sessions</span>

                    <strong>
                      {dashboardStats.completedSessions}
                    </strong>

                  </div>

                  <div className="activity-item">

                    <span>Non-Provisional Sessions</span>

                    <strong>
                      {dashboardStats.finalizedSessions}
                    </strong>

                  </div>

                </div>

                {/* COMPLETION SUMMARY */}

                <div className="dashboard-completion">

                  <div className="completion-heading">

                    <span>
                      Non-Provisional Session Overview
                    </span>

                    <strong>
                      {dashboardStats.completedSessions > 0
                        ? (
                            (
                              dashboardStats.finalizedSessions /
                              dashboardStats.completedSessions
                            ) * 100
                          ).toFixed(1)
                        : '0'}%
                    </strong>

                  </div>

                  <div
                    className="completion-track"
                    role="progressbar"
                    aria-label="Non-provisional sessions"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={
                      dashboardStats.completedSessions > 0
                        ? Math.min(
                            100,
                            Math.max(
                              0,
                              (
                                dashboardStats.finalizedSessions /
                                dashboardStats.completedSessions
                              ) * 100
                            )
                          )
                        : 0
                    }
                  >
                    <div
                      className="completion-fill"
                      style={{
                        width: `${
                          dashboardStats.completedSessions > 0
                            ? Math.min(
                                100,
                                Math.max(
                                  0,
                                  (
                                    dashboardStats.finalizedSessions /
                                    dashboardStats.completedSessions
                                  ) * 100
                                )
                              )
                            : 0
                        }%`,
                      }}
                    />

                  </div>

                  <div className="completion-description">

                    <span>
                      {dashboardStats.finalizedSessions}{' '}
                      non-provisional
                    </span>

                    <span>
                      {dashboardStats.provisionalSessions}{' '}
                      provisional
                    </span>

                  </div>

                  <p className="dashboard-disclaimer">
                    Non-provisional status does not
                    guarantee that resume information
                    has been manually verified.
                  </p>

                </div>

                {/* LAST RANKING */}

                <div className="dashboard-last-ranking">

                  <span>Most Recent Ranking</span>

                  <strong>
                    {formatDateTime(
                      dashboardStats.lastRankingAt
                    )}
                  </strong>

                </div>

              </section>
            )}

            {/* HOW RESUMERANK WORKS */}

            <section className="info-section">

              <h2>How ResumeRank Works</h2>

              <div className="steps-grid">

                <div className="step-card">

                  <div className="step-number">
                    01
                  </div>

                  <h3>Define Job Requirements</h3>

                  <p>
                    Enter required skills, education,
                    experience, and preferred
                    qualifications.
                  </p>

                </div>

                <div className="step-card">

                  <div className="step-number">
                    02
                  </div>

                  <h3>Upload Resumes</h3>

                  <p>
                    Upload candidate resumes in PDF or
                    DOCX format for automatic text
                    extraction.
                  </p>

                </div>

                <div className="step-card">

                  <div className="step-number">
                    03
                  </div>

                  <h3>Analyze and Rank</h3>

                  <p>
                    Our C++ ranking engine evaluates
                    candidates and produces a sorted
                    list of matches.
                  </p>

                </div>

              </div>

            </section>

          </>

        ) : activePage === 'Rank Resumes' ? (

<RankResumes
  aiReady={systemHealth?.aiReady ?? null}
  aiModel={systemHealth?.aiModel ?? null}
  aiError={systemHealth?.aiError ?? null}
/>
        ) : activePage === 'Ranking History' ? (

          <RankingHistory />

        ) : activePage === 'Candidates' ? (

          <Candidates />

        ) : activePage === 'DSA Explorer' ? (

          <DSAExplorer />

        ) : activePage === 'About Project' ? (

          <About />

        ) : (

          <section className="placeholder-page">

            <h2>{activePage}</h2>

            <p>
              This section will be implemented in the
              next development steps.
            </p>

            <button
              type="button"
              className="primary-button"
              onClick={() =>
                setActivePage('Dashboard')
              }
            >
              Back to Dashboard
            </button>

          </section>

        )}

      </main>

    </div>
  )
}

export default App
