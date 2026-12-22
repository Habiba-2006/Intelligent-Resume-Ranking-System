
import { useEffect, useId, useRef, useState } from 'react'
import './ReportExport.css'

const API_URL = 'http://127.0.0.1:8000'

type ReportFormat = 'pdf' | 'csv'

type Props = {
  sessionId?: number | null
}

function DownloadIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M4 16v4h16v-4" />
    </svg>
  )
}

function FileIcon({ format }: { format: ReportFormat }) {
  return (
    <svg
      width="25"
      height="25"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />

      {format === 'pdf' ? (
        <>
          <path d="M8 13h8" />
          <path d="M8 17h8" />
        </>
      ) : (
        <>
          <rect x="7" y="11" width="10" height="7" />
          <path d="M7 14.5h10" />
          <path d="M12 11v7" />
        </>
      )}
    </svg>
  )
}

function ReportExport({ sessionId }: Props) {

  const [isOpen, setIsOpen] = useState(false)

  const [includePhotos, setIncludePhotos] =
    useState(false)

  const [downloading, setDownloading] =
    useState<ReportFormat | null>(null)

  const [error, setError] = useState('')

  const [success, setSuccess] = useState('')

  const containerRef = useRef<HTMLDivElement>(null)

  const triggerRef = useRef<HTMLButtonElement>(null)

  const requestRef = useRef<AbortController | null>(null)

  const panelId = useId()

  const validSession =
    typeof sessionId === 'number' &&
    Number.isSafeInteger(sessionId) &&
    sessionId > 0

  // ======================================================
  // RESET WHEN RANKING SESSION CHANGES
  // ======================================================

  useEffect(() => {

    setIsOpen(false)
    setIncludePhotos(false)
    setDownloading(null)
    setError('')
    setSuccess('')

    return () => {

      const controller = requestRef.current

      requestRef.current = null

      controller?.abort()
    }

  }, [sessionId])

  // ======================================================
  // CLOSE ON OUTSIDE CLICK OR ESCAPE
  // ======================================================

  useEffect(() => {

    if (!isOpen) {
      return
    }

    function handleOutsideClick(event: PointerEvent) {

      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {

      if (event.key === 'Escape') {

        setIsOpen(false)

        triggerRef.current?.focus()
      }
    }

    document.addEventListener(
      'pointerdown',
      handleOutsideClick
    )

    document.addEventListener(
      'keydown',
      handleEscape
    )

    return () => {

      document.removeEventListener(
        'pointerdown',
        handleOutsideClick
      )

      document.removeEventListener(
        'keydown',
        handleEscape
      )
    }

  }, [isOpen])

  // ======================================================
  // REPORT DOWNLOAD
  // ======================================================

  async function downloadReport(format: ReportFormat) {

    if (!validSession || requestRef.current) {
      return
    }

    const controller = new AbortController()

    requestRef.current = controller

    setDownloading(format)
    setError('')
    setSuccess('')

    let timedOut = false

    const timeout = window.setTimeout(() => {

      timedOut = true

      controller.abort()

    }, 60000)

    try {

      const query =
        format === 'pdf' && includePhotos
          ? '?include_photos=true'
          : ''

      const response = await fetch(
        `${API_URL}/ranking-history/${sessionId}/export/${format}${query}`,
        {
          method: 'GET',
          signal: controller.signal,
          cache: 'no-store',
        }
      )

      if (!response.ok) {

        if (response.status === 404) {

          throw new Error(
            'This ranking session is no longer available.'
          )
        }

        if (response.status === 503) {

          throw new Error(
            'Ranking information is temporarily unavailable. Please try again.'
          )
        }

        throw new Error(
          `Unable to generate the ${format.toUpperCase()} report. Please try again.`
        )
      }

      const contentType =
        response.headers.get('content-type') || ''

      const expectedType =
        format === 'pdf'
          ? 'application/pdf'
          : 'text/csv'

      if (
        contentType.split(';')[0].trim().toLowerCase()
        !== expectedType
      ) {

        throw new Error(
          'An unexpected report format was received.'
        )
      }

      const blob = await response.blob()

      if (blob.size === 0) {

        throw new Error(
          'The generated report is empty.'
        )
      }

      if (controller.signal.aborted) {
        return
      }

      // Read the filename supplied by the server.

      const disposition =
        response.headers.get('content-disposition') || ''

      const filenameMatch = disposition.match(
        /filename="([^"]+)"/i
      )

      const photoSuffix =
        format === 'pdf' && includePhotos
          ? '_with_photos'
          : ''

      const fallbackFilename =
        `ResumeRank_Session_${sessionId}${photoSuffix}.${format}`

      const filename =
        filenameMatch?.[1] || fallbackFilename

      const safeFilename = filename.replace(
        /[^a-zA-Z0-9_.-]/g,
        '_'
      )

      // Create a temporary browser download URL.

      const objectUrl = URL.createObjectURL(blob)

      const link = document.createElement('a')

      try {

        link.href = objectUrl

        link.download = safeFilename

        document.body.appendChild(link)

        link.click()

      } finally {

        link.remove()

        window.setTimeout(() => {

          URL.revokeObjectURL(objectUrl)

        }, 30000)
      }

      setIsOpen(false)

      triggerRef.current?.focus()

      setSuccess(
        `${format.toUpperCase()} report download started.`
      )

    } catch (err) {

      if (requestRef.current !== controller) {
        return
      }

      if (timedOut) {

        setError(
          'Report generation took too long. Please try again.'
        )

      } else if (controller.signal.aborted) {

        return

      } else if (err instanceof TypeError) {

        setError(
          'Unable to connect to the report service. Check your connection and try again.'
        )

      } else {

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to download the report.'
        )
      }

    } finally {

      window.clearTimeout(timeout)

      if (requestRef.current === controller) {

        requestRef.current = null

        setDownloading(null)
      }
    }
  }

  // ======================================================
  // EXPORT INTERFACE
  // ======================================================

  return (

    <div
      className="report-export"
      ref={containerRef}
    >

      <button
        ref={triggerRef}
        type="button"
        className="report-export-trigger"
        aria-expanded={isOpen}
        aria-controls={panelId}
        disabled={!validSession}
        onClick={() => setIsOpen(!isOpen)}
        title={
          validSession
            ? 'Export ranking results'
            : 'Reports require a saved ranking session'
        }
      >

        {downloading ? (
          <span
            className="report-export-spinner"
            aria-hidden="true"
          />
        ) : (
          <DownloadIcon />
        )}

        <span>
          {downloading
            ? 'Generating Report...'
            : 'Export Report'}
        </span>

        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
          className={
            isOpen
              ? 'report-export-chevron open'
              : 'report-export-chevron'
          }
        >
          <path d="m6 9 6 6 6-6" />
        </svg>

      </button>

      {isOpen && (

        <div
          id={panelId}
          className="report-export-panel"
          aria-busy={downloading !== null}
        >

          <div className="report-export-heading">

            <h3>Export Ranking Results</h3>

            <p>
              Choose your preferred report format.
            </p>

          </div>

          {/* PDF REPORT */}

          <button
            type="button"
            className="report-export-option"
            disabled={downloading !== null}
            onClick={() => void downloadReport('pdf')}
          >

            <span className="report-format-icon pdf">
              <FileIcon format="pdf" />
            </span>

            <span className="report-format-info">

              <strong>
                {downloading === 'pdf'
                  ? 'Generating PDF...'
                  : 'Download PDF Report'}
              </strong>

              <small>
                Professional candidate evaluation report
              </small>

            </span>

            {downloading === 'pdf' ? (
              <span
                className="report-export-spinner"
                aria-hidden="true"
              />
            ) : (
              <DownloadIcon />
            )}

          </button>

          <label className="report-photo-option">

            <input
              type="checkbox"
              checked={includePhotos}
              disabled={downloading !== null}
              onChange={(event) =>
                setIncludePhotos(event.target.checked)
              }
            />

            <span>
              Include candidate photographs
            </span>

          </label>

          <p className="report-photo-note">

            Optional, unverified resume images.
            Photographs do not affect ranking scores.

          </p>

          <div className="report-export-divider" />

          {/* CSV REPORT */}

          <button
            type="button"
            className="report-export-option"
            disabled={downloading !== null}
            onClick={() => void downloadReport('csv')}
          >

            <span className="report-format-icon csv">
              <FileIcon format="csv" />
            </span>

            <span className="report-format-info">

              <strong>
                {downloading === 'csv'
                  ? 'Generating CSV...'
                  : 'Download CSV Report'}
              </strong>

              <small>
                Complete ranking data for spreadsheets
              </small>

            </span>

            {downloading === 'csv' ? (
              <span
                className="report-export-spinner"
                aria-hidden="true"
              />
            ) : (
              <DownloadIcon />
            )}

          </button>

          <p className="report-confidential-note">

            Reports contain confidential candidate
            information. Handle them responsibly.

          </p>

        </div>
      )}

      {error && (

        <div
          className="report-export-error"
          role="alert"
        >

          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss download error"
          >
            &times;
          </button>

        </div>
      )}

      {success && (

        <div
          className="report-export-success"
          role="status"
        >

          <span>{success}</span>

          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Dismiss download notification"
          >
            &times;
          </button>

        </div>
      )}

    </div>
  )
}

export default ReportExport
