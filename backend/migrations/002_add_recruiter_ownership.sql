BEGIN;

-- ============================================
-- 1. ADD OWNERSHIP TO JOBS
-- ============================================

ALTER TABLE jobs
ADD COLUMN recruiter_id BIGINT
REFERENCES recruiters(id)
ON DELETE RESTRICT;

CREATE INDEX idx_jobs_recruiter_id
ON jobs(recruiter_id);


-- ============================================
-- 2. ADD OWNERSHIP TO CANDIDATES
-- ============================================

ALTER TABLE candidates
ADD COLUMN recruiter_id BIGINT
REFERENCES recruiters(id)
ON DELETE RESTRICT;

CREATE INDEX idx_candidates_recruiter_id
ON candidates(recruiter_id);


-- ============================================
-- 3. ADD OWNERSHIP TO RANKING SESSIONS
-- ============================================

ALTER TABLE ranking_sessions
ADD COLUMN recruiter_id BIGINT
REFERENCES recruiters(id)
ON DELETE RESTRICT;

CREATE INDEX idx_ranking_sessions_recruiter_id
ON ranking_sessions(recruiter_id);


-- ============================================
-- 4. PREPARE COMPOSITE OWNERSHIP CONSTRAINTS
-- ============================================

ALTER TABLE jobs
ADD CONSTRAINT jobs_id_recruiter_unique
UNIQUE (id, recruiter_id);

ALTER TABLE candidates
ADD CONSTRAINT candidates_id_recruiter_unique
UNIQUE (id, recruiter_id);

ALTER TABLE ranking_sessions
ADD CONSTRAINT sessions_id_recruiter_unique
UNIQUE (id, recruiter_id);


-- ============================================
-- 5. ENSURE SESSION AND JOB OWNERSHIP MATCH
-- ============================================

ALTER TABLE ranking_sessions
ADD CONSTRAINT sessions_job_owner_fkey
FOREIGN KEY (job_id, recruiter_id)
REFERENCES jobs(id, recruiter_id)
ON DELETE RESTRICT;


-- ============================================
-- 6. ADD OWNERSHIP TO RANKING RESULTS
-- ============================================

ALTER TABLE ranking_results
ADD COLUMN recruiter_id BIGINT
REFERENCES recruiters(id)
ON DELETE RESTRICT;

ALTER TABLE ranking_results
ADD CONSTRAINT results_session_owner_fkey
FOREIGN KEY (session_id, recruiter_id)
REFERENCES ranking_sessions(id, recruiter_id)
ON DELETE CASCADE;

ALTER TABLE ranking_results
ADD CONSTRAINT results_candidate_owner_fkey
FOREIGN KEY (candidate_id, recruiter_id)
REFERENCES candidates(id, recruiter_id)
ON DELETE RESTRICT;

CREATE INDEX idx_ranking_results_recruiter_id
ON ranking_results(recruiter_id);

COMMIT;