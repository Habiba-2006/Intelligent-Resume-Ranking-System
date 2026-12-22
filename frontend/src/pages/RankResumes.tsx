
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import ResultsDashboard, {
  type RankingResponse,
} from './ResultsDashboard'
import JobDescriptionUpload, {
  type JobExtractionResult,
} from './JobDescriptionUpload'

import FieldHelp from '../components/FieldHelp'
import './RankResumes.css'

type ProcessingMode = 'fast' | 'ai'

type RankingProgress = {
  requestId: string
  status: 'processing' | 'completed' | 'failed'
  stage: string
  totalResumes: number
  completedResumes: number
  currentResume: number
  progress: number
}

function getProgressMessage(
  progress: RankingProgress | null
): string {
  if (!progress) {
    return 'Preparing your documents...'
  }

  switch (progress.stage) {
    case 'preparing':
      return 'Preparing your documents...'

    case 'extracting':
      return `Reading resume ${progress.currentResume} of ${progress.totalResumes}...`

    case 'analyzing':
      return `Analyzing resume ${progress.currentResume} of ${progress.totalResumes}...`

    case 'ranking':
      return 'Generating candidate rankings...'

    case 'saving':
      return 'Saving results...'

    case 'completed':
      return 'Ranking completed successfully.'

    case 'failed':
      return 'Unable to complete analysis. Please try again.'

    default:
      return 'Processing your resumes...'
  }
}

type RankResumesProps = {
  aiReady: boolean | null
  aiModel: string | null
  aiError: string | null
}

type JobForm = {
  title: string
  requiredSkills: string
  requiredExperience: string
  requiredEducation: string
  preferredProjects: string
  preferredCertifications: string
  additionalRequirements: string
  topK: string
}

const API_URL = 'http://127.0.0.1:8000'

const MAX_FILES = 20
const MAX_FILE_SIZE = 10 * 1024 * 1024

const initialForm: JobForm = {
  title: '',
  requiredSkills: '',
  requiredExperience: '0',
  requiredEducation: '',
  preferredProjects: '',
  preferredCertifications: '',
  additionalRequirements: '',
  topK: '5',
}

function splitValues(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function getErrorMessage(detail: unknown): string {
  if (typeof detail === 'string') {
    return detail
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (
          typeof item === 'object' &&
          item !== null &&
          'msg' in item
        ) {
          return String(item.msg)
        }

        return JSON.stringify(item)
      })
      .join('; ')
  }

  return 'The server could not process the ranking request.'
}

