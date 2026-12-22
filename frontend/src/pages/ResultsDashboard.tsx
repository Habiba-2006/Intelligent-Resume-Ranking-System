
import { useState } from 'react'
import './ResultsDashboard.css'
import CandidateAvatar from '../components/CandidateAvatar'
import ReportExport from '../components/ReportExport'
import ShortlistEmail from '../components/ShortlistEmail'

type ScoreBreakdown = {
  skills: number
  experience: number
  projects: number
  education: number
  certifications: number
  additionalRequirements: number
}

type ResumeMetadata = {
  filename: string
  hasPhoto?: boolean
  photoUrl?: string | null
  experienceUnknown: boolean
  originalExperience: number | null
  requiresExperienceVerification: boolean
  warnings: string[]
}

type SkillAnalysis = {
  matchedSkills: string[]
  missingSkills: string[]
  matchedCount: number
  requiredCount: number
}

type AIProcessingMode =
  | 'rule_based'
  | 'hybrid'
  | 'mixed'
  | 'fallback'

export type AISummary = {
  aiRequested: boolean
  processingMode: AIProcessingMode
  totalResumes: number
  aiProcessedResumes: number
  ruleBasedResumes: number
  fallbackResumes: number
  additionalSkillsDiscovered: number
  rejectedAISkills: number
  totalAIDurationSeconds: number
  models: string[]
  skillNormalizationApplied: boolean
}

export type RankedCandidate = {
  id: number
  name: string
  hasPhoto?: boolean
  photoUrl?: string | null
  rank: number
  score: number
  breakdown: ScoreBreakdown
  resumeMetadata: ResumeMetadata
  skillAnalysis?: SkillAnalysis
}

export type RankingResponse = {
  sessionId?: number | null
  message: string
  jobTitle: string
  uploadedResumes: number
  rankingProvisional: boolean
  aiSummary?: AISummary
  ranking: {
    totalCandidates: number
    rankingConsistent: boolean
    fullRanking: RankedCandidate[]
    topCandidates: RankedCandidate[]
  }
}

type Props = {
  result: RankingResponse
}

const categories: {
  key: keyof ScoreBreakdown
  label: string
}[] = [
  { key: 'skills', label: 'Skills' },
  { key: 'experience', label: 'Experience' },
  { key: 'projects', label: 'Projects' },
  { key: 'education', label: 'Education' },
  { key: 'certifications', label: 'Certifications' },
  {
    key: 'additionalRequirements',
    label: 'Additional Requirements',
  },
]


function clampScore(score: number): number {
  return Math.max(0, Math.min(100, score))
}

function hasUnknownExperience(
  candidate: RankedCandidate
): boolean {

  const metadata = candidate.resumeMetadata

  return Boolean(
    metadata &&
    (
      metadata.experienceUnknown ||
      metadata.originalExperience === null
    )
  )
}


function getReviewLabel(
  candidate: RankedCandidate
): string {

  const metadata = candidate.resumeMetadata

  if (!metadata) {
    return 'Verification details unavailable'
  }

  if (hasUnknownExperience(candidate)) {
    return 'Experience verification required'
  }

  if (metadata.requiresExperienceVerification) {
    return 'Experience requires review'
  }

  return 'Qualifications need review'
}


function needsReview(candidate: RankedCandidate): boolean {
  const metadata = candidate.resumeMetadata

  return Boolean(
    !metadata ||
    metadata.experienceUnknown ||
    metadata.requiresExperienceVerification ||
    metadata.originalExperience == null ||
    (metadata.warnings?.length ?? 0) > 0
  )
}

