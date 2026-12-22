
import {
  useState,
  useRef,
  useEffect,
  type DragEvent,
} from 'react'

import './JobDescriptionUpload.css'

export type ExtractedJob = {
  title: string
  requiredSkills: string[]
  requiredExperience: number | null
  requiredEducation: string
  preferredProjects: string[]
  preferredCertifications: string[]
  additionalRequirements: string[]
}

export type JobExtractionResult = {
  filename: string
  fileType: string
  characterCount: number
  extractedText: string
  job: ExtractedJob
  preferredSkills: string[]
  warnings: string[]
  extractionMethod: string
  requiresReview: boolean
  discrepancies: {
    field: string
    ruleBasedValue: unknown
    aiSuggestedValue: unknown
    requiresReview: boolean
  }[]
  suggestions: {
    preferredProjects: string[]
    preferredCertifications: string[]
  }
  aiMetadata: {
    aiRequested: boolean
    aiUsed: boolean
    aiFallback: boolean
  }
}

type JobDescriptionUploadProps = {
  disabled: boolean
  aiReady: boolean | null
  onExtracted: (result: JobExtractionResult) => void
  onBusyChange: (busy: boolean) => void
  onDocumentInvalidated: () => void
}

type ExtractionMode = 'fast' | 'ai'

const API_URL = 'http://127.0.0.1:8000'

const MAX_FILE_SIZE = 10 * 1024 * 1024

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'string')
  )
}

function isValidResult(
  value: unknown
): value is JobExtractionResult {
  if (!value || typeof value !== 'object') {
    return false
  }

  const data = value as JobExtractionResult
  const job = data.job

  return Boolean(
    job &&
    typeof data.filename === 'string' &&
    typeof data.extractedText === 'string' &&
    typeof job.title === 'string' &&
    isStringArray(job.requiredSkills) &&
    (
      job.requiredExperience === null ||
      (
        typeof job.requiredExperience === 'number' &&
        Number.isFinite(job.requiredExperience) &&
        job.requiredExperience >= 0
      )
    ) &&
    typeof job.requiredEducation === 'string' &&
    isStringArray(job.preferredProjects) &&
    isStringArray(job.preferredCertifications) &&
    isStringArray(job.additionalRequirements) &&
    isStringArray(data.preferredSkills) &&
    isStringArray(data.warnings) &&
    Array.isArray(data.discrepancies) &&
    data.suggestions &&
    isStringArray(data.suggestions.preferredProjects) &&
    isStringArray(data.suggestions.preferredCertifications) &&
    data.aiMetadata &&
    typeof data.aiMetadata.aiRequested === 'boolean' &&
    typeof data.aiMetadata.aiUsed === 'boolean' &&
    typeof data.aiMetadata.aiFallback === 'boolean' &&
    typeof data.requiresReview === 'boolean'
  )
}

