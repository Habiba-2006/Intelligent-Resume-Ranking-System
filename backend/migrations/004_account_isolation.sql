BEGIN;
DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='resume_rank_app') THEN CREATE ROLE resume_rank_app NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF; END $$;
GRANT resume_rank_app TO CURRENT_USER;
GRANT USAGE ON SCHEMA public TO resume_rank_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON jobs,candidates,ranking_sessions,ranking_results,uploaded_resumes TO resume_rank_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO resume_rank_app;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['jobs','candidates','ranking_sessions','ranking_results'] LOOP
EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
EXECUTE format('ALTER TABLE %I ALTER COLUMN recruiter_id SET DEFAULT nullif(current_setting(''resume.recruiter_id'',true),'''')::bigint',t);
EXECUTE format('DROP POLICY IF EXISTS recruiter_scope ON %I',t);
EXECUTE format('CREATE POLICY recruiter_scope ON %I TO resume_rank_app USING (recruiter_id = nullif(current_setting(''resume.recruiter_id'',true),'''')::bigint) WITH CHECK (recruiter_id = nullif(current_setting(''resume.recruiter_id'',true),'''')::bigint)',t);
END LOOP; END $$;
ALTER TABLE uploaded_resumes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS recruiter_scope ON uploaded_resumes;
CREATE POLICY recruiter_scope ON uploaded_resumes TO resume_rank_app USING (EXISTS (SELECT 1 FROM candidates c WHERE c.id=candidate_id)) WITH CHECK (EXISTS (SELECT 1 FROM candidates c WHERE c.id=candidate_id));
COMMIT;