function RankResumes({
  aiReady,
}: RankResumesProps) {

  const [form, setForm] = useState<JobForm>(initialForm)

  const [jobSource, setJobSource] =
    useState<'manual' | 'upload'>('manual')

  const [jobExtracting, setJobExtracting] =
    useState(false)

  const [jobReviewRequired, setJobReviewRequired] =
    useState(false)

  const [jobReviewed, setJobReviewed] =
    useState(false)

  const [jobDocumentReady, setJobDocumentReady] =
    useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // PHASE 19.5 - ELAPSED TIMER

  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const processingStartedAt = useRef(0)

  useEffect(() => {
    if (!loading) return

    const updateElapsed = () => {
      setElapsedSeconds(
        Math.floor(
          (performance.now() - processingStartedAt.current) / 1000
        )
      )
    }

    updateElapsed()

    const interval = window.setInterval(updateElapsed, 1000)

    return () => window.clearInterval(interval)
  }, [loading])

  const elapsedLabel =
    String(Math.floor(elapsedSeconds / 60)).padStart(2, '0') +
    ':' +
    String(elapsedSeconds % 60).padStart(2, '0')

  const [requestId, setRequestId] =
    useState<string | null>(null)

  const [progress, setProgress] =
    useState<RankingProgress | null>(null)

  const [progressUnavailable, setProgressUnavailable] =
    useState(false)
  const [result, setResult] =
    useState<RankingResponse | null>(null)

  const [processingMode, setProcessingMode] =
    useState<ProcessingMode>('fast')

  // Retrieve actual backend progress every second.
  useEffect(() => {
    if (!loading || !requestId) {
      return
    }

    let stopped = false
    let timer: number | undefined
    let controller: AbortController | undefined

    async function pollProgress() {
      if (stopped) {
        return
      }

      controller = new AbortController()

      const timeout = window.setTimeout(() => {
        controller?.abort()
      }, 5000)

      try {
        const response = await fetch(
          `${API_URL}/ranking-progress/${requestId}`,
          {
            cache: 'no-store',
            signal: controller.signal,
          }
        )

        if (stopped) {
          return
        }

        // The record may not exist until the upload
        // has reached the backend.
        if (response.status === 404) {
          return
        }

        if (!response.ok) {
          throw new Error('Progress unavailable')
        }

        const data: RankingProgress =
          await response.json()

        if (stopped) {
          return
        }

        if (
          data.requestId !== requestId ||
          !Number.isFinite(data.progress) ||
          !Number.isFinite(data.completedResumes) ||
          !Number.isFinite(data.totalResumes)
        ) {
          throw new Error('Invalid progress response')
        }

        setProgress(data)
        setProgressUnavailable(false)

        if (
          data.status === 'completed' ||
          data.status === 'failed'
        ) {
          stopped = true
        }

      } catch {
        if (!stopped) {
          setProgressUnavailable(true)
        }

      } finally {
        window.clearTimeout(timeout)

        if (!stopped) {
          timer = window.setTimeout(
            pollProgress,
            1000
          )
        }
      }
    }

    void pollProgress()

    return () => {
      stopped = true
      controller?.abort()

      if (timer !== undefined) {
        window.clearTimeout(timer)
      }
    }
  }, [loading, requestId])

  const progressPercent = Math.max(
    0,
    Math.min(100, progress?.progress ?? 0)
  )

  const completedResumes =
    progress?.completedResumes ?? 0

  const finalizing =
    progress?.stage === 'ranking' ||
    progress?.stage === 'saving' ||
    progress?.stage === 'completed'

  // AI availability is received from App.tsx.
  // No additional health API requests are required.

  const aiStatus =
    aiReady === true
      ? 'online'
      : aiReady === false
        ? 'offline'
        : 'unknown'

  const aiStatusLabel =
    aiReady === true
      ? 'AI service available'
      : aiReady === false
        ? 'AI service unavailable'
        : 'AI availability unconfirmed'

  function invalidateJobDocument() {

    setJobDocumentReady(false)
    setJobReviewRequired(false)
    setJobReviewed(false)

    setForm((previous) => ({
      ...previous,

      title: '',
      requiredSkills: '',
      requiredExperience: '',
      requiredEducation: '',
      preferredProjects: '',
      preferredCertifications: '',
      additionalRequirements: '',
    }))

    setResult(null)
    setError('')
  }

  function handleJobExtracted(
    extracted: JobExtractionResult
  ) {
    const job = extracted.job

    setForm((previous) => ({
      ...previous,

      title: job.title,

      requiredSkills:
        job.requiredSkills.join(', '),

      requiredExperience:
        job.requiredExperience === null
          ? ''
          : String(job.requiredExperience),

      requiredEducation:
        job.requiredEducation,

      preferredProjects:
        job.preferredProjects.join(', '),

      preferredCertifications:
        job.preferredCertifications.join(', '),

      additionalRequirements:
        job.additionalRequirements.join(', '),
    }))

    setJobDocumentReady(true)
    setJobReviewRequired(true)
    setJobReviewed(false)
    setResult(null)
    setError('')
  }

  function changeJobSource(
    nextSource: 'manual' | 'upload'
  ) {
    if (
      loading ||
      jobExtracting ||
      nextSource === jobSource
    ) {
      return
    }

    setJobSource(nextSource)
    setJobDocumentReady(false)
    setJobReviewRequired(false)
    setJobReviewed(false)
    setResult(null)
    setError('')
  }

  function handleJobBusyChange(busy: boolean) {
    setJobExtracting(busy)

    if (busy) {
      setJobDocumentReady(false)
      setJobReviewed(false)
      setResult(null)
      setError('')
    }
  }

  function updateField(field: keyof JobForm, value: string) {

    if (field !== 'topK') {
      setJobReviewed(false)
    }
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))

    setResult(null)
  }

  function changeProcessingMode(mode: ProcessingMode) {
    if (loading) {
      return
    }

    setProcessingMode(mode)
    setResult(null)
    setError('')
  }

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    setError('')
    setResult(null)

    const selectedFiles = Array.from(
      event.target.files ?? []
    )

    if (selectedFiles.length > MAX_FILES) {
      setFiles([])
      setError(
        `You can upload a maximum of ${MAX_FILES} resumes.`
      )
      event.target.value = ''
      return
    }

    for (const file of selectedFiles) {
      const extension =
        file.name.split('.').pop()?.toLowerCase()

      if (extension !== 'pdf' && extension !== 'docx') {
        setFiles([])
        setError(
          `Unsupported file: ${file.name}. Only PDF and DOCX are allowed.`
        )
        event.target.value = ''
        return
      }

      if (file.size > MAX_FILE_SIZE) {
        setFiles([])
        setError(
          `${file.name} exceeds the 10 MB file size limit.`
        )
        event.target.value = ''
        return
      }

      if (file.size === 0) {
        setFiles([])
        setError(`${file.name} is empty.`)
        event.target.value = ''
        return
      }
    }

    setFiles(selectedFiles)
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (loading || jobExtracting) {
      return
    }

    if (
      jobSource === 'upload' &&
      !jobDocumentReady
    ) {
      setError(
        'Please extract your job description first, or select Manual Entry.'
      )
      return
    }

    if (
      jobReviewRequired &&
      !jobReviewed
    ) {
      setError(
        'Please review and confirm the extracted job requirements.'
      )
      return
    }

    setError('')
    setResult(null)

    if (!form.title.trim()) {
      setError('Please enter a job title.')
      return
    }

    const skills = splitValues(form.requiredSkills)

    if (skills.length === 0) {
      setError('Please enter at least one required skill.')
      return
    }

    const experience = Number(form.requiredExperience)

    if (
      form.requiredExperience.trim() === '' ||
      !Number.isFinite(experience) ||
      experience < 0
    ) {
      setError(
        'Confirm minimum experience using a non-negative number. Enter 0 only if no experience is required.'
      )
      return
    }

    const topK = Number(form.topK)

    if (
      form.topK.trim() === '' ||
      !Number.isInteger(topK) ||
      topK < 1
    ) {
      setError(
        'Top candidates must be a positive whole number.'
      )
      return
    }

    if (files.length === 0) {
      setError(
        'Please upload at least one PDF or DOCX resume.'
      )
      return
    }

    const job = {
      title: form.title.trim(),
      requiredSkills: skills,
      requiredExperience: experience,
      requiredEducation: form.requiredEducation,
      preferredProjects: splitValues(
        form.preferredProjects
      ),
      preferredCertifications: splitValues(
        form.preferredCertifications
      ),
      additionalRequirements: splitValues(
        form.additionalRequirements
      ),
    }

    const requestData = new FormData()

    requestData.append('job', JSON.stringify(job))
    requestData.append('topK', String(topK))

    // Preserve the recruiter's requested mode.
    // The backend handles AI failures and fallback.

    requestData.append(
      'useAI',
      String(processingMode === 'ai')
    )

    for (const file of files) {
      requestData.append('files', file)
    }

    const newRequestId = crypto.randomUUID()

    requestData.append('requestId', newRequestId)

    setRequestId(newRequestId)
    setProgress(null)
    setProgressUnavailable(false)
    processingStartedAt.current = performance.now()
    setElapsedSeconds(0)
    setLoading(true)

    try {
      const response = await fetch(
        `${API_URL}/rank-uploaded-resumes`,
        {
          method: 'POST',
          body: requestData,
        }
      )

      const data: unknown = await response.json()

      if (!response.ok) {
        const detail =
          typeof data === 'object' &&
          data !== null &&
          'detail' in data
            ? data.detail
            : null

        throw new Error(getErrorMessage(detail))
      }

      setResult(data as RankingResponse)

    } catch (caughtError) {
      if (caughtError instanceof TypeError) {
        setError(
          'The connection was interrupted. Please check your connection and Ranking History before submitting again. Your results may already have been saved.'
        )
      } else if (caughtError instanceof SyntaxError) {
        setError(
          'An unexpected response was received. Please check Ranking History before submitting again.'
        )
      } else {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : 'An unexpected error occurred. Please try again.'
        )
      }

    } finally {
      setLoading(false)
      setRequestId(null)
      setProgress(null)
      setProgressUnavailable(false)
    }
  }

  return (
    <div className="rank-page">

      <div className="page-intro">

        <h2>Create a New Ranking</h2>

        <p>
          Define job requirements, upload candidate resumes,
          and discover the candidates who best match your hiring requirements.
        </p>

      </div>

      <form
        className="ranking-form"
        onSubmit={handleSubmit}
      >

        {/* JOB REQUIREMENTS */}

        <section className="form-section">

          <div className="section-heading">

            <span className="section-number">01</span>

            <div>

              <h3>Job Requirements</h3>

              <p>
                Enter the qualifications you're looking for.
              </p>

            </div>

          </div>

          <div
            className="jd-source-grid"
            role="group"
            aria-label="Job requirement source"
          >

            <button
              type="button"
              className={`jd-source-card ${
                jobSource === 'manual'
                  ? 'jd-source-selected'
                  : ''
              }`}
              aria-pressed={jobSource === 'manual'}
              disabled={loading || jobExtracting}
              onClick={() => changeJobSource('manual')}
            >
              <strong>Manual Entry</strong>

              <small>
                Enter job requirements yourself.
              </small>
            </button>

            <button
              type="button"
              className={`jd-source-card ${
                jobSource === 'upload'
                  ? 'jd-source-selected'
                  : ''
              }`}
              aria-pressed={jobSource === 'upload'}
              disabled={loading || jobExtracting}
              onClick={() => changeJobSource('upload')}
            >
              <strong>Upload Job Description</strong>

              <small>
                Automatically extract requirements
                from a PDF or DOCX document.
              </small>
            </button>

          </div>

          {jobSource === 'upload' && (
            <>

              <JobDescriptionUpload
                disabled={loading || jobExtracting}
                aiReady={aiReady}
                onExtracted={handleJobExtracted}
                onBusyChange={handleJobBusyChange}
                onDocumentInvalidated={invalidateJobDocument}
              />

              <h4 className="jd-form-heading">
                Review and Edit Job Requirements
              </h4>

            </>
          )}

          <div className="form-grid">

            <div className="form-field full-width">

              <label htmlFor="job-title">
                Job Title *
              </label>

              <input
                id="job-title"
                type="text"
                placeholder="e.g. Python Backend Developer"
                value={form.title}
                onChange={(event) =>
                  updateField('title', event.target.value)
                }
                disabled={loading || jobExtracting}
                required
              />

            </div>

            <div className="form-field full-width">

              <div className="rr-field-label-row">
                <label htmlFor="required-skills">
                Required Skills *
              </label>
                <FieldHelp
                  label="Required Skills"
                  description="Enter the skills needed for this role. Candidates receive credit for the proportion of required skills they match. Missing skills reduce the skill score but do not automatically disqualify a candidate."
                />
              </div>

              <textarea
                id="required-skills"
                rows={3}
                placeholder="Python, FastAPI, SQL, Git"
                value={form.requiredSkills}
                onChange={(event) =>
                  updateField(
                    'requiredSkills',
                    event.target.value
                  )
                }
                disabled={loading || jobExtracting}
                required
              />

              <small>
                Separate skills with commas.
              </small>

            </div>

            <div className="form-field">

              <div className="rr-field-label-row">
                <label htmlFor="experience">
                Minimum Experience (Years)
              </label>
                <FieldHelp
                  label="Minimum Experience"
                  description="Enter the minimum years of experience required. Candidates with less experience may receive partial credit. Enter 0 if experience is not required. Unverified experience should be reviewed before making hiring decisions."
                />
              </div>

              <input
                id="experience"
                type="number"
                min="0"
                step="any"
                value={form.requiredExperience}
                onChange={(event) =>
                  updateField(
                    'requiredExperience',
                    event.target.value
                  )
                }
                disabled={loading || jobExtracting}
              />

            </div>

            <div className="form-field">

              <div className="rr-field-label-row">
                <label htmlFor="education">
                Required Education
              </label>
                <FieldHelp
                  label="Required Education"
                  description="Select the minimum educational qualification. The system considers the qualification hierarchy, including Diploma, Bachelor, Master and PhD. Select No specific requirement to exclude education from scoring."
                />
              </div>

              <select
                id="education"
                value={form.requiredEducation}
                onChange={(event) =>
                  updateField(
                    'requiredEducation',
                    event.target.value
                  )
                }
                disabled={loading || jobExtracting}
              >

                <option value="">
                  No specific requirement
                </option>

                <option value="Diploma">
                  Diploma
                </option>

                <option value="Bachelor">
                  Bachelor's Degree
                </option>

                <option value="Master">
                  Master's Degree
                </option>

                <option value="PhD">
                  PhD
                </option>

              </select>

            </div>

            <div className="form-field full-width">

              <div className="rr-field-label-row">
                <label htmlFor="projects">
                Preferred Projects
              </label>
                <FieldHelp
                  label="Preferred Projects"
                  description="Enter preferred project titles separated by commas. Matching projects contribute to the candidate score. Leave this field empty if projects are not part of the evaluation."
                />
              </div>

              <textarea
                id="projects"
                rows={2}
                placeholder="Task Management System, E-commerce API"
                value={form.preferredProjects}
                onChange={(event) =>
                  updateField(
                    'preferredProjects',
                    event.target.value
                  )
                }
                disabled={loading || jobExtracting}
              />

              <small>
                Separate project titles with commas.
              </small>

            </div>

            <div className="form-field full-width">

              <div className="rr-field-label-row">
                <label htmlFor="certifications">
                Preferred Certifications
              </label>
                <FieldHelp
                  label="Preferred Certifications"
                  description="Enter relevant certification names separated by commas. Matching certifications contribute to the score. Verify the authenticity of certifications before making hiring decisions."
                />
              </div>

              <textarea
                id="certifications"
                rows={2}
                placeholder="Python Certification, AWS Certification"
                value={form.preferredCertifications}
                onChange={(event) =>
                  updateField(
                    'preferredCertifications',
                    event.target.value
                  )
                }
                disabled={loading || jobExtracting}
              />

              <small>
                Separate certifications with commas.
              </small>

            </div>

            <div className="form-field full-width">

              <div className="rr-field-label-row">
                <label htmlFor="additional">
                Additional Requirements
              </label>
                <FieldHelp
                  label="Additional Requirements"
                  description="Enter supplementary qualifications separated by commas. Matching qualifications contribute to the score. Leave this field empty if no additional requirements apply."
                />
              </div>

              <textarea
                id="additional"
                rows={2}
                placeholder="Docker, Linux, Agile"
                value={form.additionalRequirements}
                onChange={(event) =>
                  updateField(
                    'additionalRequirements',
                    event.target.value
                  )
                }
                disabled={loading || jobExtracting}
              />

              <small>
                Separate requirements with commas.
              </small>

            </div>

          </div>

          {jobReviewRequired && (
            <div className="jd-confirmation">

              <label>

                <input
                  type="checkbox"
                  checked={jobReviewed}
                  disabled={
                    loading ||
                    jobExtracting ||
                    !jobDocumentReady ||
                    form.requiredExperience.trim() === ''
                  }
                  onChange={(event) => {
                    setJobReviewed(event.target.checked)
                    setError('')
                  }}
                />

                <span>
                  I have reviewed the extracted job
                  requirements and confirmed that they
                  reflect the actual hiring criteria.
                </span>

              </label>

              {form.requiredExperience.trim() === '' && (
                <small>
                  Confirm minimum experience above.
                  Enter 0 only if no experience is required.
                </small>
              )}

            </div>
          )}

        </section>

        {/* RESUME UPLOAD */}

        <section className="form-section">

          <div className="section-heading">

            <span className="section-number">02</span>

            <div>

              <h3>Upload Candidate Resumes</h3>

              <p>
                Select PDF or DOCX files for analysis.
              </p>

            </div>

          </div>

          <div className="upload-area">

            <div className="upload-symbol">
              {'\u2191'}
            </div>

            <h4 id="resume-upload-label">Choose resume files</h4>

            <p id="resume-upload-description">
              PDF or DOCX {'\u00B7'} Maximum 10 MB each
              {' \u00B7 '} Up to 20 resumes
            </p>

            <input
              type="file"
              id="resume-files"
              aria-labelledby="resume-upload-label"
              aria-describedby="resume-upload-description"
              accept=".pdf,.docx"
              multiple
              disabled={loading || jobExtracting}
              onChange={handleFiles}
            />

          </div>

          {files.length > 0 && (

            <div className="selected-files">

              <h4>
                Selected Resumes ({files.length})
              </h4>

              <ul>

                {files.map((file, index) => (

                  <li key={`${file.name}-${index}`}>

                    <span>{file.name}</span>

                    <span>
                      {(file.size / 1024).toFixed(1)} KB
                    </span>

                  </li>

                ))}

              </ul>

            </div>

          )}

        </section>

        {/* PROCESSING MODE SELECTION */}

        <section className="form-section">

          <div className="section-heading">

            <span className="section-number">03</span>

            <div>

              <h3>Resume Processing Mode</h3>

              <p>
                Choose how candidate information should be extracted.
              </p>

            </div>

          </div>

          <div
            className="processing-mode-grid"
            role="group"
            aria-label="Resume processing mode"
          >

            {/* FAST MODE */}

            <label
              className={`processing-mode-card ${
                processingMode === 'fast'
                  ? 'mode-selected'
                  : ''
              }`}
            >

              <div className="mode-card-header">

                <span className="mode-icon">
                  FAST
                </span>

                <input
                  type="radio"
                  name="processing-mode"
                  value="fast"
                  checked={processingMode === 'fast'}
                  onChange={() =>
                    changeProcessingMode('fast')
                  }
                  disabled={loading || jobExtracting}
                />

              </div>

              <div className="mode-title-row">

                <h4>Fast Mode</h4>

                <span className="mode-badge">
                  Default
                </span>

              </div>

              <p className="mode-description">
                Efficient rule-based resume extraction
                with deterministic C++ ranking.
              </p>

              <div className="mode-availability availability-independent">

                <div className="availability-status">

                  <span
                    className="availability-dot"
                    aria-hidden="true"
                  />

                  <span>
                    No AI service required
                  </span>

                </div>

                <small className="availability-model">
                  Rule-based extraction
                </small>

              </div>

              <ul className="mode-feature-list">

                <li>Faster resume processing</li>
                <li>Lower resource consumption</li>
                <li>No AI service required</li>
                <li>Automatic skill normalization</li>

              </ul>

            </label>

            {/* AI-ASSISTED MODE */}

            <label
              className={`processing-mode-card ${
                processingMode === 'ai'
                  ? 'mode-selected'
                  : ''
              }`}
            >

              <div className="mode-card-header">

                <span className="mode-icon mode-icon-ai">
                  AI
                </span>

                <input
                  type="radio"
                  name="processing-mode"
                  value="ai"
                  checked={processingMode === 'ai'}
                  onChange={() =>
                    changeProcessingMode('ai')
                  }
                  disabled={loading || jobExtracting}
                />

              </div>

              <div className="mode-title-row">

                <h4>AI-Assisted Mode</h4>

                <span className="mode-badge mode-badge-ai">
                  Enhanced
                </span>

              </div>

              <p className="mode-description">
                Hybrid local AI and rule-based extraction
                with deterministic C++ ranking.
              </p>

              {/* LIVE AI AVAILABILITY */}

              <div
                className={`mode-availability availability-${aiStatus}`}
                role="status"
                aria-live="polite"
              >

                <div className="availability-status">

                  <span
                    className="availability-dot"
                    aria-hidden="true"
                  />

                  <span>
                    {aiStatusLabel}
                  </span>

                </div>



              </div>

              <ul className="mode-feature-list">

                <li>Additional skill discovery</li>
                <li>Evidence checks for AI-added skills</li>
                <li>Local AI processing</li>
                <li>Automatic rule-based fallback</li>

              </ul>

            </label>

          </div>

          {/* MODE INFORMATION */}

          <div
            className={`processing-mode-note ${
              processingMode === 'ai'
                ? 'processing-note-ai'
                : 'processing-note-fast'
            }`}
            aria-live="polite"
          >

            {processingMode === 'fast' ? (

              <>

                <strong>Fast Mode selected</strong>

                <p>
                  Resumes will be analyzed using standard
                  extraction without AI assistance.
                </p>

              </>

            ) : (

              <>

                <strong>
                  AI-Assisted Mode selected
                </strong>

                <p>
                  The local AI model will assist with skill extraction
                  when available. Additional AI-discovered skills must
                  pass source evidence checks before being included.
                </p>

                <p>
                  AI processing may take considerably longer.
                  If AI becomes unavailable, the system will
                  automatically use rule-based extraction.
                </p>

                {/* AI ONLINE INFORMATION */}

                {aiReady === true && (

                  <div className="ai-service-message ai-message-online">

                    <strong>
                      Local AI is ready
                    </strong>

                    <p>
                      AI-assisted analysis is available and will
                      be attempted when processing your resumes.
                    </p>

                    <small>
                      Standard extraction remains available
                      if AI-assisted analysis cannot be completed.
                    </small>

                  </div>

                )}

                {/* AI OFFLINE WARNING */}

                {aiReady === false && (

                  <div className="ai-service-message ai-message-offline">

                    <strong>
                      AI service currently unavailable
                    </strong>

                    <p>
                      You can still analyze and rank candidates.
                      If AI remains unavailable, standard
                      extraction will be used automatically.
                    </p>



                    <small>
                      You can continue with this mode or
                      select Fast Mode to avoid AI-related delays.
                    </small>

                  </div>

                )}

                {/* AI UNKNOWN STATUS */}

                {aiReady === null && (

                  <div className="ai-service-message ai-message-unknown">

                    <strong>
                      AI availability unconfirmed
                    </strong>

                    <p>
                      AI availability could not be confirmed.
                      Standard extraction will be used if
                      AI-assisted analysis cannot be completed.
                    </p>

                  </div>

                )}

                {/* ESTIMATED PROCESSING TIME */}

                {files.length > 0 && aiReady !== false && (

                  <p className="ai-time-estimate">

                    <strong>
                      Estimated AI processing time:{' '}
                    </strong>

                    {Math.ceil((files.length * 25) / 60)}
                    {' - '}
                    {Math.ceil((files.length * 80) / 60)}
                    {' minutes'}

                    <small>
                      Approximate estimate based on earlier local
                      tests. Actual processing time may vary.
                    </small>

                  </p>

                )}

              </>

            )}

          </div>

          <p className="processing-engine-note">

            Both modes evaluate candidates using the same scoring and ranking criteria.
            AI does not independently assign candidate scores.

          </p>

        </section>

        {/* RANKING PREFERENCES */}

        <section className="form-section">

          <div className="section-heading">

            <span className="section-number">04</span>

            <div>

              <h3>Ranking Preferences</h3>

              <p>
                Choose how many top candidates to display.
              </p>

            </div>

          </div>

          <div className="form-field">

            <div className="rr-field-label-row">
                <label htmlFor="top-k">
              Top Candidates
            </label>
                <FieldHelp
                  label="Top Candidates"
                  description="Choose the maximum number of candidates to shortlist. All evaluated candidates remain available in the full ranking. Candidates with tied scores may fall outside the shortlist."
                />
              </div>

            <input
              id="top-k"
              type="number"
              min="1"
              step="1"
              value={form.topK}
              onChange={(event) =>
                updateField('topK', event.target.value)
              }
              disabled={loading || jobExtracting}
            />

          </div>

        </section>

        {/* ERROR MESSAGE */}

        {error && (

          <div
            className="form-alert error-alert"
            role="alert"
          >
            {error}
          </div>

        )}

        {/* PROCESSING STATUS */}

        {loading && (
          <div
            className="ranking-processing-status"
            aria-busy="true"
          >
            <span
              className="ranking-processing-spinner"
              aria-hidden="true"
            />

            <div className="ranking-progress-content">

              <div className="ranking-progress-header">

                <div>
                  <strong>
                    {finalizing
                      ? 'Finalizing your results'
                      : 'Analyzing candidate resumes'}
                  </strong>

                  <p>
                    {completedResumes} of {files.length}
                    {' '}resumes processed
                  </p>
                </div>

                <span className="ranking-progress-percent">
                  {progress ? `${progressPercent}%` : 'Preparing...'}
                </span>

              </div>

              <div
                className="ranking-progress-track"
                role="progressbar"
                aria-label="Resume analysis progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress ? progressPercent : undefined}
              >
                <div
                  className="ranking-progress-fill"
                  style={{
                    width: `${progressPercent}%`,
                  }}
                />
              </div>

              <p
                className="ranking-progress-message"
                role="status"
                aria-live="polite"
              >
                {progressUnavailable
                  ? 'Waiting for the latest progress update...'
                  : getProgressMessage(progress)}
              </p>

              <div className="ranking-elapsed-row">
                <span>
                  {processingMode === 'ai'
                    ? 'AI-Assisted Mode'
                    : 'Fast Mode'}
                </span>

                <span aria-label="Elapsed processing time">
                  Elapsed: {elapsedLabel}
                </span>
              </div>

              <p className="ranking-progress-hint">
                {processingMode === 'ai'
                  ? 'AI-assisted analysis may take longer for detailed resumes. Please keep this page open.'
                  : 'Please keep this page open while processing completes.'}
              </p>

            </div>
          </div>
        )}

        {/* SUBMIT BUTTON */}

        <div className="form-actions">

          <button
            type="submit"
            className="submit-ranking"
            disabled={
              loading ||
              jobExtracting ||
              (
                jobSource === 'upload' &&
                !jobDocumentReady
              ) ||
              (
                jobReviewRequired &&
                !jobReviewed
              )
            }
          >

            {loading
              ? processingMode === 'ai'
                ? 'Analyzing Resumes with AI...'
                : 'Analyzing Resumes...'
              : processingMode === 'ai'
                ? 'Analyze & Rank with AI'
                : 'Analyze & Rank Resumes'}

          </button>

        </div>

      </form>

      {result && <ResultsDashboard result={result} />}

    </div>
  )
}

export default RankResumes