function JobDescriptionUpload({
  disabled,
  aiReady,
  onExtracted,
  onBusyChange,
  onDocumentInvalidated,
}: JobDescriptionUploadProps) {

  const [file, setFile] = useState<File | null>(null)

  const [mode, setMode] =
    useState<ExtractionMode>('fast')

  const [extracting, setExtracting] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const extractionStartedAt = useRef(0)

  useEffect(() => {
    if (!extracting) return

    const updateElapsed = () => {
      setElapsedSeconds(
        Math.floor(
          (performance.now() - extractionStartedAt.current) / 1000
        )
      )
    }

    updateElapsed()

    const interval = window.setInterval(updateElapsed, 1000)

    return () => window.clearInterval(interval)
  }, [extracting])

  const elapsedLabel =
    String(Math.floor(elapsedSeconds / 60)).padStart(2, '0') +
    ':' +
    String(elapsedSeconds % 60).padStart(2, '0')
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  const [result, setResult] =
    useState<JobExtractionResult | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)

  const requestRef =
    useRef<AbortController | null>(null)

  const busy = disabled || extracting

  useEffect(() => {
    return () => {
      requestRef.current?.abort()
    }
  }, [])

  function selectFile(selected: File) {
    if (busy) return

    onDocumentInvalidated()

    setError('')
    setResult(null)
    setFile(null)

    const extension =
      selected.name.split('.').pop()?.toLowerCase()

    if (extension !== 'pdf' && extension !== 'docx') {
      setError('Please select a PDF or DOCX document.')
      return
    }

    if (selected.size === 0) {
      setError('The selected document is empty.')
      return
    }

    if (selected.size > MAX_FILE_SIZE) {
      setError('The document exceeds the 10 MB size limit.')
      return
    }

    setFile(selected)
  }

  function removeFile() {
    if (busy) return

    onDocumentInvalidated()

    setFile(null)
    setResult(null)
    setError('')

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)

    if (busy) return

    const droppedFiles = event.dataTransfer.files

    if (droppedFiles.length !== 1) {
      removeFile()

      setError(
        'Please upload one job description at a time.'
      )

      return
    }

    selectFile(droppedFiles[0])
  }

  async function extractRequirements() {
    if (!file || busy || requestRef.current) return

    onDocumentInvalidated()

    setError('')
    setResult(null)
    extractionStartedAt.current = performance.now()
    setElapsedSeconds(0)
    setExtracting(true)
    onBusyChange(true)

    const controller = new AbortController()

    requestRef.current = controller

    const timeout = window.setTimeout(
      () => controller.abort(),
      180000
    )

    try {
      const formData = new FormData()

      formData.append('file', file)

      formData.append(
        'useAI',
        String(mode === 'ai')
      )

      const response = await fetch(
        `${API_URL}/upload-job-description`,
        {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        }
      )

      const payload = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof payload.detail === 'string'
            ? payload.detail
            : 'Unable to extract job requirements.'
        )
      }

      if (!isValidResult(payload.data)) {
        throw new Error(
          'The extracted requirements could not be verified.'
        )
      }

      setResult(payload.data)
      onExtracted(payload.data)

    } catch (caughtError) {
      if (controller.signal.aborted) {
        setError(
          'Extraction was interrupted or timed out. Please try again.'
        )
      } else {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : 'An unexpected extraction error occurred.'
        )
      }
    } finally {
      window.clearTimeout(timeout)

      requestRef.current = null

      setExtracting(false)
      onBusyChange(false)
    }
  }

  return (
    <div className="jd-upload-panel">

      <div
        className={`upload-area jd-drop-area ${
          dragging ? 'jd-dragging' : ''
        }`}
        onDragOver={(event) => {
          event.preventDefault()

          if (!busy) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <div className="upload-symbol">
          {'\u2191'}
        </div>

        <h4>Upload your job description</h4>

        <p>
          Drag and drop a document or browse your files.
        </p>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx"
          disabled={busy}
          hidden
          onChange={(event) => {
            const selected = event.target.files?.[0]

            if (selected) selectFile(selected)

            event.target.value = ''
          }}
        />

        <button
          type="button"
          className="jd-primary-button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          Browse Files
        </button>

        <small className="jd-file-hint">
          PDF or DOCX · Maximum 10 MB
        </small>
      </div>

      {file && (
        <div className="jd-selected-file">
          <div>
            <strong>{file.name}</strong>

            <small>
              {(file.size / 1024).toFixed(1)} KB
            </small>
          </div>

          <button
            type="button"
            className="jd-remove-button"
            disabled={busy}
            onClick={removeFile}
          >
            Remove
          </button>
        </div>
      )}

      <div className="jd-extraction-options">

        <h4>Extraction Mode</h4>

        <div className="jd-mode-grid">

          <label
            className={`jd-mode-card ${
              mode === 'fast' ? 'jd-mode-selected' : ''
            }`}
          >
            <input
              type="radio"
              name="jd-extraction-mode"
              checked={mode === 'fast'}
              disabled={busy}
              onChange={() => setMode('fast')}
            />

            <div>
              <strong>Fast Extraction</strong>

              <p>
                Quickly identify structured job requirements.
              </p>
            </div>
          </label>

          <label
            className={`jd-mode-card ${
              mode === 'ai' ? 'jd-mode-selected' : ''
            }`}
          >
            <input
              type="radio"
              name="jd-extraction-mode"
              checked={mode === 'ai'}
              disabled={busy}
              onChange={() => setMode('ai')}
            />

            <div>
              <strong>AI-Assisted Extraction</strong>

              <p>
                Enhanced analysis with additional validation.
              </p>
            </div>
          </label>

        </div>

        {mode === 'ai' && (
          <div
            className={`jd-ai-status ${
              aiReady === true
                ? 'jd-ai-online'
                : 'jd-ai-warning'
            }`}
            role="status"
          >
            {aiReady === true
              ? 'AI-assisted extraction is available.'
              : aiReady === false
                ? 'AI is currently unavailable. Standard extraction will be used if necessary.'
                : 'AI availability is unconfirmed. Standard extraction is available as a fallback.'}
          </div>
        )}

      </div>

      {error && (
        <div
          className="form-alert error-alert"
          role="alert"
        >
          {error}
        </div>
      )}

      {extracting && file && (
        <section
          className="jd-processing-panel"
          aria-label="Job description processing"
        >
          <div className="jd-processing-header">

            <div
              className="jd-processing-icon"
              aria-hidden="true"
            >
              <svg
                width="25"
                height="25"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
                <path d="M8 12h8M8 16h6" />
              </svg>
            </div>

            <div role="status">
              <h4>Analyzing Job Description</h4>
              <p>
                Please wait while we process your document.
              </p>
            </div>

            <span
              className="jd-processing-spinner"
              aria-hidden="true"
            />

          </div>

          <div className="jd-processing-document">

            <div className="jd-processing-document-info">

              <strong title={file.name}>
                {file.name}
              </strong>

              <small>
                {mode === 'ai'
                  ? 'AI-Assisted Extraction'
                  : 'Fast Extraction'}
              </small>

            </div>

            <span className="jd-processing-file-type">
              {file.name.split('.').pop()?.toUpperCase()}
            </span>

          </div>

          <div
            className="jd-processing-track"
            role="progressbar"
            aria-label="Job description extraction progress"
          >
            <div className="jd-processing-bar" />
          </div>

          <div className="jd-processing-meta">

            <span className="jd-processing-message">
              {mode === 'ai'
                ? 'Analyzing and validating job requirements...'
                : 'Identifying structured job requirements...'}
            </span>

            <span
              className="jd-processing-timer"
              aria-label="Elapsed processing time"
            >
              Elapsed: {elapsedLabel}
            </span>

          </div>

          <div className="jd-processing-notice">

            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 11v5M12 7h.01" />
            </svg>

            <p>
              {mode === 'ai'
                ? 'AI-assisted analysis may take longer for detailed documents. Standard extraction is available as a fallback.'
                : 'Your extracted requirements will appear automatically when processing is complete.'}
            </p>

          </div>

        </section>
      )}

      <button
        type="button"
        className="jd-primary-button jd-extract-button"
        disabled={!file || busy}
        onClick={() => void extractRequirements()}
      >
        {extracting
          ? 'Extracting Requirements...'
          : 'Extract Job Requirements'}
      </button>

      {result && (
        <div className="jd-review-panel">

          <div
            className="form-alert success-alert"
            role="status"
          >
            Job requirements extracted successfully.
            Review all qualifications before ranking candidates.
          </div>

          {result.aiMetadata.aiFallback && (
            <div className="jd-review-warning">
              AI-assisted extraction was unavailable.
              Standard extraction was used instead.
            </div>
          )}

          <div className="jd-extracted-summary">
            <h4>
              {result.job.title || 'Job title requires review'}
            </h4>

            <p>
              {result.job.requiredSkills.length}
              {' '}required skills identified
            </p>
          </div>

          {result.job.requiredExperience === null && (
            <div className="jd-review-warning">
              Minimum experience could not be determined.
              Confirm the requirement manually.
            </div>
          )}

          {result.preferredSkills.length > 0 && (
            <div className="jd-review-group">
              <h4>Preferred Skills</h4>

              <div className="jd-skill-list">
                {result.preferredSkills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>

              <small>
                These skills are informational and are not
                automatically treated as mandatory requirements.
              </small>
            </div>
          )}

          {result.warnings.length > 0 && (
            <details className="jd-review-details" open>
              <summary>
                Review Notes ({result.warnings.length})
              </summary>

              <ul>
                {result.warnings.map((warning, index) => (
                  <li key={index}>{warning}</li>
                ))}
              </ul>
            </details>
          )}

          {result.discrepancies.length > 0 && (
            <details className="jd-review-details">
              <summary>
                Conflicting Interpretations
                {' '}({result.discrepancies.length})
              </summary>

              {result.discrepancies.map((item, index) => (
                <div
                  className="jd-discrepancy"
                  key={index}
                >
                  <strong>{item.field}</strong>

                  <p>
                    Extracted value:{' '}
                    {String(item.ruleBasedValue ?? 'Unknown')}
                  </p>

                  <p>
                    Alternative interpretation:{' '}
                    {String(item.aiSuggestedValue ?? 'Unknown')}
                  </p>
                </div>
              ))}
            </details>
          )}

          {(
            result.suggestions.preferredProjects.length > 0 ||
            result.suggestions.preferredCertifications.length > 0
          ) && (
            <details className="jd-review-details">
              <summary>Optional Suggestions</summary>

              <p>
                These suggestions have not been applied automatically.
              </p>

              {result.suggestions.preferredProjects.length > 0 && (
                <>
                  <strong>Projects</strong>

                  <ul>
                    {result.suggestions.preferredProjects.map(
                      (item, index) => (
                        <li key={index}>{item}</li>
                      )
                    )}
                  </ul>
                </>
              )}

              {result.suggestions.preferredCertifications.length > 0 && (
                <>
                  <strong>Certifications</strong>

                  <ul>
                    {result.suggestions.preferredCertifications.map(
                      (item, index) => (
                        <li key={index}>{item}</li>
                      )
                    )}
                  </ul>
                </>
              )}
            </details>
          )}

          <details className="jd-review-details">
            <summary>View Original Document Text</summary>

            <pre className="jd-original-text">
              {result.extractedText}
            </pre>
          </details>

        </div>
      )}

      <p className="jd-footer-note">
        Extracted requirements must be reviewed before use.
        Uploading a job description does not rank candidates.
      </p>

    </div>
  )
}

export default JobDescriptionUpload