function SkillAnalysisDetails({
  analysis,
}: {
  analysis?: SkillAnalysis
}) {
  if (!analysis || analysis.requiredCount === 0) {
    return null
  }

  return (
    <div className="skill-analysis">
      <div className="skill-analysis-heading">
        <h4>Required Skills</h4>

        <span className="skill-match-count">
          {analysis.matchedCount} / {analysis.requiredCount} matched
        </span>
      </div>

      <div className="skill-analysis-group">
        <h5>Matched Skills</h5>

        <div className="skill-badges">
          {analysis.matchedSkills.length > 0 ? (
            analysis.matchedSkills.map((skill) => (
              <span
                className="skill-badge skill-badge-matched"
                key={skill}
              >
                {skill}
              </span>
            ))
          ) : (
            <p className="skill-analysis-empty">
              No required skills matched.
            </p>
          )}
        </div>
      </div>

      <div className="skill-analysis-group">
        <h5>Missing Skills</h5>

        <div className="skill-badges">
          {analysis.missingSkills.length > 0 ? (
            analysis.missingSkills.map((skill) => (
              <span
                className="skill-badge skill-badge-missing"
                key={skill}
              >
                {skill}
              </span>
            ))
          ) : (
            <p className="skill-analysis-empty">
              All required skills matched.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function ResultsDashboard({ result }: Props) {
  const [expandedId, setExpandedId] =
    useState<number | null>(null)

  const candidates = result.ranking.fullRanking
  const topCandidates = result.ranking.topCandidates

  // Detect tied ranks using the actual ranking positions.

  const rankCounts = new Map<number, number>()

  for (const candidate of candidates) {
    rankCounts.set(
      candidate.rank,
      (rankCounts.get(candidate.rank) ?? 0) + 1
    )
  }

  const tiedRanks = Array.from(rankCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([rank]) => rank)
    .sort((a, b) => a - b)

  const shortlistedIds = new Set(
    topCandidates.map((candidate) => candidate.id)
  )

  const shortlistRankCounts = new Map<number, number>()

  for (const candidate of candidates) {
    if (shortlistedIds.has(candidate.id)) {
      shortlistRankCounts.set(
        candidate.rank,
        (shortlistRankCounts.get(candidate.rank) ?? 0) + 1
      )
    }
  }

  const splitTieRanks = tiedRanks.filter((rank) => {
    const shortlisted = shortlistRankCounts.get(rank) ?? 0
    const total = rankCounts.get(rank) ?? 0

    return shortlisted > 0 && shortlisted < total
  })

  const highestScore =
    candidates.length > 0
      ? Math.max(
          ...candidates.map((candidate) => candidate.score)
        )
      : 0

  const averageScore =
    candidates.length > 0
      ? candidates.reduce(
          (sum, candidate) => sum + candidate.score,
          0
        ) / candidates.length
      : 0

  const warningsCount = candidates.filter(needsReview).length

  const unknownExperienceCandidates =
    candidates.filter(hasUnknownExperience)

  return (
    <section className="results-dashboard">

      {/* RESULTS HEADER */}

      <div className="results-heading">
        <div>
          <span className="results-eyebrow">
            RANKING RESULTS
          </span>

          <h2>{result.jobTitle}</h2>

          <p>
            {candidates.length}{' '}
            {candidates.length === 1
              ? 'candidate evaluated'
              : 'candidates evaluated'}
          </p>
        </div>

        <div className="results-header-actions">
        <span
          className="results-complete"
          style={
            result.rankingProvisional ||
            !result.ranking.rankingConsistent
              ? {
                  background: '#fff7ed',
                  color: '#9a3412',
                }
              : undefined
          }
        >
          {!result.ranking.rankingConsistent
            ? 'Review Required'
            : result.rankingProvisional
              ? 'Provisional Results'
              : 'Ranking Complete'}
        </span>

        <ReportExport
          key={result.sessionId ?? 'unsaved'}
          sessionId={result.sessionId}
        />
        </div>
      </div>

      {/* ESSENTIAL STATISTICS */}

      <div className="results-stats">

        <div className="result-stat">
          <span>Candidates</span>
          <strong>{candidates.length}</strong>
          <small>Evaluated applicants</small>
        </div>

        <div className="result-stat">
          <span>Highest Match</span>
          <strong>{highestScore.toFixed(1)}%</strong>
          <small>Best candidate score</small>
        </div>

        <div className="result-stat">
          <span>Average Match</span>
          <strong>{averageScore.toFixed(1)}%</strong>
          <small>Across all candidates</small>
        </div>

        <div className="result-stat">
          <span>Needs Review</span>
          <strong>{warningsCount}</strong>
          <small>Qualifications to verify</small>
        </div>

      </div>

      {/* IMPORTANT WARNINGS */}

      {!result.ranking.rankingConsistent && (
        <div className="results-warning" role="alert">
          Ranking verification failed. Do not use these
          results for recruitment decisions.
        </div>
      )}

      {result.rankingProvisional && (
        <div className="results-warning" role="alert">

          <strong>
            Provisional Ranking
          </strong>

          {unknownExperienceCandidates.length > 0 ? (
            <>

              <p>
                {unknownExperienceCandidates.length}{' '}
                {unknownExperienceCandidates.length === 1
                  ? 'candidate has'
                  : 'candidates have'}{' '}
                incomplete experience information.
              </p>

              <ul
                style={{
                  margin: '12px 0',
                  paddingLeft: '22px',
                }}
              >
                {unknownExperienceCandidates.map(
                  (candidate) => (
                    <li
                      key={candidate.id}
                      style={{ marginBottom: '8px' }}
                    >

                      <strong>{candidate.name}</strong>

                      {candidate.resumeMetadata?.filename && (
                        <small
                          style={{
                            display: 'block',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {candidate.resumeMetadata.filename}
                        </small>
                      )}

                    </li>
                  )
                )}
              </ul>

              <p>
                Missing experience may affect candidate
                scores and ranking positions. Verify the
                affected candidates before making a
                hiring decision.
              </p>

            </>
          ) : (
            <p>
              This ranking contains incomplete experience
              information, but individual verification
              details are unavailable. Review the original
              resumes before making a hiring decision.
            </p>
          )}

        </div>
      )}

      {/* PHASE 19.5 - AI FALLBACK NOTIFICATION */}

      {result.aiSummary && result.aiSummary.fallbackResumes > 0 && (
        <div
          className="results-warning results-fallback-notice"
          role="status"
        >
          <strong>
            {result.aiSummary.aiProcessedResumes > 0
              ? 'Partial AI Processing'
              : 'Standard Extraction Used'}
          </strong>

          <p>
            {result.aiSummary.aiProcessedResumes > 0
              ? `${result.aiSummary.aiProcessedResumes} of ${result.aiSummary.totalResumes} resumes were analyzed with AI assistance. ${result.aiSummary.fallbackResumes} used standard extraction instead.`
              : `AI-assisted analysis could not be completed. All ${result.aiSummary.totalResumes} resumes were processed using standard extraction.`}
          </p>

          <p>
            {result.ranking.rankingConsistent
              ? 'Ranking completed successfully using the extracted information.'
              : 'Ranking results require additional review.'}
          </p>

          <small>
            Review extracted qualifications for potentially
            missing information before shortlisting candidates.
          </small>
        </div>
      )}

      {result.ranking.rankingConsistent && tiedRanks.length > 0 && (
        <section
          className="results-tie-notice"
          aria-label="Understanding tied rankings"
        >
          <div
            className="results-tie-icon"
            aria-hidden="true"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 11v5M12 7h.01" />
            </svg>
          </div>

          <div className="results-tie-content">

            <h4>Understanding Tied Rankings</h4>

            <p>
              Candidates with equal or effectively equal
              evaluation scores share the same rank.
              The next distinct score receives the next
              consecutive rank.
            </p>

            <div className="results-tie-ranks">
              {tiedRanks.map((rank) => (
                <span
                  className="results-tie-rank"
                  key={rank}
                >
                  Rank #{rank}:
                  {' '}
                  {rankCounts.get(rank)} candidates
                </span>
              ))}
            </div>

            {splitTieRanks.length > 0 && (
              <div className="results-tie-shortlist">

                <strong>Shortlist Limit</strong>

                <p>
                  The requested shortlist size does not
                  automatically expand to include every
                  tied candidate.
                </p>

                {splitTieRanks.map((rank) => (
                  <p key={rank}>
                    {shortlistRankCounts.get(rank)} of
                    {' '}
                    {rankCounts.get(rank)} candidates
                    sharing Rank #{rank} were shortlisted.
                  </p>
                ))}

                <p>
                  Candidates are ordered by their underlying
                  scores, with candidate ID used to resolve
                  exactly equal scores. Review all candidates
                  sharing the cutoff rank before making
                  recruitment decisions.
                </p>

              </div>
            )}

            <small>
              Sharing a rank does not necessarily mean
              candidates have identical qualifications.
            </small>

          </div>
        </section>
      )}

      {/* TOP CANDIDATES */}

      <div className="results-panel">

        <div className="results-panel-heading">
          <h3>Top Candidates</h3>
          <p>Best matches for this position.</p>
        </div>

        {topCandidates.length === 0 ? (
          <p>No candidates available.</p>
        ) : (
          <div className="top-candidate-grid">

            {topCandidates.map((candidate) => (
              <div
                className="top-candidate-card"
                key={candidate.id}
              >
                <span className="candidate-rank">
                  Rank #{candidate.rank}
                </span>

                <CandidateAvatar
                  name={candidate.name}
                  hasPhoto={
                    candidate.hasPhoto ??
                    candidate.resumeMetadata?.hasPhoto
                  }
                  photoUrl={
                    candidate.photoUrl ??
                    candidate.resumeMetadata?.photoUrl
                  }
                  className="candidate-avatar"
                  size="large"
                />

                <h4>{candidate.name}</h4>

                <p className="candidate-filename">
                  {candidate.resumeMetadata?.filename}
                </p>

                <div className="candidate-score">
                  {candidate.score.toFixed(1)}%
                </div>

                <div className="score-progress">
                  <div
                    className="score-progress-fill"
                    style={{
                      width: `${clampScore(candidate.score)}%`,
                    }}
                  />
                </div>

                <small>Overall job match</small>

                {candidate.skillAnalysis &&
                  candidate.skillAnalysis.requiredCount > 0 && (
                    <div className="top-skill-summary">
                      <span>Skills Matched</span>

                      <strong>
                        {candidate.skillAnalysis.matchedCount}
                        {' / '}
                        {candidate.skillAnalysis.requiredCount}
                      </strong>
                    </div>
                  )}

                {needsReview(candidate) && (
                  <small style={{ color: '#a16207' }}>
                    {getReviewLabel(candidate)}
                  </small>
                )}

              </div>
            ))}

          </div>
        )}

      </div>

      {/* EMAIL TOP CANDIDATES (manual send) */}

      <ShortlistEmail sessionId={result.sessionId} />

      {/* COMPLETE RANKING */}

      <div className="results-panel">

        <div className="results-panel-heading">
          <h3>Complete Candidate Ranking</h3>
          <p>Select a candidate to view their qualifications.</p>
        </div>

        <div className="ranking-list">

          {candidates.length === 0 && (
            <p>No candidates available.</p>
          )}

          {candidates.map((candidate) => {
            const isExpanded =
              expandedId === candidate.id

            const metadata = candidate.resumeMetadata

            const evaluatedCategories = categories.filter(
              (category) =>
                Number.isFinite(
                  candidate.breakdown[category.key]
                ) &&
                candidate.breakdown[category.key] >= 0
            )

            return (
              <div
                className="ranking-item"
                key={candidate.id}
              >

                <button
                  type="button"
                  className="ranking-item-header"
                  aria-expanded={isExpanded}
                  onClick={() =>
                    setExpandedId(
                      isExpanded ? null : candidate.id
                    )
                  }
                >

                  <span className="ranking-position">
                    #{candidate.rank}
                  </span>

                  <span className="ranking-person">
                    <span className="ranking-person-identity">
                      <CandidateAvatar
                        name={candidate.name}
                        hasPhoto={
                          candidate.hasPhoto ??
                          metadata?.hasPhoto
                        }
                        photoUrl={
                          candidate.photoUrl ??
                          metadata?.photoUrl
                        }
                        size="small"
                      />

                      <strong>{candidate.name}</strong>
                    </span>

                    <small>{metadata?.filename}</small>

                    {needsReview(candidate) && (
                      <small style={{ color: '#a16207' }}>
                        {getReviewLabel(candidate)}
                      </small>
                    )}
                  </span>

                  <span className="ranking-score">
                    {candidate.score.toFixed(1)}%
                  </span>

                  <span
                    className="ranking-toggle"
                    aria-hidden="true"
                  >
                    {isExpanded ? '\u2212' : '+'}
                  </span>

                </button>

                {isExpanded && (
                  <div className="candidate-details">

                    {/* QUALIFICATION BREAKDOWN */}

                    <h4>Qualification Breakdown</h4>

                    <div className="breakdown-grid">

                      {evaluatedCategories.map((category) => {
                        const score =
                          candidate.breakdown[category.key]

                        return (
                          <div
                            className="breakdown-item"
                            key={category.key}
                          >

                            <div className="breakdown-label">
                              <span>{category.label}</span>
                              <strong>
                                {score.toFixed(1)}%
                              </strong>
                            </div>

                            <div className="breakdown-track">
                              <div
                                className="breakdown-fill"
                                style={{
                                  width: `${clampScore(score)}%`,
                                }}
                              />
                            </div>

                          </div>
                        )
                      })}

                    </div>

                    {/* MATCHED AND MISSING SKILLS */}

                    <SkillAnalysisDetails
                      analysis={candidate.skillAnalysis}
                    />

                    {/* EXPERIENCE AND IMPORTANT WARNINGS */}

                    <div className="candidate-verification">

                      <h4>Experience</h4>

                      <p>
                        {metadata?.experienceUnknown ||
                        metadata?.originalExperience == null
                          ? 'Not specified. Manual review required.'
                          : `${metadata.originalExperience} years (extracted from resume)`}
                      </p>

                      {hasUnknownExperience(candidate) && (
                        <div
                          className="results-warning"
                          style={{ margin: '12px 0' }}
                        >

                          <strong>
                            Experience verification required
                          </strong>

                          <p>
                            The candidate's experience could
                            not be determined from the resume.
                            This does not mean the candidate
                            has zero years of experience.
                          </p>

                          {result.rankingProvisional && (
                            <p>
                              Missing experience may affect
                              the evaluation. Confirm the
                              candidate's actual experience
                              before making a hiring decision.
                            </p>
                          )}

                        </div>
                      )}

                      {metadata?.requiresExperienceVerification &&
                        !metadata.experienceUnknown &&
                        metadata.originalExperience != null && (
                          <p>
                            Experience requires manual verification.
                          </p>
                        )}

                      {(metadata?.warnings?.length ?? 0) > 0 && (
                        <>
                          <h4>Review Notes</h4>

                          <ul>
                            {metadata.warnings.map(
                              (warning, index) => (
                                <li key={index}>
                                  {warning}
                                </li>
                              )
                            )}
                          </ul>
                        </>
                      )}

                    </div>

                  </div>
                )}

              </div>
            )
          })}

        </div>

      </div>

      <p className="results-disclaimer">
        Review original resumes and candidate qualifications
        before making hiring decisions.
      </p>

    </section>
  )
}

export default ResultsDashboard
